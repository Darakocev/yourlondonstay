// Closes the nights of a new direct booking in the price calendar (Netlify Blobs "yls-pricing"),
// so a second guest cannot book the same dates before the owner updates Airbnb.
// Owner's rule: also close one night before check-in and the night after check-out (same as Airbnb).
// If the owner declines the booking, he reopens the nights in /admin → Prices.
import { getStore } from "@netlify/blobs";
import { DEFAULT_RATES, parse, key, DAY } from "./pricing.mjs";

export async function holdDates(checkIn, checkOut, ref) {
  const a = parse(checkIn), b = parse(checkOut);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a || (b - a) / DAY > 180) return false;
  const store = getStore("yls-pricing");
  // Read errors must stop us: writing defaults over the owner's real prices would be worse than no hold.
  const cur = await store.get("rates", { type: "json" });
  const R = cur && Array.isArray(cur.weekday) && cur.weekday.length === 7 ? cur : { ...DEFAULT_RATES, days: {} };
  const days = { ...(R.days || {}) };
  for (let t = a - DAY; t < b + DAY; t += DAY) { const k = key(t); days[k] = { ...(days[k] || {}), closed: true }; }
  await store.setJSON("rates", { ...R, days, updatedAt: new Date().toISOString(), lastHold: String(ref || "") });
  return true;
}
