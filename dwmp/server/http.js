/* Small helpers every route uses. */

// A JSON answer that is never cached and never listed by search engines
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", ...headers }
});

// A mistake the visitor can fix: thrown by a route, turned into { error } by the router
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// POST/PUT/DELETE only from this site's own pages (a browser always sends Origin on these)
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

// The visitor's IP on Cloudflare (for the login lockout); "local" when testing on your PC
export const clientIp = request => request.headers.get("cf-connecting-ip") || "local";

// Read a JSON body, with a size limit so nobody can send megabytes of text
export async function readJson(request, maxBytes = 200 * 1024) {
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "That's too much text.");
  try { return text ? JSON.parse(text) : {}; } catch { throw new HttpError(400, "That didn't arrive right. Try again."); }
}
