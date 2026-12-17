// Saves a paid (card held) Stripe Checkout booking once, whoever reports it first:
// the guest's browser (/api/booking) or Stripe itself (/api/stripe-webhook).
import { getStore } from "@netlify/blobs";
import { sendGuestWelcome } from "./guest-mail.mjs";
import { holdDates } from "./holds.mjs";

const DAY = 864e5;
export const bookings = () => getStore("bookings");

export function buildRecord(s) {
  const m = s.metadata || {}, c = s.customer_details || {};
  const piId = typeof s.payment_intent === "string" ? s.payment_intent : (s.payment_intent && s.payment_intent.id) || "";
  const nights = Math.round((Date.parse(m.check_out) - Date.parse(m.check_in)) / DAY) || "";
  return {
    reference: "YLS-" + s.id.slice(-6).toUpperCase(),
    check_in: m.check_in || "", check_out: m.check_out || "", nights: String(nights), guests: m.guests || "",
    amount_paid: `£${((s.amount_total || 0) / 100).toFixed(2)}`,
    full_price: m.full_price ? `£${m.full_price}` : "",
    discount_code: m.promo || "",
    payment_status: s.payment_status === "paid" ? "paid" : "card held - capture in Stripe to charge (older booking)",
    guest_name: c.name || "", guest_email: c.email || "", guest_phone: c.phone || "",
    special_request: ((s.custom_fields || []).find((f) => f.key === "requests")?.text?.value || "").slice(0, 500),
    terms_version: m.terms_version || "",
    stripe_link: piId ? `https://dashboard.stripe.com/${s.livemode ? "" : "test/"}payments/${piId}` : "",
    session: s.id,
  };
}

// Returns { rec, fresh } — fresh is true only for the call that saved it.
export async function recordSession(s, ctx) {
  const store = bookings();
  const saved = await store.get(s.id, { type: "json" });
  if (saved) return { rec: saved, fresh: false };
  const rec = { ...buildRecord(s), at: new Date().toISOString() };
  await store.setJSON(s.id, rec);
  if (/^STAY5-/.test(rec.discount_code)) {
    const codes = getStore("codes"), c = await codes.get(rec.discount_code, { type: "json" }).catch(() => null);
    if (c && !c.used_at) await codes.setJSON(rec.discount_code, { ...c, used_at: new Date().toISOString(), booking: rec.reference });
  }
  await holdDates(rec.check_in, rec.check_out, rec.reference).catch((e) => console.error("hold failed", rec.reference, e && e.message));
  if (process.env.GMAIL_APP_PASSWORD && rec.guest_email) {
    const p = sendGuestWelcome(rec, "card").catch((e) => console.error("guest-mail", e));
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p); else await p;
  }
  return { rec, fresh: true };
}
