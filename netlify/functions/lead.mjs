// Saves an email address from the website enquiry form, only when the visitor ticked
// "send me a one-time 5% offer". Used by reminders.mjs (3 days later). POST /api/lead
import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";
import { throttled } from "../lib/throttle.mjs";

const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export const emailKey = (e) => createHash("sha256").update(String(e).trim().toLowerCase()).digest("hex").slice(0, 32);

export default async (req, ctx) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  // Stops bots from loading many third-party addresses into the reminder email list.
  if (await throttled("lead", ctx?.ip, 5, 3600e3)) return json({ ok: false, error: "Too many requests" }, 429);
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || "").trim().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || b.consent !== true) return json({ ok: false }, 400);
  const sid = String(b.sid || "").replace(/[^a-z0-9]/gi, "").slice(0, 16);
  const store = getStore("leads"), k = `email/${emailKey(email)}`;
  const cur = await store.get(k, { type: "json" }).catch(() => null);
  if (cur && cur.reminder_code) return json({ ok: true }); // one offer per person
  const rec = { email, name: String(b.name || "").slice(0, 80), sid, consent: true, at: cur?.at || new Date().toISOString() };
  await store.setJSON(k, rec);
  if (sid) await store.setJSON(`sid/${sid}`, { key: k, consent: true });
  return json({ ok: true });
};
export const config = { path: "/api/lead" };
