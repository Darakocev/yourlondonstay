// Stripe webhook: saves a booking even if the guest closes the tab before returning to the website.
// Setup (owner, once): Stripe Dashboard → Developers → Webhooks → Add endpoint
//   URL: https://yourlondonstay.com/api/stripe-webhook   Event: checkout.session.completed
// Optional: its "Signing secret" (whsec_...) in Netlify as STRIPE_WEBHOOK_SECRET. Without it, every event is
// fetched again from Stripe with our own secret key, so a fake request can never create a booking.
import { createHmac, timingSafeEqual } from "node:crypto";
import { bookings, recordSession } from "../lib/record-booking.mjs";
import { sendOwnerMail } from "../lib/guest-mail.mjs";

const ok = (b = { received: true }, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json" } });

function validSignature(raw, header, secret) {
  const parts = String(header || "").split(",").map((p) => p.split("="));
  const t = (parts.find(([k]) => k === "t") || [])[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex"));
  return sigs.some((s) => s.length === want.length && timingSafeEqual(Buffer.from(s), want));
}

export default async (req, ctx) => {
  if (req.method !== "POST") return ok({ error: "Method not allowed" }, 405);
  const whsec = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
  const key = (process.env.STRIPE_SECRET_KEY || "").replace(/\s+/g, "");
  const raw = await req.text();
  let ev; try { ev = JSON.parse(raw); } catch { return ok({ error: "Bad request" }, 400); }
  if (whsec) {
    if (!validSignature(raw, req.headers.get("stripe-signature"), whsec)) return ok({ error: "Bad signature" }, 400);
  } else {
    // No signing secret: trust only what Stripe itself returns for this event id.
    if (!key || !/^evt_[A-Za-z0-9]{8,200}$/.test(ev.id || "")) return ok({ error: "Bad request" }, 400);
    const r = await fetch(`https://api.stripe.com/v1/events/${ev.id}`, { headers: { authorization: `Bearer ${key}` } });
    if (!r.ok) return ok({ error: "Unknown event" }, 400);
    ev = await r.json();
  }
  if (ev.type !== "checkout.session.completed") return ok();
  const s = ev.data && ev.data.object;
  if (!s || !/^cs_(live|test)_/.test(s.id || "") || s.status !== "complete") return ok();

  const { rec, fresh } = await recordSession(s, ctx);
  // Tell the owner straight away by email (the browser route would otherwise do it via FormSubmit).
  if (fresh && !rec.owner_notified) {
    const text = [
      `New direct booking ${rec.reference} (saved by Stripe webhook).`, "",
      `Dates: ${rec.check_in} to ${rec.check_out} (${rec.nights} nights), ${rec.guests} guests`,
      `Amount: ${rec.amount_paid} — ${rec.payment_status}`,
      `Guest: ${rec.guest_name} · ${rec.guest_email} · ${rec.guest_phone}`,
      rec.special_request ? `Request: ${rec.special_request}` : "",
      `Stripe: ${rec.stripe_link}`, "",
      "The nights (plus one before and after) are now closed on the website calendar.",
      "Confirm the dates and capture the payment in Stripe within 7 days, and block the dates on Airbnb.",
    ].filter((l) => l !== "").join("\n");
    if (await sendOwnerMail(`New booking ${rec.reference} · ${rec.check_in} to ${rec.check_out} · ${rec.amount_paid}`, text))
      await bookings().setJSON(s.id, { ...rec, owner_notified: "webhook" });
  }
  return ok();
};

export const config = { path: "/api/stripe-webhook" };
