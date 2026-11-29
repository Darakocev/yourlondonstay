// Login for /admin. One user: "Admin".
// The password is kept only as a scrypt hash. To change it, set ADMIN_PASSWORD_HASH in Netlify
// (generate with: node -e "const c=require('crypto'),s=c.randomBytes(16);console.log('scrypt:15:'+s.toString('hex')+':'+c.scryptSync(process.argv[1],s,32,{N:2**15,r:8,p:1,maxmem:64<<20}).toString('hex'))" "NEW-PASSWORD")
import { scryptSync, timingSafeEqual, createHmac, randomBytes, createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";

export const ADMIN_USER = "Admin";
// No default hash in code: this repository is public, so the hash must live only in Netlify.
// If ADMIN_PASSWORD_HASH is not set, every login is refused (fail closed).
const TTL = 8 * 3600e3; // 8 hours

export function checkPassword(pw) {
  const [alg, n, salt, hex] = (process.env.ADMIN_PASSWORD_HASH || "").trim().split(":");
  if (alg !== "scrypt" || !salt || !hex) return false;
  const got = scryptSync(String(pw || ""), Buffer.from(salt, "hex"), 32, { N: 2 ** +n, r: 8, p: 1, maxmem: 64 << 20 });
  return timingSafeEqual(got, Buffer.from(hex, "hex"));
}

// Signing secret. Must be the same in every function instance, otherwise a fresh login token is
// rejected on the next request and the dashboard signs you out.
// 1) ADMIN_SECRET env, 2) derived from server-only secrets already set in Netlify,
// 3) last resort: one random secret kept in Blobs with strong consistency.
let cached;
async function secret() {
  if (cached) return cached;
  if (process.env.ADMIN_SECRET) return (cached = process.env.ADMIN_SECRET);
  const env = ["STRIPE_SECRET_KEY", "STATS_KEY", "ADMIN_PASSWORD", "ANALYTICS_SALT"].map((k) => process.env[k] || "").join("|");
  if (env.replace(/\|/g, "").length >= 16) return (cached = createHash("sha256").update("yls-admin|" + env).digest("hex"));
  const s = getStore({ name: "admin", consistency: "strong" });
  cached = await s.get("secret");
  if (!cached) { await s.set("secret", randomBytes(32).toString("hex"), { onlyIfNew: true }).catch(() => {}); cached = await s.get("secret"); }
  return cached;
}
const sign = async (body) => createHmac("sha256", await secret()).update(body).digest("base64url");

export async function issueToken() {
  const body = Buffer.from(JSON.stringify({ u: ADMIN_USER, exp: Date.now() + TTL })).toString("base64url");
  return `${body}.${await sign(body)}`;
}
export async function verify(req) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const [body, sig] = t.split(".");
  if (!body || !sig) return null;
  const want = await sign(body);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try { const p = JSON.parse(Buffer.from(body, "base64url").toString()); return p.exp > Date.now() ? p.u : null; } catch { return null; }
}

// Brute-force protection: 5 wrong passwords per IP → locked for 15 minutes.
export async function rateLimited(ip, failed) {
  const s = getStore("admin"), k = `fail/${String(ip || "x").replace(/[^0-9a-f.:]/gi, "")}`;
  const r = (await s.get(k, { type: "json" }).catch(() => null)) || { n: 0, until: 0 };
  if (Date.now() < r.until) return true;
  if (failed === true) { r.n++; if (r.n >= 5) { r.n = 0; r.until = Date.now() + 15 * 60e3; } await s.setJSON(k, r); }
  if (failed === false && r.n) await s.delete(k);
  return false;
}
