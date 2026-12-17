// Admin API for yourlondonstay.com/admin — Bookings, Prices, Analytics.
// Every route except /login needs "Authorization: Bearer <token>" from /login.
import { getStore } from "@netlify/blobs";
import { DOCS, docsStore, sendGuestWelcome } from "../lib/guest-mail.mjs";
import { ADMIN_USER, checkPassword, issueToken, verify, rateLimited, setPassword } from "../lib/admin-auth.mjs";
import { sendOwnerMail } from "../lib/guest-mail.mjs";
import { throttled } from "../lib/throttle.mjs";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const DAY = 864e5;
const dayKey = (t) => new Date(t).toISOString().slice(0, 10);

// Event keys: e/<day>/<ms>-<sid>-<rand> (older events: e/<day>/<ms>-<rand>, no sid)
const parseKey = (k) => { const p = k.split("/")[2].split("-"); return { k, ms: +p[0], sid: p.length === 3 ? p[1] : null }; };
async function eventKeys(days, sinceMs) {
  const s = getStore("analytics"), out = [];
  for (let i = 0; i < days; i++) {
    const { blobs } = await s.list({ prefix: `e/${dayKey(Date.now() - i * DAY)}/` });
    for (const b of blobs) { const p = parseKey(b.key); if (p.ms >= sinceMs) out.push(p); }
  }
  return out.sort((a, b) => a.ms - b.ms);
}
async function fetchEvents(keys) {
  const s = getStore("analytics"), out = [];
  for (let i = 0; i < keys.length; i += 50)
    out.push(...(await Promise.all(keys.slice(i, i + 50).map((p) => s.get(p.k, { type: "json" }).then((r) => r && { ...r, sid: p.sid })))).filter(Boolean));
  return out;
}
const label = (e) => {
  const d = e.d || {};
  if (e.e === "pv") return `Opened ${d.path || "/"}`;
  const extra = Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(", ");
  const names = { sec: "Viewed section", scroll: "Scrolled", clk: "Clicked", cal_in: "Picked check-in", cal_out: "Picked check-out", cal_nav: "Browsed calendar",
    quote: "Got a price", pay_click: "Clicked Book & pay", pay_redirect: "Went to payment", booked: "Booked", pay_cancel: "Cancelled payment",
    wa: "Clicked WhatsApp", airbnb: "Clicked Airbnb", form_ok: "Sent enquiry", form_err: "Enquiry failed", leave: "Left the site" };
  return `${names[e.e] || e.e}${extra ? ` (${extra})` : ""}`;
};
function visitorsFrom(events) {
  const m = new Map();
  for (const e of events) {
    if (!e.sid) continue;
    const v = m.get(e.sid) || { sid: e.sid, first: e.t, events: 0 };
    v.last = e.t; v.events++; v.current = label(e);
    v.country = v.country || e.cn || e.c; v.city = v.city || e.city; v.device = v.device || e.dev;
    if (e.e === "pv") { v.source = e.d?.src || e.d?.ref || "direct"; }
    m.set(e.sid, v);
  }
  return [...m.values()].sort((a, b) => b.last.localeCompare(a.last));
}

const routes = {
  // "Reset password": emails the owner a one-time link (30 minutes). Nobody else can receive it,
  // because it always goes to the owner's own address, never to an address typed on the page.
  "POST /reset-request": async (req, ctx) => {
    const msg = { ok: true, message: "A secure reset link has been sent to the owner's email. It works once, for 30 minutes." };
    if (await throttled("admin-reset", ctx.ip, 3, 3600e3)) return json({ error: "Too many requests. Please try again in an hour." }, 429);
    const st = getStore({ name: "admin", consistency: "strong" });
    const last = await st.get("reset", { type: "json" }).catch(() => null);
    if (last && Date.now() - last.created < 60e3) return json(msg);
    const t = randomBytes(32).toString("base64url"), exp = Date.now() + 30 * 60e3;
    await st.setJSON("reset", { hash: createHash("sha256").update(t).digest("hex"), exp, created: Date.now() });
    const origin = new URL(req.url).origin, link = `${origin}/admin/reset.html#t=${t}`;
    const until = new Date(exp).toLocaleTimeString("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
    let sent = await sendOwnerMail("Reset your YourLondonStay admin password",
      `Someone (hopefully you) asked to reset the admin password for ${origin}/admin.\n\nOpen this link to choose a new password. It works once, until ${until} (UK time):\n${link}\n\nIf this wasn't you, ignore this email. Your password has not changed.`);
    if (!sent) {
      // No Gmail app password set: put the link in Netlify → Forms → "admin-reset" instead.
      const f = await fetch(`${origin}/`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ "form-name": "admin-reset", link, valid_until: until + " UK time" }).toString() }).catch(() => ({ ok: false }));
      sent = !!f.ok;
    }
    if (!sent) return json({ error: "The reset link could not be sent. Please try again later." }, 502);
    return json(msg);
  },
  "POST /reset": async (req, ctx) => {
    if (await throttled("admin-reset-use", ctx.ip, 10, 3600e3)) return json({ error: "Too many attempts. Please try again in an hour." }, 429);
    const b = await req.json().catch(() => ({}));
    const pw = String(b.password || "");
    if (pw.length < 12 || pw.length > 200) return json({ error: "The new password must be at least 12 characters." }, 400);
    const st = getStore({ name: "admin", consistency: "strong" });
    const r = await st.get("reset", { type: "json" }).catch(() => null);
    const got = Buffer.from(createHash("sha256").update(String(b.token || "")).digest("hex"));
    if (!r || Date.now() > r.exp || got.length !== r.hash.length || !timingSafeEqual(got, Buffer.from(r.hash)))
      return json({ error: "This link is invalid or has expired. Please request a new one on the sign-in page." }, 400);
    await st.delete("reset");
    await setPassword(pw);
    return json({ ok: true });
  },
  "POST /login": async (req, ctx) => {
    if (await rateLimited(ctx.ip)) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
    const b = await req.json().catch(() => ({}));
    const ok = b.username === ADMIN_USER && (await checkPassword(b.password));
    await rateLimited(ctx.ip, !ok);
    if (!ok) return json({ error: "Invalid username or password" }, 401);
    return json({ token: await issueToken(), user: ADMIN_USER });
  },

  "GET /bookings": async () => {
    const s = getStore("bookings"), meta = getStore("booking-meta");
    const { blobs } = await s.list();
    const list = await Promise.all(blobs.map(async ({ key }) => {
      const [r, m] = await Promise.all([s.get(key, { type: "json" }), meta.get(key, { type: "json" }).catch(() => null)]);
      return r && { id: key, ...r, status: "pending", confirmation_sent: 0, request_handled: 0, notes: "", ...(m || {}) };
    }));
    return json(list.filter(Boolean).sort((a, b) => String(a.check_in).localeCompare(String(b.check_in))));
  },
  "PATCH /bookings": async (req) => {
    const b = await req.json().catch(() => ({}));
    if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(b.id || "")) return json({ error: "bad id" }, 400);
    const meta = getStore("booking-meta"), cur = (await meta.get(b.id, { type: "json" }).catch(() => null)) || {};
    if ("status" in b && ["pending", "confirmed", "cancelled"].includes(b.status)) cur.status = b.status;
    if ("confirmation_sent" in b) { cur.confirmation_sent = b.confirmation_sent ? 1 : 0; cur.confirmation_sent_at = b.confirmation_sent ? new Date().toISOString() : null; }
    if ("request_handled" in b) cur.request_handled = b.request_handled ? 1 : 0;
    if ("notes" in b) cur.notes = String(b.notes).slice(0, 1000);
    await meta.setJSON(b.id, cur);
    return json({ ok: true, ...cur });
  },

  // Guest documents (PDFs with the full address) attached to the automatic welcome email. Kept only in Blobs.
  "GET /docs": async () => {
    const st = docsStore();
    const docs = await Promise.all(DOCS.map(async (d) => {
      const m = await st.getMetadata(d.key).catch(() => null);
      return { key: d.key, label: d.label, name: d.name, uploaded: m ? m.metadata : null };
    }));
    return json({ docs, gmail: !!process.env.GMAIL_APP_PASSWORD, from: process.env.GMAIL_USER || "4yourlondonstay@gmail.com" });
  },
  "PUT /docs": async (req) => {
    const key = new URL(req.url).searchParams.get("key") || "";
    if (!DOCS.some((d) => d.key === key)) return json({ error: "Unknown document" }, 400);
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > 5.5e6) return json({ error: "The PDF must be between 1 byte and 5.5 MB" }, 400);
    if (new TextDecoder().decode(new Uint8Array(buf.slice(0, 5))) !== "%PDF-") return json({ error: "This is not a PDF file" }, 400);
    const name = (new URL(req.url).searchParams.get("name") || "").slice(0, 200);
    await docsStore().set(key, buf, { metadata: { size: buf.byteLength, file: name, at: new Date().toISOString() } });
    return json({ ok: true });
  },
  "POST /docs/test": async () => {
    const to = process.env.GMAIL_USER || "4yourlondonstay@gmail.com";
    const d = (n) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
    const r = await sendGuestWelcome({ reference: "YLS-TEST" + Date.now().toString(36).slice(-4).toUpperCase(), guest_name: "Darko (test)", guest_email: to,
      check_in: d(30), check_out: d(33), nights: "3", guests: "2", amount_paid: "£0.00 (test)" }, "card");
    return json(r, r.sent ? 200 : 400);
  },

  "GET /live": async () => {
    const now = Date.now();
    const keys = await eventKeys(2, now - DAY);
    const recentKeys = [], seen = new Set();
    for (let i = keys.length - 1; i >= 0 && seen.size < 40; i--) if (keys[i].sid && !seen.has(keys[i].sid)) seen.add(keys[i].sid);
    for (const p of keys) if (p.sid && seen.has(p.sid)) recentKeys.push(p);
    const visitors = visitorsFrom(await fetchEvents(recentKeys.slice(-600)));
    const live = visitors.filter((v) => Date.parse(v.last) > now - 5 * 60e3);
    const weekKeys = await eventKeys(7, now - 7 * DAY);
    const uniq = (arr) => new Set(arr.filter((p) => p.sid).map((p) => p.sid)).size;
    const count = (f) => Object.entries(visitors.reduce((a, v) => ((a[f(v)] = (a[f(v)] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const codes = getStore("codes"), { blobs } = await codes.list();
    const reminders = (await Promise.all(blobs.map((b) => codes.get(b.key, { type: "json" }).then((r) => r && { code: b.key, ...r })))).filter(Boolean)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 30);
    return json({ live, recent: visitors, today: uniq(keys), week: uniq(weekKeys),
      countries: count((v) => v.country || "Unknown"), sources: count((v) => v.source || "direct"), reminders });
  },
  "GET /visitor": async (req) => {
    const sid = (new URL(req.url).searchParams.get("sid") || "").replace(/[^a-z0-9]/gi, "");
    if (!sid) return json({ error: "sid" }, 400);
    const keys = (await eventKeys(3, Date.now() - 3 * DAY)).filter((p) => p.sid === sid).slice(-300);
    const events = await fetchEvents(keys);
    const leads = getStore("leads"), ptr = await leads.get(`sid/${sid}`, { type: "json" }).catch(() => null);
    const lead = ptr && (await leads.get(ptr.key, { type: "json" }).catch(() => null));
    return json({ visitor: visitorsFrom(events)[0] || { sid }, lead: lead ? { email: lead.email, reminder: lead.reminder_code ? `sent ${lead.reminder_at}` : lead.consent ? "scheduled 3 days after visit" : "no marketing consent" } : null,
      events: events.map((e) => ({ t: e.t, e: e.e, label: label(e) })) });
  },
};

export default async (req, ctx) => {
  const path = new URL(req.url).pathname.replace(/^\/api\/admin/, "") || "/";
  const h = routes[`${req.method} ${path}`];
  if (!h) return json({ error: "Not found" }, 404);
  if (!["/login", "/reset-request", "/reset"].includes(path) && !(await verify(req))) return json({ error: "unauthorized" }, 401);
  try { return await h(req, ctx); } catch (e) { console.error("admin", path, e); return json({ error: "Server error" }, 500); }
};

export const config = { path: ["/api/admin/*"] };
