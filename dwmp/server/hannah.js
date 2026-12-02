/* =========================================================
   The admin page's Hannah tab: her photos, for the admin only.

     GET /api/admin/hannah/photos              → { batches: [{ batch: 1, photos: [{ name, size }] }] }
     GET /api/admin/hannah/photo/batch-<n>/<f> → the photo (never cached, never public)
     GET /api/admin/hannah/link                → { url } her invitation's address, from the HANNAH_URL setting
                                                  (.env locally, a Cloudflare secret live), so it's in no public file

   The photos live in R2 under private/hannah/ (put there by `npm run upload-hannah`), never in
   dist-dwmp/. Nothing here mentions her second name.
   ========================================================= */
import { json, HttpError } from "./http.js";
import { requireAdmin } from "./auth.js";

const PREFIX = "private/hannah/";
export const NAME = /^batch-(\d{1,2})\/([A-Za-z0-9_.-]{1,120}\.(?:webp|jpe?g|png))$/;

export async function photos(request, env, { db }) {
  await requireAdmin(db, request);
  if (!env.PHOTOS) throw new HttpError(503, "Photo storage isn't set up on this site.");
  const all = [];
  let cursor;
  do {
    const page = await env.PHOTOS.list({ prefix: PREFIX, cursor, limit: 1000 });
    all.push(...page.objects);
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  const byBatch = new Map();
  for (const o of all) {
    const name = o.key.slice(PREFIX.length), m = NAME.exec(name);
    if (!m) continue;
    const n = Number(m[1]);
    if (!byBatch.has(n)) byBatch.set(n, []);
    byBatch.get(n).push({ name, size: o.size });
  }
  const batches = [...byBatch.entries()].sort((a, b) => a[0] - b[0])
    .map(([batch, list]) => ({ batch, photos: list.sort((a, b) => a.name.localeCompare(b.name)) }));
  return json({ batches });
}

export async function link(request, env, { db }) {
  await requireAdmin(db, request);
  const url = String(env.HANNAH_URL || "").trim();
  return json({ url: /^https:\/\//.test(url) ? url : "" }, 200, { "cache-control": "private, no-store" });
}

export async function photo(request, env, { db, match }) {
  await requireAdmin(db, request);
  const name = decodeURIComponent(match[1]);
  if (!NAME.test(name) || !env.PHOTOS) return new Response("Not found", { status: 404 });
  const obj = await env.PHOTOS.get(PREFIX + name);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "content-type": (obj.httpMetadata && obj.httpMetadata.contentType) || "image/webp",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex, nofollow",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'"
    }
  });
}
