// One-click unsubscribe link from the 5% reminder email: /api/unsubscribe?k=<id>
import { getStore } from "@netlify/blobs";
export default async (req) => {
  const k = (new URL(req.url).searchParams.get("k") || "").replace(/[^a-f0-9]/g, "").slice(0, 32);
  const store = getStore("leads"), cur = k && (await store.get(`email/${k}`, { type: "json" }).catch(() => null));
  if (cur) await store.setJSON(`email/${k}`, { ...cur, consent: false, unsubscribed_at: new Date().toISOString() });
  return new Response("<!doctype html><meta name=viewport content='width=device-width'><body style='font-family:system-ui;padding:40px'><h2>You are unsubscribed.</h2><p>You will not receive offers from Your London Stay.</p>", { headers: { "content-type": "text/html; charset=utf-8" } });
};
export const config = { path: "/api/unsubscribe" };
