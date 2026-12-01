/* =========================================================
   Invitations: a creator's saved work. Only the owner can read or change one.

     GET  /api/invitations/mine     → { invitations: [{ id, title, status, createdAt, updatedAt }] }
     POST /api/invitations          { title, data, lock }              → { invitation }   (a new draft)
     GET  /api/invitations/<id>     → { invitation: { …, data, lock } }
     PUT  /api/invitations/<id>     { title, data, lock, updatedAt, force? } → { invitation }

   data = { form, page }:
     form  the creator form exactly as they left it (to keep editing; never the secret word itself)
     page  what the booking page shows (the same shape as the #c= link data, minus the lock)
   lock = the secret word as NameLock hashes.

   Editing is allowed in every status except "disabled". The admin approves the payment, not
   the texts, so saving never changes the status.
   PUT sends the updatedAt it last saw: if the invitation changed since (another tab or phone),
   the answer is 409 with the newer updatedAt, unless force is true.
   ========================================================= */
import { json, readJson, HttpError } from "./http.js";
import { requireUser, currentUser } from "./auth.js";
import { randomToken } from "./password.js";

const MAX_PER_USER = 30;            // drafts + paid ones; plenty for real use, stops someone filling the database
const MAX_DATA = 300 * 1024;        // the JSON of { form, page }; a full invitation is ~10–30 KB
export const ID = /^[A-Za-z0-9_-]{12}$/;

const cleanTitle = v => String(v ?? "").replace(/[<>\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
const iso = d => (d instanceof Date ? d.toISOString() : d ? new Date(d + "Z").toISOString() : null);
const parse = v => (typeof v === "string" ? JSON.parse(v) : v);   // mysql2 gives JSON columns back as objects

const summary = r => ({
  id: r.id, title: r.title, status: r.status,
  createdAt: iso(r.created_at), updatedAt: iso(r.updated_at), approvedAt: iso(r.approved_at),
  saidYesAt: iso(r.answered_yes_at)
});

// Checks the body and returns { title, dataJson, lockJson }
function readInvitation(body) {
  const data = body.data;
  if (!data || typeof data !== "object" || Array.isArray(data) ||
      !data.form || typeof data.form !== "object" || !data.page || typeof data.page !== "object") {
    throw new HttpError(400, "That invitation didn't arrive right. Try saving again.");
  }
  const dataJson = JSON.stringify({ form: data.form, page: data.page });
  if (dataJson.length > MAX_DATA) throw new HttpError(413, "This invitation is too big to save. Try shorter texts.");
  let lockJson = null;
  if (body.lock != null) {
    if (typeof body.lock !== "object") throw new HttpError(400, "The secret word didn't arrive right. Type it again.");
    lockJson = JSON.stringify(body.lock);
    if (lockJson.length > 4096) throw new HttpError(400, "The secret word didn't arrive right. Type it again.");
  }
  return { title: cleanTitle(body.title), dataJson, lockJson };
}

async function ownInvitation(db, user, id) {
  if (!ID.test(id)) throw new HttpError(404, "That invitation doesn't exist.");
  const row = await db.one("SELECT * FROM invitations WHERE id = ? AND user_id = ?", [id, user.id]);
  if (!row) throw new HttpError(404, "That invitation doesn't exist, or it belongs to another account.");
  return row;
}

const full = row => ({ ...summary(row), data: parse(row.data), lock: parse(row.secret_lock) });

// For "My invitations": every invitation of this user, newest edit first, each with its latest payment try
export async function listMine(request, env, { db }) {
  const user = await requireUser(db, request);
  const rows = await db.query(
    `SELECT i.id, i.title, i.status, i.created_at, i.updated_at, i.approved_at, i.answered_yes_at,
            p.amount, p.reference, p.status AS pay_status, p.admin_note, p.created_at AS paid_at, p.reviewed_at
       FROM invitations i
       LEFT JOIN payments p ON p.id = (SELECT MAX(id) FROM payments WHERE invitation_id = i.id)
      WHERE i.user_id = ?
      ORDER BY i.updated_at DESC`,
    [user.id]
  );
  return json({
    invitations: rows.map(r => ({
      ...summary(r),
      lastPayment: r.pay_status ? {
        amount: r.amount, reference: r.reference, status: r.pay_status, adminNote: r.admin_note || "",
        createdAt: iso(r.paid_at), reviewedAt: iso(r.reviewed_at)
      } : null
    }))
  });
}

// ---------- earlier versions ("Undo my changes") ----------
// Before a save overwrites the invitation, a copy of what was there is kept, but at most one every
// VERSION_GAP minutes (autosave runs every few seconds) and only the newest VERSIONS_KEPT.
const VERSION_GAP = 10, VERSIONS_KEPT = 15;
async function keepVersion(db, row, always = false) {
  const recent = always ? null : await db.one(
    "SELECT id FROM invitation_versions WHERE invitation_id = ? AND created_at > UTC_TIMESTAMP() - INTERVAL ? MINUTE LIMIT 1",
    [row.id, VERSION_GAP]);
  if (recent) return;
  await db.query(
    "INSERT INTO invitation_versions (invitation_id, title, data, secret_lock, saved_at, created_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())",
    [row.id, row.title, typeof row.data === "string" ? row.data : JSON.stringify(row.data),
      row.secret_lock == null ? null : typeof row.secret_lock === "string" ? row.secret_lock : JSON.stringify(row.secret_lock), row.updated_at]);
  await db.query(
    `DELETE FROM invitation_versions WHERE invitation_id = ? AND id NOT IN (
       SELECT id FROM (SELECT id FROM invitation_versions WHERE invitation_id = ? ORDER BY id DESC LIMIT ${VERSIONS_KEPT}) AS keep)`,
    [row.id, row.id]);
}

//   GET /api/invitations/<id>/versions        → { versions: [{ id, title, savedAt }] }   newest first
//   GET /api/invitations/<id>/versions/<vid>  → { version: { id, title, savedAt, data, lock } }
export async function listVersions(request, env, { db, match }) {
  const user = await requireUser(db, request);
  const row = await ownInvitation(db, user, match[1]);
  const rows = await db.query("SELECT id, title, saved_at FROM invitation_versions WHERE invitation_id = ? ORDER BY id DESC", [row.id]);
  return json({ versions: rows.map(v => ({ id: v.id, title: v.title, savedAt: iso(v.saved_at) })) });
}

export async function getVersion(request, env, { db, match }) {
  const user = await requireUser(db, request);
  const row = await ownInvitation(db, user, match[1]);
  const v = await db.one("SELECT id, title, data, secret_lock, saved_at FROM invitation_versions WHERE id = ? AND invitation_id = ?", [Number(match[2]), row.id]);
  if (!v) throw new HttpError(404, "That version isn't there any more.");
  return json({ version: { id: v.id, title: v.title, savedAt: iso(v.saved_at), data: parse(v.data), lock: parse(v.secret_lock) } });
}

// ---------- "Said yes 💗" ----------
//   POST /api/invite/<id>/yes   from the booking page when the invitee taps Yes
// Only for approved invitations, only the first time, and not when the owner or the admin is testing.
export async function saidYes(request, env, { db, match }) {
  const id = match[1];
  if (!ID.test(id)) return json({ ok: false }, 404);
  const viewer = await currentUser(db, request);
  if (viewer) {
    const own = await db.one("SELECT id FROM invitations WHERE id = ? AND user_id = ?", [id, viewer.id]);
    if (own || viewer.role === "admin") return json({ ok: true, counted: false });
  }
  const r = await db.query(
    "UPDATE invitations SET answered_yes_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'active' AND answered_yes_at IS NULL", [id]);
  return json({ ok: true, counted: r.affectedRows === 1 });
}

// The booking page opened with #i=<id>: what the invitee sees.
//   approved (active)        → { status: "active", page, lock }  for anyone with the link
//   not approved yet         → the owner and the admin get { status: "preview", … } (shown with the PREVIEW mark);
//                              everyone else gets 403 { state: "inactive" }
//   turned off / unknown id  → 410 / 404
// Only the page content goes out: never the title, the creator's account or anything about payments.
export async function publicInvite(request, env, { db, match }) {
  const id = match[1];
  const headers = { "cache-control": "no-store" };
  if (!ID.test(id) || !db.ready) return json({ error: "This invitation doesn't exist.", state: "unknown" }, 404, headers);
  const row = await db.one("SELECT user_id, status, data, secret_lock FROM invitations WHERE id = ?", [id]);
  if (!row) return json({ error: "This invitation doesn't exist.", state: "unknown" }, 404, headers);
  const out = status => json({ status, page: (parse(row.data) || {}).page || {}, lock: parse(row.secret_lock) }, 200, headers);
  if (row.status === "active") return out("active");
  const viewer = await currentUser(db, request);
  if (viewer && (viewer.id === row.user_id || viewer.role === "admin") && row.status !== "disabled") return out("preview");
  if (row.status === "disabled") return json({ error: "This invitation was turned off.", state: "disabled" }, 410, headers);
  return json({ error: "This invitation isn't active yet.", state: "inactive" }, 403, headers);
}

// Only a draft that was never paid for can be deleted (anything with a payment stays, as the admin's record)
export async function remove(request, env, { db, match }) {
  const user = await requireUser(db, request);
  const row = await ownInvitation(db, user, match[1]);
  if (row.status !== "draft") throw new HttpError(409, "Only drafts can be deleted. Contact the admin about this one.");
  const paid = await db.one("SELECT id FROM payments WHERE invitation_id = ? LIMIT 1", [row.id]);
  if (paid) throw new HttpError(409, "This one has a payment on record, so it can't be deleted.");
  await db.query("DELETE FROM invitations WHERE id = ? AND user_id = ? AND status = 'draft'", [row.id, user.id]);
  return json({ ok: true });
}

export async function create(request, env, { db }) {
  const user = await requireUser(db, request);
  const { title, dataJson, lockJson } = readInvitation(await readJson(request, MAX_DATA + 8192));
  const count = await db.one("SELECT COUNT(*) AS n FROM invitations WHERE user_id = ?", [user.id]);
  if (Number(count.n) >= MAX_PER_USER) throw new HttpError(429, `You have ${MAX_PER_USER} invitations already. Delete an old draft first.`);

  for (let tries = 0; tries < 3; tries++) {
    const id = randomToken(9);   // 12 characters
    try {
      await db.query(
        `INSERT INTO invitations (id, user_id, title, data, secret_lock, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'draft', UTC_TIMESTAMP(), UTC_TIMESTAMP(3))`,
        [id, user.id, title, dataJson, lockJson]
      );
      return json({ invitation: summary(await db.one("SELECT * FROM invitations WHERE id = ?", [id])) }, 201);
    } catch (e) {
      if (!(e && e.code === "ER_DUP_ENTRY")) throw e;   // the same random id twice: just pick another
    }
  }
  throw new Error("Could not pick a free invitation id");
}

// The newest payment try, for the creator: its status, amount, and the admin's note when rejected
export async function lastPayment(db, invitationId) {
  const p = await db.one(
    "SELECT amount, reference, status, admin_note, created_at, reviewed_at FROM payments WHERE invitation_id = ? ORDER BY id DESC LIMIT 1",
    [invitationId]
  );
  return p && { amount: p.amount, reference: p.reference, status: p.status, adminNote: p.admin_note || "", createdAt: iso(p.created_at), reviewedAt: iso(p.reviewed_at) };
}

export async function getOne(request, env, { db, match }) {
  const user = await requireUser(db, request);
  const row = await ownInvitation(db, user, match[1]);
  return json({ invitation: { ...full(row), lastPayment: await lastPayment(db, row.id) } });
}

export async function update(request, env, { db, match }) {
  const user = await requireUser(db, request);
  const body = await readJson(request, MAX_DATA + 8192);
  const row = await ownInvitation(db, user, match[1]);
  if (row.status === "disabled") throw new HttpError(423, "This invitation was turned off, so it can't be changed. Contact the admin.");
  const { title, dataJson, lockJson } = readInvitation(body);

  const seen = body.updatedAt ? new Date(body.updatedAt) : null;
  if (!body.force && (!seen || isNaN(seen) || iso(row.updated_at) !== seen.toISOString())) {
    return json({ error: "This invitation was changed somewhere else.", conflict: true, updatedAt: iso(row.updated_at) }, 409);
  }
  await keepVersion(db, row, !!body.keepVersion);   // keepVersion: restoring an old version keeps the current one first
  await db.query(
    "UPDATE invitations SET title = ?, data = ?, secret_lock = ?, updated_at = UTC_TIMESTAMP(3) WHERE id = ? AND user_id = ?",
    [title, dataJson, lockJson, row.id, user.id]
  );
  return json({ invitation: summary(await db.one("SELECT * FROM invitations WHERE id = ?", [row.id])) });
}
