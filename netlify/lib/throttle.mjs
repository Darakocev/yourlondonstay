// Simple per-IP rate limit for public endpoints (forms, uploads, stats key).
// Returns true when the caller is over the limit. Fails open if Blobs is unavailable,
// so a storage hiccup never blocks real guests.
import { getStore } from "@netlify/blobs";

export async function throttled(bucket, ip, max, windowMs) {
  try {
    const s = getStore("throttle");
    const k = `${bucket}/${String(ip || "x").replace(/[^0-9a-f.:]/gi, "")}`;
    const now = Date.now();
    const r = (await s.get(k, { type: "json" }).catch(() => null)) || { n: 0, start: now };
    if (now - r.start > windowMs) { r.n = 0; r.start = now; }
    r.n++;
    await s.setJSON(k, r);
    return r.n > max;
  } catch {
    return false;
  }
}
