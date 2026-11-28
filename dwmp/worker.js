/* =========================================================
   Date With Me, Please! · Cloudflare Pages Worker (copied to dist-dwmp/_worker.js by the build)

   Lets the creator page upload photos from the phone's gallery:
     POST /api/photo      body = one JPEG/PNG/WebP image (the page shrinks it first)
                          → { url: "/p/<random>.jpg" }   (relative: the page resolves it on this site)
     GET  /api/photo      → { ok: true }   (the page checks this to know uploads work here)
     GET  /p/<random>.jpg → the photo, from the R2 bucket
   Everything else is the static site (env.ASSETS).

   Setup (once): create an R2 bucket (e.g. "dwmp-photos") and bind it to the Pages project as PHOTOS
   (Pages project → Settings → Bindings → R2 bucket). Without the binding, uploads answer 503
   and the creator page falls back to photo links.

   Photo names are 32 random hex characters, so they can't be guessed, but anyone who has
   a page's link can open its photos. Nothing lists them.
   ========================================================= */
const MAX_BYTES = 3 * 1024 * 1024;   // the page sends ~200–600 KB; this is only a ceiling
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const NAME = /^\/p\/([0-9a-f]{32})\.(jpg|png|webp)$/;

// The first bytes of each allowed image type, so nothing else gets stored under an image name
function looksLike(type, b) {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (type === "image/webp") return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
  return false;
}

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" }
});

async function upload(request, env) {
  if (!env.PHOTOS) return json({ error: "Photo uploads aren't set up on this site yet." }, 503);
  // Only from this site's own pages
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "Not allowed." }, 403);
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

async function photo(request, env, match) {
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/photo") {
      if (request.method === "POST") return upload(request, env);
      if (request.method === "GET") return json({ ok: !!env.PHOTOS });
      return json({ error: "Method not allowed." }, 405);
    }
    const m = NAME.exec(url.pathname);
    if (m && (request.method === "GET" || request.method === "HEAD")) return photo(request, env, m);
    // Never hand out the worker's own files (Cloudflare keeps them private too; this is a second lock)
    if (/^\/_(worker|headers|redirects|routes)/i.test(url.pathname)) return new Response("Not found", { status: 404 });

    // The static site. The worker answers every request, so it adds the "don't list this site" header itself.
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set("x-robots-tag", "noindex, nofollow");
    return out;
  }
};
