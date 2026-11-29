// Public prices for the website calendar (edited in /admin). GET /api/prices
import { getStore } from "@netlify/blobs";
export default async () => {
  const c = (await getStore("prices").get("config", { type: "json" }).catch(() => null)) || {};
  return new Response(JSON.stringify({ weekday: c.weekday, weekend: c.weekend, min_stay: c.min_stay, overrides: c.overrides || {} }),
    { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
};
// Nightly prices set by the owner.
// GET  /api/prices            -> public rates (the booking calendar reads these)
// POST /api/prices?login=1    -> checks the password
// PUT  /api/prices            -> saves rates; needs header "x-admin-key" equal to ADMIN_PASSWORD
//                                (or STATS_KEY if ADMIN_PASSWORD is not set)
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";
import { DEFAULT_RATES, loadRates } from "../lib/pricing.mjs";

const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const okPassword = (given) => {
  const real = process.env.ADMIN_PASSWORD || process.env.STATS_KEY || "";
  if (!real || !given) return false;
  const h = (x) => createHash("sha256").update(String(x)).digest();
  return timingSafeEqual(h(given), h(real));
};

const num = (v, lo, hi) => (Number.isFinite(+v) && +v >= lo && +v <= hi ? Math.round(+v) : null);

function clean(input) {
  const out = { weekday: [...DEFAULT_RATES.weekday], guestExtra: { ...DEFAULT_RATES.guestExtra }, days: {} };
  if (Array.isArray(input.weekday) && input.weekday.length === 7) out.weekday = input.weekday.map((v, i) => num(v, 1, 5000) ?? DEFAULT_RATES.weekday[i]);
  for (const g of [3, 4]) { const v = num(input.guestExtra?.[g], 0, 1000); if (v !== null) out.guestExtra[g] = v; }
  for (const [d, v] of Object.entries(input.days || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !v || typeof v !== "object") continue;
    const e = {};
    const p = num(v.p, 1, 5000); if (p !== null) e.p = p;
    if (v.closed === true) e.closed = true;
    const m = num(v.minStay, 2, 365); if (m !== null) e.minStay = m;
    if (Object.keys(e).length) out.days[d] = e;
  }
  out.updatedAt = new Date().toISOString();
  return out;
}

export default async (req) => {
  if (req.method === "GET") return json(await loadRates());
  if (!process.env.ADMIN_PASSWORD && !process.env.STATS_KEY) return json({ error: "Set ADMIN_PASSWORD in Netlify." }, 503);
  if (!okPassword(req.headers.get("x-admin-key"))) return json({ error: "Wrong password." }, 401);
  if (req.method === "POST" && new URL(req.url).searchParams.has("login")) return json({ ok: true });
  if (req.method === "PUT") {
    let body; try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
    const data = clean(body);
    await getStore("yls-pricing").setJSON("rates", data);
    return json({ ok: true, updatedAt: data.updatedAt });
  }
  return json({ error: "Method not allowed" }, 405);
};

export const config = { path: "/api/prices" };
