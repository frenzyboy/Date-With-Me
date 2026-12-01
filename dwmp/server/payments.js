/* =========================================================
   Paying for an invitation with Maya.

     GET  /api/price                         → { price: 149 | null }   (null: the admin hasn't set one yet)
     POST /api/invitations/<id>/payments     multipart form: reference (Maya reference number),
                                             screenshot (JPEG/PNG/WebP, the page shrinks it first)
                                             → { invitation, payment }

   Only the owner can pay, only for a draft or a rejected invitation, and only once at a time
   (a waiting payment blocks a second one). The amount is always the current price from the
   server, never a number the page sends. The screenshot goes to R2 under receipts/ and is
   never served publicly: only the admin page shows it (P0.6).
   The invitation moves to "waiting"; its texts stay editable.
   ========================================================= */
import { json, HttpError } from "./http.js";
import { requireUser } from "./auth.js";
import { ID } from "./invitations.js";
import { looksLike } from "./photos.js";
import { randomToken } from "./password.js";

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const REFERENCE = /^[A-Za-z0-9-]{6,40}$/;

export async function currentPrice(db) {
  const row = await db.one("SELECT value FROM settings WHERE name = 'price_php'");
  const n = row ? Number(row.value) : NaN;
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function price(request, env, { db }) {
  if (!db.ready) return json({ price: null });
  return json({ price: await currentPrice(db) });
}

export async function pay(request, env, { db, match }) {
  const user = await requireUser(db, request);
  if (!env.PHOTOS) throw new HttpError(503, "Payments aren't set up on this site yet.");
  const id = match[1];
  if (!ID.test(id)) throw new HttpError(404, "That invitation doesn't exist.");

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BYTES + 64 * 1024) throw new HttpError(413, "That screenshot is too big.");
  let form;
  try { form = await request.formData(); } catch { throw new HttpError(400, "That didn't arrive right. Try again."); }

  const reference = String(form.get("reference") || "").replace(/\s+/g, "").toUpperCase();
  if (!REFERENCE.test(reference)) throw new HttpError(400, "Type the reference number from your Maya receipt (letters and numbers only).");
  const file = form.get("screenshot");
  if (!file || typeof file === "string") throw new HttpError(400, "Add a screenshot of your Maya receipt.");
  const type = (file.type || "").toLowerCase();
  if (!TYPES[type]) throw new HttpError(415, "The screenshot has to be a JPEG, PNG or WebP picture.");
  if (file.size > MAX_BYTES) throw new HttpError(413, "That screenshot is too big.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!bytes.length || !looksLike(type, bytes)) throw new HttpError(415, "That file isn't a picture.");

  const inv = await db.one("SELECT id, status, data, secret_lock FROM invitations WHERE id = ? AND user_id = ?", [id, user.id]);
  if (!inv) throw new HttpError(404, "That invitation doesn't exist, or it belongs to another account.");
  if (inv.status === "waiting") throw new HttpError(409, "We already have a payment for this one. We're checking it.");
  if (inv.status === "active") throw new HttpError(409, "This invitation is already paid and approved.");
  if (inv.status === "disabled") throw new HttpError(423, "This invitation was turned off. Contact the admin.");
  const page = (typeof inv.data === "string" ? JSON.parse(inv.data) : inv.data || {}).page || {};
  if (!String(page.me || "").trim() || !inv.secret_lock) {
    throw new HttpError(400, "Finish the basics first: your name and their secret word (part 1), then save.");
  }
  const amount = await currentPrice(db);
  if (!amount) throw new HttpError(503, "Payments open soon: the price isn't set yet.");

  // Screenshot first; if saving the payment fails, it's removed again
  const key = `receipts/${id}-${randomToken(12)}.${TYPES[type]}`;
  await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: type } });
  try {
    await db.transaction(async t => {
      const r = await t.query(
        "UPDATE invitations SET status = 'waiting' WHERE id = ? AND user_id = ? AND status IN ('draft', 'rejected')",
        [id, user.id]
      );
      if (r.affectedRows !== 1) throw new HttpError(409, "This invitation changed while you were paying. Reload and try again.");
      await t.query(
        "INSERT INTO payments (invitation_id, amount, reference, receipt_key, status, created_at) VALUES (?, ?, ?, ?, 'waiting', UTC_TIMESTAMP())",
        [id, amount, reference, key]
      );
    });
  } catch (e) {
    await env.PHOTOS.delete(key).catch(() => {});
    throw e;
  }
  return json({ invitation: { id, status: "waiting" }, payment: { amount, reference, status: "waiting" } }, 201);
}
