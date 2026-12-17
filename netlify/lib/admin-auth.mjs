// Login for /admin. One user: "Admin".
// The password is kept only as a scrypt hash. To change it, set ADMIN_PASSWORD_HASH in Netlify
// (generate with: node -e "const c=require('crypto'),s=c.randomBytes(16);console.log('scrypt:15:'+s.toString('hex')+':'+c.scryptSync(process.argv[1],s,32,{N:2**15,r:8,p:1,maxmem:64<<20}).toString('hex'))" "NEW-PASSWORD")
import { scryptSync, timingSafeEqual, createHmac, randomBytes, createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";

export const ADMIN_USER = "Admin";
// The password hash must live only in Netlify (ADMIN_PASSWORD_HASH), because this repository is public.
// LEGACY_HASH keeps the old password working ONLY until ADMIN_PASSWORD_HASH is set; once it is set,
// the old password stops working automatically. Remove LEGACY_HASH after that.
const LEGACY_HASH = "scrypt:15:e0a2b69e02dc2fa6a7c5b91fc45a143a:1a6450ac2429fc42b62ebbadfe7be33d2a909f3a12bb373257d42726eed5f420";
const TTL = 8 * 3600e3; // 8 hours

// The current password hash: one set with "Reset password" (kept privately in Netlify Blobs) wins,
// then ADMIN_PASSWORD_HASH, then the legacy hash. changedAt signs out every older login.
const pwStore = () => getStore({ name: "admin", consistency: "strong" });
async function currentHash() {
  const b = await pwStore().get("pwhash", { type: "json" }).catch(() => null);
  return { hash: (b && b.hash) || (process.env.ADMIN_PASSWORD_HASH || LEGACY_HASH).trim(), changedAt: (b && b.changedAt) || 0 };
}
const SCRYPT = { r: 8, p: 1, maxmem: 64 << 20 };
export async function checkPassword(pw) {
  const [alg, n, salt, hex] = (await currentHash()).hash.split(":");
  if (alg !== "scrypt" || !salt || !hex) return false;
  const got = scryptSync(String(pw || ""), Buffer.from(salt, "hex"), 32, { N: 2 ** +n, ...SCRYPT });
  return timingSafeEqual(got, Buffer.from(hex, "hex"));
}
export async function setPassword(pw) {
  const salt = randomBytes(16);
  const hash = `scrypt:15:${salt.toString("hex")}:${scryptSync(String(pw), salt, 32, { N: 2 ** 15, ...SCRYPT }).toString("hex")}`;
  await pwStore().setJSON("pwhash", { hash, changedAt: Date.now() });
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
  const body = Buffer.from(JSON.stringify({ u: ADMIN_USER, iat: Date.now(), exp: Date.now() + TTL })).toString("base64url");
  return `${body}.${await sign(body)}`;
}
export async function verify(req) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const [body, sig] = t.split(".");
  if (!body || !sig) return null;
  const want = await sign(body);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  let p; try { p = JSON.parse(Buffer.from(body, "base64url").toString()); } catch { return null; }
  if (!(p.exp > Date.now())) return null;
  const { changedAt } = await currentHash();
  return (p.iat || 0) >= changedAt ? p.u : null;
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
