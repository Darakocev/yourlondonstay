// Airbnb calendar sync (iCal).
// Reads the private Airbnb export link from the Netlify env var AIRBNB_ICAL_URL and returns
// the nights that are booked or blocked on Airbnb as ["YYYY-MM-DD", ...].
// Cached for 10 minutes in Netlify Blobs so Airbnb is not called on every page view.
// If Airbnb cannot be reached, the last good copy is used (never "everything free").
import { getStore } from "@netlify/blobs";

const DAY = 864e5;
const TTL = 10 * 60 * 1000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const toUtc = (v) => { const m = /(\d{4})(\d{2})(\d{2})/.exec(v || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };

export function parseIcal(text) {
  const lines = String(text).replace(/\r?\n[ \t]/g, "").split(/\r?\n/); // unfold wrapped lines
  const nights = new Set();
  let s = NaN, e = NaN, inEv = false;
  for (const l of lines) {
    if (l === "BEGIN:VEVENT") { inEv = true; s = e = NaN; continue; }
    if (l === "END:VEVENT") {
      if (inEv && Number.isFinite(s)) {
        const end = Number.isFinite(e) && e > s ? e : s + DAY; // DTEND is the checkout day (exclusive)
        for (let t = s; t < end && t - s < 400 * DAY; t += DAY) nights.add(iso(t));
      }
      inEv = false; continue;
    }
    if (!inEv) continue;
    if (l.startsWith("DTSTART")) s = toUtc(l.split(":").pop());
    else if (l.startsWith("DTEND")) e = toUtc(l.split(":").pop());
  }
  return [...nights].sort();
}

export async function airbnbNights() {
  const url = process.env.AIRBNB_ICAL_URL;
  if (!url) return [];
  let store, cached = null;
  try { store = getStore("yls-airbnb"); cached = await store.get("nights", { type: "json" }); } catch {}
  if (cached && Date.now() - cached.at < TTL) return cached.nights;
  try {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(url, { signal: ctl.signal, headers: { "user-agent": "YourLondonStay-calendar-sync" } });
    clearTimeout(timer);
    const txt = await r.text();
    if (!r.ok || !txt.includes("BEGIN:VCALENDAR")) throw new Error("bad ical");
    const nights = parseIcal(txt);
    try { await store?.setJSON("nights", { at: Date.now(), nights }); } catch {}
    return nights;
  } catch {
    return cached ? cached.nights : [];
  }
}
