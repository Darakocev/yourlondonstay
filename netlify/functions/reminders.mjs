// Scheduled every hour. 3 days after a visitor left their email WITH marketing consent and has not booked,
// sends one personal code (STAY5-XXXXXX): 5% off, valid 24 hours, single use.
// Email is sent through Resend (set RESEND_API_KEY and MAIL_FROM in Netlify). Without a key nothing is sent.
import { getStore } from "@netlify/blobs";
import { randomBytes } from "node:crypto";

const DAY = 864e5;
const html = (name, code, until, unsub) => `<div style="font-family:Georgia,serif;max-width:560px;margin:auto;color:#1d1d1b;line-height:1.5">
<h2 style="color:#1f5f5b;font-weight:500">Still planning your London stay${name ? ", " + name : ""}?</h2>
<p>Thank you for your interest in Your London Stay, our home in Hammersmith W6. Here is a small thank-you for booking direct:</p>
<p style="background:#f6f4ef;padding:18px;text-align:center;font-size:22px;letter-spacing:2px"><b>${code}</b><br><span style="font-size:14px;letter-spacing:0">5% off your stay</span></p>
<p>The code is valid for <b>24 hours</b>, until ${until}, for one booking.</p>
<p><a href="https://yourlondonstay.com/?promo=${code}#book" style="display:inline-block;background:#1f5f5b;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none">Check dates &amp; book</a></p>
<p>Darko<br>Your London Stay · WhatsApp +44 7848 108122</p>
<p style="font-size:12px;color:#666">You get this one-time email because you ticked the box for a 5% code on yourlondonstay.com. <a href="${unsub}">Unsubscribe</a> · <a href="https://yourlondonstay.com/privacy/">Privacy Notice</a><br>Your London Stay is a trading name of Darko Kotsev, a sole trader, 43 Lampeter Square, London W6 8PS, United Kingdom.</p></div>`;

export default async () => {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.log("reminders: RESEND_API_KEY not set — nothing sent"); return; }
  const leads = getStore("leads"), codes = getStore("codes"), bookings = getStore("bookings");
  const { blobs } = await leads.list({ prefix: "email/" });
  if (!blobs.length) return;
  const { blobs: bk } = await bookings.list();
  const booked = new Set((await Promise.all(bk.map((b) => bookings.get(b.key, { type: "json" })))).filter(Boolean).map((r) => String(r.guest_email || "").toLowerCase()));
  // Guests who paid with crypto have booked too: no discount email for them.
  const proofs = getStore("crypto-proofs"), { blobs: pf } = await proofs.list();
  for (const b of pf) { const md = await proofs.getMetadata(b.key).catch(() => null); if (md?.metadata?.email) booked.add(String(md.metadata.email).toLowerCase()); }
  const now = Date.now();
  for (const { key: k } of blobs) {
    const l = await leads.get(k, { type: "json" });
    const age = now - Date.parse(l?.at);
    if (!l || !l.consent || l.reminder_code || age < 3 * DAY || age > 10 * DAY || booked.has(l.email.toLowerCase())) continue;
    const code = "STAY5-" + randomBytes(3).toString("hex").toUpperCase();
    const exp = new Date(now + DAY);
    await codes.setJSON(code, { percent: 5, email: l.email, created_at: new Date(now).toISOString(), expires_at: exp.toISOString(), used_at: null });
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM || "Your London Stay <stay@yourlondonstay.com>", to: [l.email], reply_to: process.env.BOOKING_EMAIL || "4yourlondonstay@gmail.com",
        subject: "A 5% thank-you for your London stay — 24 hours only",
        html: html((l.name || "").split(" ")[0], code, exp.toUTCString().replace(" GMT", " UK time"), `https://yourlondonstay.com/api/unsubscribe?k=${k.slice(6)}`) }),
    });
    if (!r.ok) { console.error("reminder email failed", r.status, await r.text()); await codes.delete(code); continue; }
    await leads.setJSON(k, { ...l, reminder_code: code, reminder_at: new Date().toISOString() });
  }
};
export const config = { schedule: "@hourly" };
