// Scheduled every day: deletes personal data we no longer need, so the retention periods promised in the
// Privacy Notice (/privacy/) happen automatically (UK GDPR storage limitation, Article 5(1)(e)).
// Each run is limited in time and in the number of deletions; anything left is handled the next day.
import { getStore as realGetStore } from "@netlify/blobs";

const DAY = 864e5;
export const RULES = {
  analyticsDays: 427, // website statistics: about 14 months
  leadsDays: 365,     // optional 5% offer sign-ups: 12 months after sign-up
  codesDays: 365,     // personal discount codes: 12 months after they were issued
  reviewsDays: 365,   // reviews that were never published (pending or rejected): 12 months
  throttleDays: 2,    // rate-limit records (IP addresses)
};

// Booking records and crypto payment proofs: 6 years after the end of the UK tax year (5 April) in which the stay ended.
export function bookingExpiry(checkOut) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(checkOut || ""));
  if (!m) return NaN;
  const y = +m[1], afterApril5 = +m[2] > 4 || (+m[2] === 4 && +m[3] > 5);
  const taxYearEnd = Date.UTC(afterApril5 ? y + 1 : y, 3, 6); // first moment after 5 April
  return Date.UTC(new Date(taxYearEnd).getUTCFullYear() + 6, 3, 6);
}

export async function runRetention({ getStore = realGetStore, now = Date.now(), maxDeletes = 1500, maxMs = 20000 } = {}) {
  const started = Date.now(), counts = {};
  let left = maxDeletes;
  const timeUp = () => left <= 0 || Date.now() - started > maxMs;
  const older = (iso, days) => { const t = Date.parse(iso); return Number.isFinite(t) && t < now - days * DAY; };

  async function remove(store, keys, label) {
    for (let i = 0; i < keys.length && !timeUp(); i += 20) {
      const batch = keys.slice(i, i + Math.min(20, left));
      await Promise.all(batch.map((k) => store.delete(k)));
      left -= batch.length;
      counts[label] = (counts[label] || 0) + batch.length;
    }
  }
  async function eachJSON(store, prefix, test, label) {
    if (timeUp()) return;
    const { blobs } = await store.list(prefix ? { prefix } : undefined);
    const doomed = [];
    for (let i = 0; i < blobs.length && !timeUp(); i += 25) {
      const recs = await Promise.all(blobs.slice(i, i + 25).map((b) => store.get(b.key, { type: "json" }).then((r) => [b.key, r]).catch(() => [b.key, null])));
      for (const [k, r] of recs) if (r && test(r, k)) doomed.push(k);
    }
    await remove(store, doomed, label);
  }

  // 1. Website statistics, stored as e/<YYYY-MM-DD>/<event>
  const analytics = getStore("analytics");
  const cutoffDay = new Date(now - RULES.analyticsDays * DAY).toISOString().slice(0, 10);
  const { directories = [] } = await analytics.list({ prefix: "e/", directories: true });
  for (const dir of [...directories].sort()) {
    if (timeUp()) break;
    const day = String(dir).replace(/^e\//, "").replace(/\/$/, "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day >= cutoffDay) continue;
    const { blobs } = await analytics.list({ prefix: `e/${day}/` });
    await remove(analytics, blobs.map((b) => b.key), "analytics");
  }

  // 1b. Daily random keys used to make the visitor code (track.mjs): keep only today's and yesterday's
  if (!timeUp()) {
    const salts = getStore("analytics-salt"), { blobs } = await salts.list();
    const keepFrom = new Date(now - DAY).toISOString().slice(0, 10);
    await remove(salts, blobs.map((b) => b.key).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k < keepFrom), "analytics_salts");
  }

  // 2. Optional 5% offer sign-ups, and the old visit links ("sid/…") that are no longer used
  const leads = getStore("leads");
  await eachJSON(leads, "email/", (r) => older(r.at, RULES.leadsDays), "leads");
  if (!timeUp()) { const { blobs } = await leads.list({ prefix: "sid/" }); await remove(leads, blobs.map((b) => b.key), "lead_visit_links"); }

  // 3. Personal discount codes
  await eachJSON(getStore("codes"), "", (r) => older(r.created_at, RULES.codesDays), "codes");

  // 4. Reviews that were never published
  await eachJSON(getStore("reviews"), "r/", (r) => r.status !== "approved" && older(r.at, RULES.reviewsDays), "reviews_unpublished");

  // 5. Rate-limit records (forms and uploads) and failed admin sign-in records (IP addresses)
  await eachJSON(getStore("throttle"), "", (r) => Number.isFinite(r.start) && r.start < now - RULES.throttleDays * DAY, "throttle");
  await eachJSON(getStore("admin"), "fail/", (r) => (r.at || 0) < now - RULES.throttleDays * DAY && (r.until || 0) < now, "admin_signin_records");

  // 6. Booking records (and their admin notes) after the 6-year tax record period
  if (!timeUp()) {
    const bookings = getStore("bookings"), meta = getStore("booking-meta");
    const doomed = [];
    await eachJSON(bookings, "", (r, k) => { const x = bookingExpiry(r.check_out); if (Number.isFinite(x) && x < now) { doomed.push(k); return true; } return false; }, "bookings");
    await remove(meta, doomed, "booking_notes");
  }

  // 7. Crypto payment screenshots after the same period
  if (!timeUp()) {
    const proofs = getStore("crypto-proofs");
    const { blobs } = await proofs.list();
    const doomed = [];
    for (const b of blobs) {
      if (timeUp()) break;
      const md = await proofs.getMetadata(b.key).catch(() => null);
      const x = bookingExpiry(md?.metadata?.check_out || md?.metadata?.created);
      if (Number.isFinite(x) && x < now) doomed.push(b.key);
    }
    await remove(proofs, doomed, "crypto_proofs");
  }

  return { counts, deleted: maxDeletes - left, finished: !timeUp() };
}

export default async () => {
  const r = await runRetention();
  console.log("retention", JSON.stringify(r));
};

export const config = { schedule: "@daily" };
