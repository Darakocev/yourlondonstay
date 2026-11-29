// Public prices for the website calendar (edited in /admin). GET /api/prices
import { getStore } from "@netlify/blobs";
export default async () => {
  const c = (await getStore("prices").get("config", { type: "json" }).catch(() => null)) || {};
  return new Response(JSON.stringify({ weekday: c.weekday, weekend: c.weekend, min_stay: c.min_stay, overrides: c.overrides || {} }),
    { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
};
export const config = { path: "/api/prices" };
