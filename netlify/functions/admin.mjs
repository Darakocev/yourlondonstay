// Admin API for yourlondonstay.com/admin — Bookings, Prices, Analytics, Reviews.
// Every route except /login needs "Authorization: Bearer <token>" from /login.
import { getStore } from "@netlify/blobs";
import { ADMIN_USER, checkPassword, issueToken, verify, rateLimited } from "../lib/admin-auth.mjs";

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
    if (e.dc === 1) v.dc = true; // visitor opted in to visit details (js/consent.js)
    v.country = v.country || e.cn || e.c; v.city = v.city || e.city; v.device = v.device || e.dev;
    if (e.e === "pv") { v.source = e.d?.src || e.d?.ref || "direct"; }
    m.set(e.sid, v);
  }
  return [...m.values()].sort((a, b) => b.last.localeCompare(a.last));
}

const routes = {
  "POST /login": async (req, ctx) => {
    if (await rateLimited(ctx.ip)) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
    const b = await req.json().catch(() => ({}));
    const ok = b.username === ADMIN_USER && checkPassword(b.password);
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

  "GET /live": async () => {
    const now = Date.now();
    const keys = await eventKeys(2, now - DAY);
    const recentKeys = [], seen = new Set();
    for (let i = keys.length - 1; i >= 0 && seen.size < 40; i--) if (keys[i].sid && !seen.has(keys[i].sid)) seen.add(keys[i].sid);
    for (const p of keys) if (p.sid && seen.has(p.sid)) recentKeys.push(p);
    // Everyone is counted; only visitors who opted in to visit details are listed one by one.
    const all = visitorsFrom(await fetchEvents(recentKeys.slice(-600)));
    const onlineAll = all.filter((v) => Date.parse(v.last) > now - 5 * 60e3);
    const visitors = all.filter((v) => v.dc), live = onlineAll.filter((v) => v.dc);
    const weekKeys = await eventKeys(7, now - 7 * DAY);
    const uniq = (arr) => new Set(arr.filter((p) => p.sid).map((p) => p.sid)).size;
    const count = (f) => Object.entries(all.reduce((a, v) => ((a[f(v)] = (a[f(v)] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const codes = getStore("codes"), { blobs } = await codes.list();
    const reminders = (await Promise.all(blobs.map((b) => codes.get(b.key, { type: "json" }).then((r) => r && { code: b.key, ...r })))).filter(Boolean)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 30);
    return json({ live, onlineAll: onlineAll.length, recent: visitors, today: uniq(keys), week: uniq(weekKeys),
      countries: count((v) => v.country || "Unknown"), sources: count((v) => v.source || "direct"), reminders });
  },
  "GET /visitor": async (req) => {
    const sid = (new URL(req.url).searchParams.get("sid") || "").replace(/[^a-z0-9]/gi, "");
    if (!sid) return json({ error: "sid" }, 400);
    const keys = (await eventKeys(3, Date.now() - 3 * DAY)).filter((p) => p.sid === sid).slice(-300);
    const events = await fetchEvents(keys);
    // Statistics are never linked to enquiries, emails or bookings (Privacy Notice; PECR statistics exemption),
    // and the steps of a single visit are shown only if that visitor opted in to visit details.
    if (!events.some((e) => e.dc === 1)) return json({ error: "Visit details are only kept for visitors who allowed them." }, 404);
    return json({ visitor: visitorsFrom(events)[0] || { sid }, lead: null,
      events: events.map((e) => ({ t: e.t, e: e.e, label: label(e) })) });
  },

  // Guest reviews from the website form (netlify/functions/reviews.mjs). Approve only reviews you can match to a stay.
  "GET /reviews": async () => {
    const s = getStore("reviews"), { blobs } = await s.list({ prefix: "r/" });
    const list = await Promise.all(blobs.map((b) => s.get(b.key, { type: "json" }).then((r) => r && { id: b.key, ...r }).catch(() => null)));
    const order = { pending: 0, approved: 1, rejected: 2 };
    return json(list.filter(Boolean).sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || String(b.at).localeCompare(String(a.at))));
  },
  "PATCH /reviews": async (req) => {
    const b = await req.json().catch(() => ({}));
    if (!/^r\/\d{10,16}-[a-f0-9]{8}$/.test(b.id || "")) return json({ error: "bad id" }, 400);
    const s = getStore("reviews"), cur = await s.get(b.id, { type: "json" }).catch(() => null);
    if (!cur) return json({ error: "Not found" }, 404);
    if ("status" in b) {
      if (!["pending", "approved", "rejected"].includes(b.status)) return json({ error: "bad status" }, 400);
      cur.status = b.status; cur.decided_at = new Date().toISOString();
    }
    if ("reason" in b) cur.reason = String(b.reason || "").slice(0, 300);
    if ("reply" in b) cur.reply = String(b.reply || "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, 800);
    await s.setJSON(b.id, cur);
    return json({ ok: true, id: b.id, ...cur });
  },
  "DELETE /reviews": async (req) => {
    const id = new URL(req.url).searchParams.get("id") || "";
    if (!/^r\/\d{10,16}-[a-f0-9]{8}$/.test(id)) return json({ error: "bad id" }, 400);
    await getStore("reviews").delete(id);
    return json({ ok: true });
  },
};

export default async (req, ctx) => {
  const path = new URL(req.url).pathname.replace(/^\/api\/admin/, "") || "/";
  const h = routes[`${req.method} ${path}`];
  if (!h) return json({ error: "Not found" }, 404);
  if (path !== "/login" && !(await verify(req))) return json({ error: "unauthorized" }, 401);
  try { return await h(req, ctx); } catch (e) { console.error("admin", path, e); return json({ error: "Server error" }, 500); }
};

export const config = { path: ["/api/admin/*"] };
