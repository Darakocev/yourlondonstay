// Guest reviews submitted on yourlondonstay.com (UK DMCC Act 2024: genuine reviews, no suppression of negative ones).
//   POST /api/reviews  saves a review as "pending". The owner checks it against the bookings in /admin → Reviews.
//   GET  /api/reviews  returns approved reviews only, with the public fields (first name, month, rating, text, reply).
// Email address and booking reference are never published.
import { getStore } from "@netlify/blobs";
import { randomBytes } from "node:crypto";
import { throttled } from "../lib/throttle.mjs";

const json = (b, s = 200, cache = "no-store") =>
  new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": cache } });
const clean = (v, max, multiline = false) =>
  String(v == null ? "" : v).replace(multiline ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

export const publicReview = (r) => ({ name: r.name, stay: r.stay, rating: r.rating, text: r.text, ...(r.reply ? { reply: r.reply } : {}) });

export default async (req, ctx) => {
  const store = getStore("reviews");

  if (req.method === "GET") {
    const { blobs } = await store.list({ prefix: "r/" });
    const all = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" }).catch(() => null)));
    const approved = all.filter((r) => r && r.status === "approved")
      .sort((a, b) => String(b.stay).localeCompare(String(a.stay)) || String(b.at).localeCompare(String(a.at)))
      .map(publicReview);
    return json(approved, 200, "public, max-age=300");
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (await throttled("review", ctx?.ip, 5, 3600e3)) return json({ error: "Too many reviews from this connection. Please try again later." }, 429);

  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return json({ error: "Please fill in every field." }, 400);
  if (clean(b.hp, 50)) return json({ ok: true }); // honeypot: pretend it worked

  const name = clean(b.name, 40), ref = clean(b.booking_ref, 40), email = clean(b.email, 120), text = clean(b.review, 2000, true);
  const stay = String(b.stay_month || "").trim(), rating = Math.round(Number(b.rating));
  const m = /^(\d{4})-(\d{2})$/.exec(stay), now = new Date();
  const stayOk = m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 2024 && `${m[1]}-${m[2]}` <= now.toISOString().slice(0, 7);
  if (name.length < 2) return json({ error: "Please add your first name." }, 400);
  if (!stayOk) return json({ error: "Please choose the month of your stay (not a future month)." }, 400);
  if (ref.length < 4) return json({ error: "Please add your booking reference so we can check your stay." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);
  if (!(rating >= 1 && rating <= 5)) return json({ error: "Please choose a rating from 1 to 5 stars." }, 400);
  if (text.length < 20) return json({ error: "Please write at least a couple of sentences." }, 400);
  if (b.consent !== true) return json({ error: "Please tick the box to confirm the review is about your own stay." }, 400);

  const id = `r/${Date.now()}-${randomBytes(4).toString("hex")}`;
  await store.setJSON(id, { status: "pending", name, stay, ref, email, rating, text, consent: true, at: now.toISOString() });
  return json({ ok: true });
};

export const config = { path: "/api/reviews" };
