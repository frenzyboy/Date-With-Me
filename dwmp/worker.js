/* =========================================================
   Date With Me, Please! · the server (Cloudflare Pages "advanced mode").

   The build writes dist-dwmp/_worker.js as one line that points here; `wrangler pages dev`
   and `wrangler pages deploy` bundle this file with dwmp/server/ and mysql2. The server
   code never lands in dist-dwmp/ as a plain file, so it is never served to visitors.
   Dashboard drag-and-drop uploads don't bundle: deploy with `npm run deploy`.

   Routes are listed in ROUTES below. Everything that isn't a route is the static site.

   Setup (once):
   - R2 bucket (e.g. "dwmp-photos") bound as PHOTOS: photo uploads, payment screenshots,
     Hannah's photos (under private/).
   - MySQL database "webloverdb" through Hyperdrive, bound as HYPERDRIVE (see wrangler.toml).
     Tables: dwmp/schema.sql (`npm run db:setup`).
   Without a binding, its routes answer 503 and the pages show that the feature isn't on.
   ========================================================= */
import { json, HttpError, sameOrigin } from "./server/http.js";
import { openDb } from "./server/db.js";
import { PHOTO_NAME, uploadsReady, uploadPhoto, servePhoto } from "./server/photos.js";
import { signup, login, logout, me, updateMe, changePassword, logoutAll } from "./server/auth.js";
import * as hannah from "./server/hannah.js";
import * as invitations from "./server/invitations.js";
import * as payments from "./server/payments.js";
import * as admin from "./server/admin.js";

// Is the database reachable? Used by the pages to know logins and payments work here.
async function health(request, env, { db }) {
  if (!db.ready) return json({ ok: false, db: false });
  try {
    await db.query("SELECT 1");
    return json({ ok: true, db: true });
  } catch (e) {
    console.error("health:", e && e.message);
    return json({ ok: false, db: false }, 503);
  }
}

// [method, path pattern, handler(request, env, { db, match, ctx })]
const ROUTES = [
  ["GET",  /^\/api\/health$/, health],
  ["POST", /^\/api\/account\/signup$/, signup],
  ["POST", /^\/api\/account\/login$/,  login],
  ["POST", /^\/api\/account\/logout$/, logout],
  ["GET",  /^\/api\/account\/me$/,     me],
  ["PUT",  /^\/api\/account\/me$/,     updateMe],
  ["POST", /^\/api\/account\/password$/,   changePassword],
  ["POST", /^\/api\/account\/logout-all$/, logoutAll],
  ["GET",  /^\/api\/invitations\/mine$/,         invitations.listMine],
  ["POST", /^\/api\/invitations$/,               invitations.create],
  ["GET",  /^\/api\/invitations\/([^/]+)$/,      invitations.getOne],
  ["PUT",  /^\/api\/invitations\/([^/]+)$/,      invitations.update],
  ["DELETE", /^\/api\/invitations\/([^/]+)$/,    invitations.remove],
  ["POST", /^\/api\/invitations\/([^/]+)\/payments$/, payments.pay],
  ["GET",  /^\/api\/price$/,                     payments.price],
  ["GET",  /^\/api\/invite\/([^/]+)$/,           invitations.publicInvite],
  ["POST", /^\/api\/invite\/([^/]+)\/yes$/,      invitations.saidYes],
  ["GET",  /^\/api\/invitations\/([^/]+)\/versions$/,          invitations.listVersions],
  ["GET",  /^\/api\/invitations\/([^/]+)\/versions\/(\d+)$/,   invitations.getVersion],
  ["POST", /^\/api\/admin\/cleanup-drafts$/,      admin.cleanupDrafts],
  ["GET",  /^\/api\/admin\/export\.csv$/,         admin.exportCsv],
  ["GET",  /^\/api\/admin\/summary$/,                     admin.summary],
  ["GET",  /^\/api\/admin\/payments$/,                    admin.listPayments],
  ["GET",  /^\/api\/admin\/payments\/(\d+)$/,             admin.getPayment],
  ["GET",  /^\/api\/admin\/payments\/(\d+)\/receipt$/,    admin.receipt],
  ["POST", /^\/api\/admin\/payments\/(\d+)\/approve$/,    admin.approve],
  ["POST", /^\/api\/admin\/payments\/(\d+)\/reject$/,     admin.reject],
  ["GET",  /^\/api\/admin\/settings$/,                    admin.getSettings],
  ["PUT",  /^\/api\/admin\/settings$/,                    admin.putSettings],
  ["POST", /^\/api\/admin\/invitations\/([^/]+)\/on$/,    admin.setInvitationOn],
  ["DELETE", /^\/api\/admin\/invitations\/([^/]+)$/,      admin.deleteInvitation],
  ["POST", /^\/api\/admin\/cleanup-receipts$/,            admin.cleanupReceipts],
  ["GET",  /^\/api\/admin\/users$/,                       admin.listUsers],
  ["GET",  /^\/api\/admin\/users\/(\d+)\/invitations$/,   admin.userInvitations],
  ["POST", /^\/api\/admin\/users\/(\d+)\/reset-password$/, admin.resetPassword],
  ["POST", /^\/api\/admin\/users\/(\d+)\/disable$/,       admin.setUserDisabled],
  ["GET",  /^\/api\/admin\/hannah\/photos$/,              hannah.photos],
  ["GET",  /^\/api\/admin\/hannah\/link$/,                hannah.link],
  ["GET",  /^\/api\/admin\/hannah\/photo\/(.+)$/,         hannah.photo],
  ["GET",  /^\/api\/photo$/,  uploadsReady],
  ["POST", /^\/api\/photo$/,  uploadPhoto],
  ["GET",  PHOTO_NAME,        (req, env, x) => servePhoto(req, env, x.match)],
  ["HEAD", PHOTO_NAME,        (req, env, x) => servePhoto(req, env, x.match)]
];

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const matches = ROUTES.map(([method, re, fn]) => ({ method, fn, match: re.exec(url.pathname) })).filter(r => r.match);
  if (!matches.length) return null;   // not ours: the static site
  const hit = matches.find(r => r.method === request.method);
  if (!hit) return json({ error: "Method not allowed." }, 405);
  if (!["GET", "HEAD"].includes(request.method) && !sameOrigin(request)) return json({ error: "Not allowed." }, 403);

  const db = openDb(env, ctx);
  try {
    return await hit.fn(request, env, { db, match: hit.match, ctx });
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(`${request.method} ${url.pathname}:`, e && (e.stack || e.message));
    return json({ error: "Something went wrong on our side. Try again in a moment." }, 500);
  } finally {
    db.close();
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Never hand out the worker's own files (Cloudflare keeps them private too; this is a second lock)
    if (/^\/_(worker|headers|redirects|routes)/i.test(url.pathname)) return new Response("Not found", { status: 404 });

    const answer = await route(request, env, ctx);
    if (answer) return answer;
    if (url.pathname.startsWith("/api/")) return json({ error: "Not found." }, 404);

    // The static site. The worker answers every request, so it adds the "don't list this site" header itself.
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set("x-robots-tag", "noindex, nofollow");
    return out;
  }
};
