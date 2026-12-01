/* =========================================================
   Accounts: sign up, log in, log out, who am I. Creators and the admin share this code;
   the admin is a user with role = 'admin' (made only by tools/make-admin.mjs).

     POST /api/account/signup  { username, password, displayName, contact? }  → { user }
     POST /api/account/login   { username, password, area? }                  → { user }
                               area "admin": only admin accounts may log in (the admin page)
     POST /api/account/logout                                                → { ok }
     GET  /api/account/me                                                    → { user } (null when logged out)

   The session lives in an HttpOnly cookie; the database keeps only its SHA-256.
   Later routes use requireUser / requireAdmin to know who is asking.
   ========================================================= */
import { json, readJson, clientIp, HttpError } from "./http.js";
import { hashPassword, checkPassword, randomToken, sha256hex } from "./password.js";

const COOKIE = "dwmp_session";
const LIFE = { creator: 30 * 24 * 3600, admin: 12 * 3600 };   // seconds
const MAX_FAILS = 5, LOCK_MINUTES = 15;                          // wrong logins per IP
const MAX_SIGNUPS = 5;                                          // new accounts per IP per hour

const USERNAME = /^[A-Za-z0-9_]{3,20}$/;
// Plain one-line text: no < or >, no control characters, trimmed, at most `max` characters
const cleanText = (v, max) => String(v ?? "").replace(/[<>\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, max);

export const publicUser = u => u && ({ username: u.username, displayName: u.display_name, contact: u.contact || "", role: u.role });

// ---------- cookies ----------
function readCookie(request) {
  const all = request.headers.get("cookie") || "";
  const m = all.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]+)`));
  return m ? m[1] : null;
}
const setCookie = (token, maxAge) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const clearCookie = () => setCookie("", 0);

async function startSession(db, user) {
  const token = randomToken();
  const life = LIFE[user.role] || LIFE.creator;
  await db.query("DELETE FROM sessions WHERE user_id = ? AND expires_at < UTC_TIMESTAMP()", [user.id]);   // tidy old ones
  await db.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ? SECOND, UTC_TIMESTAMP())",
    [await sha256hex(token), user.id, life]
  );
  return setCookie(token, life);
}

// ---------- who is asking ----------
export async function currentUser(db, request) {
  const token = readCookie(request);
  if (!token || !db.ready) return null;
  return db.one(
    `SELECT u.id, u.username, u.display_name, u.contact, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.disabled = 0`,
    [await sha256hex(token)]
  );
}

export async function requireUser(db, request) {
  const user = await currentUser(db, request);
  if (!user) throw new HttpError(401, "Please log in first.");
  return user;
}

export async function requireAdmin(db, request) {
  const user = await requireUser(db, request);
  if (user.role !== "admin") throw new HttpError(403, "This is for the admin only.");
  return user;
}

// ---------- the lockout ----------
async function recentTries(db, ip, kind, minutes) {
  const row = await db.one(
    "SELECT COUNT(*) AS n FROM login_tries WHERE ip = ? AND kind = ? AND tried_at > UTC_TIMESTAMP() - INTERVAL ? MINUTE",
    [ip, kind, minutes]
  );
  return Number(row.n);
}
async function recordTry(db, ip, kind) {
  await db.query("INSERT INTO login_tries (ip, kind, tried_at) VALUES (?, ?, UTC_TIMESTAMP())", [ip, kind]);
  await db.query("DELETE FROM login_tries WHERE tried_at < UTC_TIMESTAMP() - INTERVAL 1 DAY");
}

function needDb(db) {
  if (!db.ready) throw new HttpError(503, "Accounts aren't set up on this site yet.");
}

// ---------- routes ----------
export async function signup(request, env, { db }) {
  needDb(db);
  const body = await readJson(request, 4096);
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");
  const displayName = cleanText(body.displayName, 60);
  const contact = cleanText(body.contact, 100);

  if (!USERNAME.test(username)) throw new HttpError(400, "Usernames are 3–20 letters, numbers or _ (no spaces).");
  if (password.length < 8) throw new HttpError(400, "Your password needs at least 8 characters.");
  if (password.length > 200) throw new HttpError(400, "That password is too long.");
  if (!displayName) throw new HttpError(400, "Tell us what to call you.");

  const ip = clientIp(request);
  if (await recentTries(db, ip, "signup", 60) >= MAX_SIGNUPS) throw new HttpError(429, "Too many new accounts from here. Try again in an hour.");
  if (await db.one("SELECT id FROM users WHERE username = ?", [username])) throw new HttpError(409, "That username is taken. Try another one.");

  let result;
  try {
    result = await db.query(
      "INSERT INTO users (username, pass_hash, display_name, contact, role, created_at) VALUES (?, ?, ?, ?, 'creator', UTC_TIMESTAMP())",
      [username, await hashPassword(password), displayName, contact || null]
    );
  } catch (e) {
    if (e && e.code === "ER_DUP_ENTRY") throw new HttpError(409, "That username is taken. Try another one.");
    throw e;
  }
  await recordTry(db, ip, "signup");
  const user = { id: result.insertId, username, display_name: displayName, contact, role: "creator" };
  return json({ user: publicUser(user) }, 201, { "set-cookie": await startSession(db, user) });
}

export async function login(request, env, { db }) {
  needDb(db);
  const body = await readJson(request, 4096);
  const username = String(body.username ?? "").trim().slice(0, 40);
  const password = String(body.password ?? "").slice(0, 200);
  const ip = clientIp(request);

  if (await recentTries(db, ip, "login", LOCK_MINUTES) >= MAX_FAILS) {
    throw new HttpError(429, `Too many wrong tries. Wait ${LOCK_MINUTES} minutes, then try again.`);
  }
  const user = username ? await db.one("SELECT * FROM users WHERE username = ?", [username]) : null;
  const ok = await checkPassword(password, user ? user.pass_hash : null);
  if (!ok) {
    await recordTry(db, ip, "login");
    const left = MAX_FAILS - await recentTries(db, ip, "login", LOCK_MINUTES);
    return json({ error: "That's not it. Try again.", left: Math.max(0, left) }, 401);
  }
  if (user.disabled) throw new HttpError(403, "This account is turned off. Contact the admin.");
  if (body.area === "admin" && user.role !== "admin") throw new HttpError(403, "This page is for the admin only.");

  await db.query("DELETE FROM login_tries WHERE ip = ? AND kind = 'login'", [ip]);   // a right login clears the count
  return json({ user: publicUser(user) }, 200, { "set-cookie": await startSession(db, user) });
}

export async function logout(request, env, { db }) {
  const token = readCookie(request);
  if (token && db.ready) await db.query("DELETE FROM sessions WHERE token_hash = ?", [await sha256hex(token)]);
  return json({ ok: true }, 200, { "set-cookie": clearCookie() });
}

// ---------- account settings ----------
//   PUT  /api/account/me        { displayName, contact }
//   POST /api/account/password  { current, password }   other devices are logged out, this one stays
//   POST /api/account/logout-all                          every device, this one too
export async function updateMe(request, env, { db }) {
  const user = await requireUser(db, request);
  const body = await readJson(request, 4096);
  const displayName = cleanText(body.displayName, 60);
  const contact = cleanText(body.contact, 100);
  if (!displayName) throw new HttpError(400, "Tell us what to call you.");
  await db.query("UPDATE users SET display_name = ?, contact = ? WHERE id = ?", [displayName, contact || null, user.id]);
  return json({ user: publicUser({ ...user, display_name: displayName, contact }) });
}

export async function changePassword(request, env, { db }) {
  const user = await requireUser(db, request);
  const body = await readJson(request, 4096);
  const next = String(body.password ?? "");
  const row = await db.one("SELECT pass_hash FROM users WHERE id = ?", [user.id]);
  if (!(await checkPassword(String(body.current ?? "").slice(0, 200), row.pass_hash))) throw new HttpError(400, "Your current password isn't right.");
  if (next.length < 8) throw new HttpError(400, "Your new password needs at least 8 characters.");
  if (next.length > 200) throw new HttpError(400, "That password is too long.");
  await db.query("UPDATE users SET pass_hash = ? WHERE id = ?", [await hashPassword(next), user.id]);
  const keep = await sha256hex(readCookie(request));
  await db.query("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?", [user.id, keep]);
  return json({ ok: true });
}

export async function logoutAll(request, env, { db }) {
  const user = await requireUser(db, request);
  await db.query("DELETE FROM sessions WHERE user_id = ?", [user.id]);
  return json({ ok: true }, 200, { "set-cookie": clearCookie() });
}

export async function me(request, env, { db }) {
  const user = await currentUser(db, request);
  return json({ user: publicUser(user) || null });
}
