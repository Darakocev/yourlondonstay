// Automatic welcome email to the guest right after a booking, sent from the YourLondonStay Gmail account
// (so it also appears in that account's Sent folder) with the guest documents attached.
//
// Netlify environment variables:
//   GMAIL_APP_PASSWORD  Google "App password" of the sending account (16 letters). Without it nothing is sent
//                       and the website falls back to the short FormSubmit confirmation.
//   GMAIL_USER          sending account, default 4yourlondonstay@gmail.com
//   GUEST_ADDRESS       full street address for the email. Kept only in Netlify, never in this public repo.
//
// The PDFs contain the full address, and this repository is public, so they are NOT in the repository.
// They are uploaded once in /admin (Guest documents) and kept privately in Netlify Blobs ("guest-docs").
import nodemailer from "nodemailer";
import { getStore } from "@netlify/blobs";

const address = () => (process.env.GUEST_ADDRESS || "").trim();
export const DOCS = [
  { key: "welcome-pack.pdf", name: "Welcome Pack - YourLondonStay.pdf", label: "Welcome Pack (guest guide)" },
  { key: "from-the-airport.pdf", name: "YourLondonStay - How to get here (from the airport).pdf", label: "How to get here (from the airport)" },
];
export const docsStore = () => getStore({ name: "guest-docs", consistency: "strong" });

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (k) => { const t = Date.parse(k + "T00:00:00Z"); return Number.isFinite(t) ? new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : k; };

function content(r, kind) {
  const ADDRESS = address() || "see the attached Welcome Pack";
  const first = (r.guest_name || "").trim().split(/\s+/)[0] || "there";
  const pay = kind === "crypto"
    ? "We are now checking your crypto payment and will confirm your dates by email or WhatsApp, usually within a few hours. If we cannot confirm the dates, we refund the full amount to the wallet it came from."
    : "Your card has been authorised (held), not charged yet. We check your dates and confirm by email or WhatsApp, usually within the hour. The payment is only taken once we confirm. If we cannot confirm your dates, the hold is released and you are not charged.";
  const amount = r.amount_paid || r.amount_due || "";
  const rows = [
    ["Booking reference", r.reference], ["Check-in", `${fmt(r.check_in)} (from 12:00)`], ["Check-out", `${fmt(r.check_out)} (by 11:00)`],
    ["Nights", r.nights], ["Guests", r.guests], ["Amount", amount], ["Address", ADDRESS],
  ].filter(([, v]) => v);
  const subject = `Your booking ${r.reference} – YourLondonStay (${fmt(r.check_in)} to ${fmt(r.check_out)})`;
  const text = `Hi ${first},\n\nThank you for booking YourLondonStay! Your booking reference is ${r.reference}.\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    `\n\n${pay}\n\nAttached you will find:\n• Welcome Pack: self check-in, Wi-Fi, house rules and local tips\n• How to get here: simple routes from every London airport and station\n\n` +
    `Self check-in with a key lockbox. We send you the lockbox code 24 hours before check-in.\n` +
    `Tip: download Citymapper (free) and type ${ADDRESS}. It guides you step by step with live train times.\n` +
    `3D walk from Barons Court station to our door: https://yourlondonstay.com/3d-tour/?route=barons\n\n` +
    `Cancellation: full refund if you cancel at least 45 days before check-in; no refund for later cancellations.\n\n` +
    `Questions? Just reply to this email, or WhatsApp +44 7848 108122.\n\nWe look forward to hosting you!\n\nDarko\nYourLondonStay · www.yourlondonstay.com\nEmail: 4yourlondonstay@gmail.com · WhatsApp +44 7848 108122`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:auto;color:#1d2230;line-height:1.55;font-size:15px">
<p style="font:600 12px Arial;letter-spacing:.18em;color:#86662f;margin:0 0 6px">YOURLONDONSTAY · BOOKING ${esc(r.reference)}</p>
<h2 style="font-family:Georgia,serif;font-weight:500;font-size:26px;margin:0 0 14px">Thank you for booking, ${esc(first)}!</h2>
<p>Your booking reference is <b>${esc(r.reference)}</b>.</p>
<table style="border-collapse:collapse;width:100%;background:#f7f3ec;border-radius:8px">${rows.map(([k, v]) => `<tr><td style="padding:8px 14px;color:#6b6f7a;width:42%">${esc(k)}</td><td style="padding:8px 14px"><b>${esc(v)}</b></td></tr>`).join("")}</table>
<p>${esc(pay)}</p>
<p><b>Attached:</b><br>• Welcome Pack: self check-in, Wi-Fi, house rules and local tips<br>• How to get here: simple routes from every London airport and station</p>
<p>Self check-in with a key lockbox. We send you the lockbox code 24 hours before check-in.<br>
Tip: download <b>Citymapper</b> (free) and type <b>${esc(ADDRESS)}</b>. It guides you step by step with live train times.<br>
<a href="https://yourlondonstay.com/3d-tour/?route=barons">3D walk from Barons Court station to our door</a></p>
<p style="font-size:13px;color:#6b6f7a">Cancellation: full refund if you cancel at least 45 days before check-in; no refund for later cancellations.</p>
<p>Questions? Just reply to this email, or WhatsApp <a href="https://wa.me/447848108122">+44 7848 108122</a>.</p>
<p>We look forward to hosting you!<br><br>Darko<br>YourLondonStay · <a href="https://yourlondonstay.com">www.yourlondonstay.com</a><br>4yourlondonstay@gmail.com · WhatsApp +44 7848 108122</p></div>`;
  return { subject, text, html };
}

// Sends once per booking reference. Returns { sent, reason? }.
export async function sendGuestWelcome(r, kind = "card") {
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const user = process.env.GMAIL_USER || "4yourlondonstay@gmail.com";
  if (!pass) return { sent: false, reason: "GMAIL_APP_PASSWORD not set" };
  if (!r || !r.guest_email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.guest_email)) return { sent: false, reason: "no guest email" };
  const log = getStore({ name: "guest-mail", consistency: "strong" });
  if (await log.get(r.reference, { type: "json" }).catch(() => null)) return { sent: false, reason: "already sent" };
  await log.setJSON(r.reference, { state: "sending", at: new Date().toISOString(), to: r.guest_email });

  const docs = docsStore(), attachments = [], missing = [];
  for (const d of DOCS) {
    const data = await docs.get(d.key, { type: "arrayBuffer" }).catch(() => null);
    if (data) attachments.push({ filename: d.name, content: Buffer.from(data), contentType: "application/pdf" }); else missing.push(d.key);
  }
  const { subject, text, html } = content(r, kind);
  try {
    const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    await t.sendMail({ from: `YourLondonStay <${user}>`, to: r.guest_email, replyTo: user, subject, text, html, attachments });
    await log.setJSON(r.reference, { state: "sent", at: new Date().toISOString(), to: r.guest_email, missing });
    if (missing.length) console.error("guest-mail: sent without", missing.join(", "), "- upload them in /admin");
    return { sent: true, missing };
  } catch (e) {
    console.error("guest-mail failed", r.reference, e && e.message);
    await log.delete(r.reference).catch(() => {});
    return { sent: false, reason: "send failed" };
  }
}

// Short plain-text email to the owner (used by the Stripe webhook and the daily capture check).
export async function sendOwnerMail(subject, text) {
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const user = process.env.GMAIL_USER || "4yourlondonstay@gmail.com";
  if (!pass) return false;
  try {
    const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    await t.sendMail({ from: `YourLondonStay <${user}>`, to: process.env.BOOKING_EMAIL || "4yourlondonstay@gmail.com", subject, text });
    return true;
  } catch (e) { console.error("owner-mail failed", e && e.message); return false; }
}
