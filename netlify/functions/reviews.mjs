// Public list of approved direct-booking reviews for the website (empty until reviews are approved).
// Kept so the page's request gets a valid answer instead of a 404 error.
import { getStore } from "@netlify/blobs";
export default async () => {
  let list = [];
  try { list = (await getStore("reviews").get("approved", { type: "json" })) || []; } catch {}
  return new Response(JSON.stringify(list), { headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } });
};
export const config = { path: "/api/reviews" };
