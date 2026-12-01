/* =========================================================
   Photo uploads from the creator page (moved here from worker.js, unchanged behavior):
     POST /api/photo      body = one JPEG/PNG/WebP image (the page shrinks it first)
                          → { url: "/p/<random>.jpg" }
     GET  /api/photo      → { ok: true }   (the page checks this to know uploads work here)
     GET  /p/<random>.jpg → the photo, from the R2 bucket

   Photo names are 32 random hex characters, so they can't be guessed, but anyone who has
   a page's link can open its photos. Nothing lists them.
   ========================================================= */
import { json } from "./http.js";

const MAX_BYTES = 3 * 1024 * 1024;   // the page sends ~200–600 KB; this is only a ceiling
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const PHOTO_NAME = /^\/p\/([0-9a-f]{32})\.(jpg|png|webp)$/;

// The first bytes of each allowed image type, so nothing else gets stored under an image name
export function looksLike(type, b) {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (type === "image/webp") return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
  return false;
}

export const uploadsReady = (request, env) => json({ ok: !!env.PHOTOS });

export async function uploadPhoto(request, env) {
  if (!env.PHOTOS) return json({ error: "Photo uploads aren't set up on this site yet." }, 503);
  const type = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!TYPES[type]) return json({ error: "Only JPEG, PNG or WebP photos." }, 415);
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BYTES) return json({ error: "That photo is too big." }, 413);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_BYTES) return json({ error: bytes.length ? "That photo is too big." : "No photo received." }, bytes.length ? 413 : 400);
  if (!looksLike(type, bytes)) return json({ error: "That file isn't a photo." }, 415);

  const id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, "0")).join("");
  const key = `p/${id}.${TYPES[type]}`;
  await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
  return json({ url: "/" + key });
}

export async function servePhoto(request, env, match) {
  if (!env.PHOTOS) return new Response("Not found", { status: 404 });
  const obj = await env.PHOTOS.get(`p/${match[1]}.${match[2]}`);
  if (!obj) return new Response("Not found", { status: 404 });
  const headers = new Headers({
    "content-type": (obj.httpMetadata && obj.httpMetadata.contentType) || "image/jpeg",
    "cache-control": "public, max-age=31536000, immutable",
    "x-robots-tag": "noindex, nofollow",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'"
  });
  if (obj.httpEtag) headers.set("etag", obj.httpEtag);
  return new Response(request.method === "HEAD" ? null : obj.body, { headers });
}
