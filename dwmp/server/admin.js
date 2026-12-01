/* =========================================================
   Admin: check Maya payments, approve or reject them, set the price. Admin accounts only
   (requireAdmin on every route; the admin page hiding things is not the lock).

     GET  /api/admin/summary                    → { waiting, price }          (tab badge, dashboard)
     GET  /api/admin/payments?status=waiting    → { payments: [...] }        oldest first
                                                   (status: waiting | approved | rejected; reviewed ones newest first)
     GET  /api/admin/payments/<id>              → { payment, invitation, history, sameReference }
     GET  /api/admin/payments/<id>/receipt      → the screenshot (never cached, never public)
     POST /api/admin/payments/<id>/approve      → the invitation becomes active
     POST /api/admin/payments/<id>/reject       { note }  → the invitation becomes rejected; the creator sees the note
     GET  /api/admin/settings                   → { pricePhp }
     PUT  /api/admin/settings                   { pricePhp }
     POST /api/admin/invitations/<id>/on        { on }   turn an invitation off (closed link, no edits) or back on
     DELETE /api/admin/invitations/<id>         the invitation, its payments and screenshots, for good
     POST /api/admin/cleanup-receipts           deletes screenshots of payments reviewed more than 30 days ago
     GET  /api/admin/users?q=                   accounts with their invitation counts
     GET  /api/admin/users/<id>/invitations
     POST /api/admin/users/<id>/reset-password  → { password } (shown once; all their sessions end)
     POST /api/admin/users/<id>/disable         { disabled }
   ========================================================= */
import { json, readJson, HttpError } from "./http.js";
import { requireAdmin } from "./auth.js";
import { currentPrice } from "./payments.js";
import { hashPassword } from "./password.js";

const iso = d => (d instanceof Date ? d.toISOString() : d ? new Date(d + "Z").toISOString() : null);
const parse = v => (typeof v === "string" ? JSON.parse(v) : v);
const STATUSES = ["waiting", "approved", "rejected"];

// One payment row joined with its invitation and creator
const SELECT = `
  SELECT p.id, p.invitation_id, p.amount, p.reference, p.receipt_key, p.status, p.admin_note, p.created_at, p.reviewed_at,
         i.title, i.status AS inv_status, i.created_at AS inv_created_at, i.updated_at AS inv_updated_at, i.approved_at,
         u.username, u.display_name, u.contact,
         (SELECT COUNT(*) FROM payments q WHERE q.reference = p.reference AND q.id <> p.id) AS same_ref
    FROM payments p
    JOIN invitations i ON i.id = p.invitation_id
    JOIN users u ON u.id = i.user_id`;

const row2payment = r => ({
  id: r.id, invitationId: r.invitation_id, amount: r.amount, reference: r.reference, status: r.status,
  adminNote: r.admin_note || "", createdAt: iso(r.created_at), reviewedAt: iso(r.reviewed_at),
  hasReceipt: !!r.receipt_key, sameReference: Number(r.same_ref || 0),
  title: r.title, invitationStatus: r.inv_status,
  creator: { username: r.username, displayName: r.display_name, contact: r.contact || "" }
});

async function onePayment(db, id) {
  if (!/^\d{1,10}$/.test(id)) throw new HttpError(404, "That payment doesn't exist.");
  const r = await db.one(`${SELECT} WHERE p.id = ?`, [Number(id)]);
  if (!r) throw new HttpError(404, "That payment doesn't exist.");
  return r;
}

// A short summary of what the invitation contains, so the admin knows what they approve
function contents(page) {
  const g = page.gallery || {};
  const photos = ["wall", "instant", "outfits", "scratch", "pile"].reduce((n, k) => n + (Array.isArray(g[k]) ? g[k].filter(Boolean).length : 0), 0);
  return {
    from: page.me || "", nickname: page.nick || "", question: page.question || "",
    quiz: (page.quiz || []).length, dateIdeas: (page.activities || []).length, days: (page.dates || []).length,
    reasons: (page.reasons || []).length, photos
  };
}

// What the admin did, for the dashboard's "Recent activity" (never fails the action itself)
async function log(db, admin, action, target = "", detail = "") {
  await db.query("INSERT INTO admin_log (admin_id, action, target, detail, at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())",
    [admin ? admin.id : null, action, String(target).slice(0, 80), String(detail).slice(0, 300)]).catch(() => {});
}

const RECEIPT_DAYS = 30;
const DRAFT_DAYS = 180;   // drafts nobody touched for this long (and never paid for) can be deleted from the dashboard
const OLD_DRAFT = `status = 'draft' AND updated_at < UTC_TIMESTAMP() - INTERVAL ${DRAFT_DAYS} DAY
  AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.invitation_id = invitations.id)`;   // screenshots of reviewed payments are deleted after this many days (cleanup button)

export async function summary(request, env, { db }) {
  await requireAdmin(db, request);
  const c = await db.one(`
    SELECT (SELECT COUNT(*) FROM payments WHERE status = 'waiting') AS waiting,
           (SELECT COUNT(*) FROM invitations WHERE status = 'active') AS active,
           (SELECT COUNT(*) FROM invitations WHERE status = 'rejected') AS rejected,
           (SELECT COUNT(*) FROM invitations WHERE status = 'draft') AS drafts,
           (SELECT COUNT(*) FROM invitations WHERE status = 'disabled') AS disabled,
           (SELECT COUNT(*) FROM users WHERE role = 'creator') AS users,
           (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'approved') AS paid,
           (SELECT COUNT(*) FROM invitations WHERE answered_yes_at IS NOT NULL) AS said_yes,
           (SELECT COUNT(*) FROM invitations WHERE ${OLD_DRAFT}) AS old_drafts,
           (SELECT COUNT(*) FROM payments WHERE status <> 'waiting' AND receipt_key IS NOT NULL
               AND reviewed_at < UTC_TIMESTAMP() - INTERVAL ${RECEIPT_DAYS} DAY) AS old_receipts`);
  // "Needs you now": the payments that have waited longest
  const oldest = await db.query(`${SELECT} WHERE p.status = 'waiting' ORDER BY p.created_at ASC, p.id ASC LIMIT 5`);
  const n = k => Number(c[k]);
  const activity = await db.query(
    "SELECT l.action, l.target, l.detail, l.at, u.username FROM admin_log l LEFT JOIN users u ON u.id = l.admin_id ORDER BY l.id DESC LIMIT 15");
  return json({
    waiting: n("waiting"), active: n("active"), rejected: n("rejected"), drafts: n("drafts"), disabled: n("disabled"),
    users: n("users"), totalPaid: n("paid"), oldReceipts: n("old_receipts"), receiptDays: RECEIPT_DAYS,
    saidYes: n("said_yes"), oldDrafts: n("old_drafts"), draftDays: DRAFT_DAYS,
    activity: activity.map(a => ({ action: a.action, target: a.target, detail: a.detail, at: iso(a.at), by: a.username || "" })),
    needsYou: oldest.map(row2payment), price: await currentPrice(db)
  });
}

export async function listPayments(request, env, { db }) {
  await requireAdmin(db, request);
  const params = new URL(request.url).searchParams;
  const status = params.get("status") || "waiting";
  if (!STATUSES.includes(status)) throw new HttpError(400, "Unknown status.");
  // Search: username, name, contact, Maya reference or the invitation's title
  const q = (params.get("q") || "").trim().slice(0, 60);
  const like = `%${q.replace(/[\\%_]/g, c => "\\" + c)}%`;
  const where = q
    ? "p.status = ? AND (u.username LIKE ? OR u.display_name LIKE ? OR u.contact LIKE ? OR p.reference LIKE ? OR i.title LIKE ?)"
    : "p.status = ?";
  const args = q ? [status, like, like, like, like.replace(/\s+/g, ""), like] : [status];
  const order = status === "waiting" ? "p.created_at ASC, p.id ASC" : "p.reviewed_at DESC, p.id DESC";
  const rows = await db.query(`${SELECT} WHERE ${where} ORDER BY ${order} LIMIT 200`, args);
  return json({ payments: rows.map(row2payment) });
}

// ---------- one invitation: turn off / on, delete ----------
async function oneInvitation(db, id) {
  if (!/^[A-Za-z0-9_-]{12}$/.test(id)) throw new HttpError(404, "That invitation doesn't exist.");
  const row = await db.one("SELECT id, status, title FROM invitations WHERE id = ?", [id]);
  if (!row) throw new HttpError(404, "That invitation doesn't exist.");
  return row;
}

// Turned off: the link shows "closed" and the creator can't edit it. Turned back on: active again if
// it was ever paid and approved, otherwise a draft.
export async function setInvitationOn(request, env, { db, match }) {
  const admin = await requireAdmin(db, request);
  const inv = await oneInvitation(db, match[1]);
  const { on } = await readJson(request, 1024);
  if (!on) {
    if (inv.status === "waiting") throw new HttpError(409, "Approve or reject its payment first.");
    await db.query("UPDATE invitations SET status = 'disabled' WHERE id = ?", [inv.id]);
    await log(db, admin, "turned off", inv.title || inv.id);
    return json({ status: "disabled" });
  }
  if (inv.status !== "disabled") return json({ status: inv.status });
  const paid = await db.one("SELECT id FROM payments WHERE invitation_id = ? AND status = 'approved' LIMIT 1", [inv.id]);
  const to = paid ? "active" : "draft";
  await db.query("UPDATE invitations SET status = ? WHERE id = ?", [to, inv.id]);
  await log(db, admin, "turned back on", inv.title || inv.id, to);
  return json({ status: to });
}

// Deletes the invitation, its payments and their screenshots, for good
export async function deleteInvitation(request, env, { db, match }) {
  const admin = await requireAdmin(db, request);
  const inv = await oneInvitation(db, match[1]);
  const keys = (await db.query("SELECT receipt_key FROM payments WHERE invitation_id = ? AND receipt_key IS NOT NULL", [inv.id])).map(r => r.receipt_key);
  await db.query("DELETE FROM invitations WHERE id = ?", [inv.id]);   // payments go with it (ON DELETE CASCADE)
  if (keys.length && env.PHOTOS) await env.PHOTOS.delete(keys).catch(() => {});
  await log(db, admin, "deleted invitation", inv.title || inv.id);
  return json({ ok: true });
}

// ---------- screenshots: delete them some days after the payment was reviewed ----------
export async function cleanupReceipts(request, env, { db }) {
  const admin = await requireAdmin(db, request);
  const rows = await db.query(
    `SELECT id, receipt_key FROM payments WHERE status <> 'waiting' AND receipt_key IS NOT NULL
        AND reviewed_at < UTC_TIMESTAMP() - INTERVAL ${RECEIPT_DAYS} DAY LIMIT 500`);
  if (!rows.length) return json({ deleted: 0 });
  if (env.PHOTOS) await env.PHOTOS.delete(rows.map(r => r.receipt_key)).catch(() => {});
  await db.query(`UPDATE payments SET receipt_key = NULL WHERE id IN (${rows.map(() => "?").join(",")})`, rows.map(r => r.id));
  await log(db, admin, "cleaned up screenshots", "", `${rows.length} deleted`);
  return json({ deleted: rows.length });
}

// ---------- old drafts: never paid, untouched for DRAFT_DAYS ----------
export async function cleanupDrafts(request, env, { db }) {
  const admin = await requireAdmin(db, request);
  const r = await db.query(`DELETE FROM invitations WHERE ${OLD_DRAFT}`);
  await log(db, admin, "deleted old drafts", "", `${r.affectedRows} deleted`);
  return json({ deleted: r.affectedRows });
}

// ---------- all payments as a spreadsheet (CSV) ----------
//   GET /api/admin/export.csv
// A cell that starts with = + - @ is prefixed with ' so spreadsheet apps don't run it as a formula.
export async function exportCsv(request, env, { db }) {
  await requireAdmin(db, request);
  const rows = await db.query(`${SELECT} ORDER BY p.created_at ASC, p.id ASC`);
  const cell = v => {
    let t = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const head = ["sent (UTC)", "status", "amount (PHP)", "maya reference", "invitation", "invitation status", "username", "name", "contact", "reviewed (UTC)", "admin note", "reference used elsewhere"];
  const lines = [head, ...rows.map(r => [iso(r.created_at), r.status, r.amount, r.reference, r.title, r.inv_status, r.username, r.display_name, r.contact,
    iso(r.reviewed_at), r.admin_note, Number(r.same_ref) ? "yes" : ""])].map(l => l.map(cell).join(","));
  const day = new Date().toISOString().slice(0, 10);
  // "﻿" first so Excel reads the file as UTF-8 (₱, emoji)
  return new Response("﻿" + lines.join("\r\n") + "\r\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="date-with-me-please-payments-${day}.csv"`,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex, nofollow"
    }
  });
}

// ---------- users ----------
export async function listUsers(request, env, { db }) {
  await requireAdmin(db, request);
  const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 60);
  const like = `%${q.replace(/[\\%_]/g, c => "\\" + c)}%`;
  const rows = await db.query(
    `SELECT u.id, u.username, u.display_name, u.contact, u.role, u.disabled, u.created_at,
            (SELECT COUNT(*) FROM invitations i WHERE i.user_id = u.id) AS invitations,
            (SELECT COUNT(*) FROM invitations i WHERE i.user_id = u.id AND i.status = 'active') AS active
       FROM users u
      ${q ? "WHERE u.username LIKE ? OR u.display_name LIKE ? OR u.contact LIKE ?" : ""}
      ORDER BY u.created_at DESC, u.id DESC LIMIT 300`,
    q ? [like, like, like] : []);
  return json({
    users: rows.map(u => ({
      id: u.id, username: u.username, displayName: u.display_name, contact: u.contact || "", role: u.role,
      disabled: !!u.disabled, createdAt: iso(u.created_at), invitations: Number(u.invitations), active: Number(u.active)
    }))
  });
}

async function oneUser(db, id) {
  if (!/^\d{1,10}$/.test(id)) throw new HttpError(404, "That account doesn't exist.");
  const u = await db.one("SELECT id, username, role FROM users WHERE id = ?", [Number(id)]);
  if (!u) throw new HttpError(404, "That account doesn't exist.");
  return u;
}

export async function userInvitations(request, env, { db, match }) {
  await requireAdmin(db, request);
  const u = await oneUser(db, match[1]);
  const rows = await db.query(
    `SELECT i.id, i.title, i.status, i.updated_at,
            (SELECT p.id FROM payments p WHERE p.invitation_id = i.id ORDER BY p.id DESC LIMIT 1) AS last_payment
       FROM invitations i WHERE i.user_id = ? ORDER BY i.updated_at DESC`, [u.id]);
  return json({ invitations: rows.map(r => ({ id: r.id, title: r.title, status: r.status, updatedAt: iso(r.updated_at), lastPaymentId: r.last_payment })) });
}

// A temporary password the admin sends them; every session of that account ends
const WORDS = ["apple", "berry", "cocoa", "daisy", "honey", "lemon", "mango", "maple", "peach", "petal", "sunny", "tulip", "candy", "cloud", "pearl", "sugar"];
export async function resetPassword(request, env, { db, match }) {
  const admin = await requireAdmin(db, request);
  const u = await oneUser(db, match[1]);
  if (u.role === "admin" && u.id !== admin.id) throw new HttpError(403, "Use `npm run make-admin` for admin accounts.");
  const r = crypto.getRandomValues(new Uint32Array(3));
  const temp = `${WORDS[r[0] % WORDS.length]}-${WORDS[r[1] % WORDS.length]}-${1000 + (r[2] % 9000)}`;
  await db.query("UPDATE users SET pass_hash = ? WHERE id = ?", [await hashPassword(temp), u.id]);
  await db.query("DELETE FROM sessions WHERE user_id = ?", [u.id]);
  await log(db, admin, "reset password", "@" + u.username);
  return json({ username: u.username, password: temp });
}

export async function setUserDisabled(request, env, { db, match }) {
  const admin = await requireAdmin(db, request);
  const u = await oneUser(db, match[1]);
  if (u.id === admin.id || u.role === "admin") throw new HttpError(403, "Admin accounts can't be turned off here.");
  const { disabled } = await readJson(request, 1024);
  await db.query("UPDATE users SET disabled = ? WHERE id = ?", [disabled ? 1 : 0, u.id]);
  if (disabled) await db.query("DELETE FROM sessions WHERE user_id = ?", [u.id]);
  await log(db, admin, disabled ? "turned account off" : "turned account on", "@" + u.username);
  return json({ disabled: !!disabled });
}

export async function getPayment(request, env, { db, match }) {
  await requireAdmin(db, request);
  const r = await onePayment(db, match[1]);
  const inv = await db.one("SELECT data, secret_lock FROM invitations WHERE id = ?", [r.invitation_id]);
  const page = (parse(inv.data) || {}).page || {};
  const history = await db.query(
    "SELECT id, amount, reference, status, admin_note, created_at, reviewed_at FROM payments WHERE invitation_id = ? AND id <> ? ORDER BY id DESC",
    [r.invitation_id, r.id]
  );
  const same = await db.query(
    `SELECT p.id, p.status, p.created_at, i.title, u.username
       FROM payments p JOIN invitations i ON i.id = p.invitation_id JOIN users u ON u.id = i.user_id
      WHERE p.reference = ? AND p.id <> ? ORDER BY p.id DESC LIMIT 20`,
    [r.reference, r.id]
  );
  return json({
    payment: row2payment(r),
    price: await currentPrice(db),
    invitation: {
      id: r.invitation_id, title: r.title, status: r.inv_status, createdAt: iso(r.inv_created_at),
      updatedAt: iso(r.inv_updated_at), approvedAt: iso(r.approved_at),
      contents: contents(page),
      page, lock: parse(inv.secret_lock)   // for the admin's preview link
    },
    history: history.map(h => ({ id: h.id, amount: h.amount, reference: h.reference, status: h.status, adminNote: h.admin_note || "", createdAt: iso(h.created_at), reviewedAt: iso(h.reviewed_at) })),
    sameReference: same.map(s => ({ id: s.id, status: s.status, createdAt: iso(s.created_at), title: s.title, username: s.username }))
  });
}

export async function receipt(request, env, { db, match }) {
  await requireAdmin(db, request);
  const r = await onePayment(db, match[1]);
  if (!r.receipt_key || !env.PHOTOS) return new Response("Not found", { status: 404 });
  const obj = await env.PHOTOS.get(r.receipt_key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "content-type": (obj.httpMetadata && obj.httpMetadata.contentType) || "image/jpeg",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex, nofollow",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'"
    }
  });
}

// Both changes happen together or not at all, and only if the payment is still waiting
async function review(db, admin, id, to, note) {
  const r = await onePayment(db, id);
  if (r.status !== "waiting") throw new HttpError(409, `This payment was already ${r.status}.`);
  await db.transaction(async t => {
    const p = await t.query(
      "UPDATE payments SET status = ?, admin_note = ?, reviewed_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'waiting'",
      [to, note || null, r.id]
    );
    if (p.affectedRows !== 1) throw new HttpError(409, "Someone reviewed this payment just now. Reload the list.");
    const i = to === "approved"
      ? await t.query("UPDATE invitations SET status = 'active', approved_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'waiting'", [r.invitation_id])
      : await t.query("UPDATE invitations SET status = 'rejected' WHERE id = ? AND status = 'waiting'", [r.invitation_id]);
    if (i.affectedRows !== 1) throw new HttpError(409, "The invitation isn't waiting for approval any more. Reload the list.");
  });
  await log(db, admin, to === "approved" ? "approved" : "rejected", r.title || r.invitation_id, `₱${r.amount} · ref ${r.reference}${note ? ` · "${note}"` : ""}`);
  return json({ ok: true, status: to });
}

export async function approve(request, env, { db, match }) {
  const admin = await requireAdmin(db, request);
  return review(db, admin, match[1], "approved");
}

export async function reject(request, env, { db, match }) {
  const admin = await requireAdmin(db, request);
  const body = await readJson(request, 4096);
  const note = String(body.note ?? "").replace(/[<>\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 300);
  if (!note) throw new HttpError(400, "Write a short note so they know what to fix.");
  return review(db, admin, match[1], "rejected", note);
}

export async function getSettings(request, env, { db }) {
  await requireAdmin(db, request);
  return json({ pricePhp: await currentPrice(db) });
}

export async function putSettings(request, env, { db }) {
  const admin = await requireAdmin(db, request);
  const body = await readJson(request, 1024);
  const price = Number(body.pricePhp);
  if (!Number.isInteger(price) || price < 1 || price > 100000) throw new HttpError(400, "The price has to be a whole number of pesos, from 1 to 100,000.");
  await db.query("INSERT INTO settings (name, value) VALUES ('price_php', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [String(price)]);
  await log(db, admin, "set price", "", `₱${price}`);
  return json({ pricePhp: price });
}
