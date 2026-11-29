import { createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";
// Shared price rules for card (checkout.mjs) and crypto (crypto.mjs) bookings.
// Keep these numbers in sync with CFG in index.html.
export const CFG = {
  blocked: [["2026-11-20","2026-12-01"],["2026-12-02","2026-12-08"],["2026-12-12","2027-11-23"]],
  lastDate: "2027-11-22",
  weekday: 125, weekend: 152, weekendNights: [5, 6],
  guestExtra: { 3: 38, 4: 53 },
  discounts: [[28, 0.28], [7, 0.07]],
  maxGuests: 4, maxNights: 120,
};
export const DAY = 864e5;
export const parse = (k) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
export const key = (t) => new Date(t).toISOString().slice(0, 10);
const blocked = new Set();
for (const [a, b] of CFG.blocked) for (let t = parse(a); t < parse(b); t += DAY) blocked.add(key(t));

// Prices set by the owner in /admin/prices.html (Netlify Blobs "yls-pricing", key "rates").
// Shape: { weekday:[Sun..Sat], guestExtra:{3,4}, days:{ "YYYY-MM-DD": { p, closed, minStay } } }
export const DEFAULT_RATES = {
  weekday: [0, 1, 2, 3, 4, 5, 6].map((d) => (CFG.weekendNights.includes(d) ? CFG.weekend : CFG.weekday)),
  guestExtra: { 3: CFG.guestExtra[3], 4: CFG.guestExtra[4] },
  days: {},
};
export async function loadRates() {
  try {
    const { getStore } = await import("@netlify/blobs");
    const r = await getStore("yls-pricing").get("rates", { type: "json" });
    return r && Array.isArray(r.weekday) && r.weekday.length === 7 ? { ...DEFAULT_RATES, ...r, days: r.days || {} } : DEFAULT_RATES;
  } catch { return DEFAULT_RATES; }
}
export const nightly = (t, g, R = DEFAULT_RATES) => {
  const o = R.days[key(t)] || {};
  let e = 0; for (let i = 3; i <= g; i++) e += (R.guestExtra || {})[i] || 0;
  return (o.p ?? R.weekday[new Date(t).getUTCDay()]) + e;
};

// Prices edited in /admin (Netlify Blobs "prices"/"config"): { weekday, weekend, min_stay, overrides: { "YYYY-MM-DD": { p, m, b } } }
// p = nightly price for 1–2 guests, m = minimum stay when checking in that night, b = 1 blocked / 0 open
// (an admin entry for a date overrides the fixed CFG.blocked ranges for that date).
export async function loadPrices() {
  try { return (await getStore("prices").get("config", { type: "json" })) || {}; } catch { return {}; }
}

// Returns { cin, cout, g, n, sub, disc } or { error, status }.
export function priceStay(checkIn, checkOut, guests, A = {}) {
  const ov = A.overrides || {}, wkd = +A.weekday || CFG.weekday, wke = +A.weekend || CFG.weekend;
export function priceStay(checkIn, checkOut, guests, R = DEFAULT_RATES) {
  const cin = parse(checkIn), cout = parse(checkOut), g = Math.floor(Number(guests));
  const now = new Date(), today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (!Number.isFinite(cin) || !Number.isFinite(cout) || cout <= cin) return { error: "Please choose valid dates.", status: 400 };
  if (!(g >= 1 && g <= CFG.maxGuests)) return { error: "Up to 4 guests.", status: 400 };
  const n = Math.round((cout - cin) / DAY);
  if (n > CFG.maxNights) return { error: "For stays over 120 nights, please message us.", status: 400 };
  let sub = 0;
  for (let t = cin; t < cout; t += DAY) {
    if (t < today || t > parse(CFG.lastDate) || (ov[key(t)] ? ov[key(t)].b : blocked.has(key(t)))) return { error: "Some of those nights are no longer available. Please choose other dates.", status: 409 };
    const o = ov[key(t)];
    sub += (o && +o.p > 0 ? +o.p : CFG.weekendNights.includes(new Date(t).getUTCDay()) ? wke : wkd) + extra(g);
  }
  const minStay = Math.max(1, +((ov[key(cin)] || {}).m) || +A.min_stay || 1);
  if (n < minStay) return { error: `The minimum stay for that check-in date is ${minStay} nights.`, status: 400 };
    if (t < today || t > parse(CFG.lastDate) || blocked.has(key(t)) || (R.days[key(t)] || {}).closed) return { error: "Some of those nights are no longer available. Please choose other dates.", status: 409 };
    sub += nightly(t, g, R);
  }
  const minStay = (R.days[key(cin)] || {}).minStay || 1;
  if (n < minStay) return { error: `The minimum stay from that date is ${minStay} nights.`, status: 400 };
  let disc = 0; for (const [min, p] of CFG.discounts) if (n >= min) { disc = Math.round(sub * p * 100) / 100; break; }
  return { cin, cout, g, n, sub, disc };
}

// Discount codes. Only SHA-256 hashes are stored, so the public code does not reveal them.
// To add a code: run  printf %s "CODE" | sha256sum  and add a line here.
const PROMOS = {
  "43f870f625677a868d0ac7a341780e027b590e88ae3952d4911808d0fbd65c9c": { type: "fixed", pence: 100, label: "Special price" }, // owner test code
  "1b32369945793aa89de9acc14a70fd7bd6d0bc61dab2d2251e186b6960e40a0d": { type: "percent", value: 10, label: "10% off" },
};
export const normCode = (c) => String(c || "").trim().toUpperCase().replace(/\s+/g, "").slice(0, 40);
const promoStatic = (c) => { const n = normCode(c); return n ? PROMOS[createHash("sha256").update(n).digest("hex")] || null : null; };

// Applies a discount code to a price in pence (same rules for card and crypto).
export const applyPromo = (pence, promo) => promo ? Math.max(0, promo.type === "percent" ? Math.round(pence * (100 - promo.value) / 100) : promo.pence) : pence;

// Static codes above, plus one-time personal codes (e.g. STAY5-XXXXXX from the 3-day reminder email)
// stored in Netlify Blobs "codes": { percent, expires_at, used_at }.
export async function promoFor(c) {
  const s = promoStatic(c); if (s) return s;
  const n = normCode(c); if (!/^STAY5-[A-Z0-9]{6}$/.test(n)) return null;
  try {
    const d = await getStore("codes").get(n, { type: "json" });
    if (!d || d.used_at || Date.parse(d.expires_at) < Date.now()) return null;
    return { type: "percent", value: d.percent || 5, label: `${d.percent || 5}% off` };
  } catch { return null; }
}
