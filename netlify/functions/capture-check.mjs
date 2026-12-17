// Daily check: a card booking is only authorised (held) until the owner captures it in Stripe.
// Card holds expire after about 7 days, and then the money is lost. From day 4 this emails the owner
// once a day for every booking that is still waiting, unless it is marked Cancelled in /admin.
import { getStore } from "@netlify/blobs";
import { sendOwnerMail } from "../lib/guest-mail.mjs";

const DAY = 864e5;
export default async () => {
  const secret = (process.env.STRIPE_SECRET_KEY || "").replace(/\s+/g, "");
  if (!secret) return;
  const store = getStore("bookings"), meta = getStore("booking-meta"), now = Date.now(), today = new Date(now).toISOString().slice(0, 10);
  const { blobs } = await store.list();
  for (const { key } of blobs) {
    const r = await store.get(key, { type: "json" }).catch(() => null);
    const age = now - Date.parse(r?.at);
    if (!r || !(age > 3 * DAY && age < 8 * DAY)) continue;
    const m = (await meta.get(key, { type: "json" }).catch(() => null)) || {};
    if (m.status === "cancelled" || m.capture_reminded === today) continue;
    const pi = (r.stripe_link || "").split("/payments/")[1];
    if (!pi) continue;
    const res = await fetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(pi)}`, { headers: { authorization: `Bearer ${secret}` } });
    const p = await res.json().catch(() => ({}));
    if (!res.ok || p.status !== "requires_capture") continue;
    const left = Math.max(0, Math.round((r.at ? Date.parse(r.at) + 7 * DAY - now : 0) / 3600e3));
    const sent = await sendOwnerMail(`ACTION: capture booking ${r.reference} in Stripe (about ${left} h left)`,
      `Booking ${r.reference}, ${r.check_in} to ${r.check_out}, ${r.amount_paid}, guest ${r.guest_name}.\n\n` +
      `The card is still only held. Capture it in Stripe before the hold expires (about ${left} hours left), or mark the booking Cancelled in /admin.\n\n${r.stripe_link}`);
    if (sent) await meta.setJSON(key, { ...m, capture_reminded: today });
  }
};
// 09:00 UTC every day
export const config = { schedule: "0 9 * * *" };
