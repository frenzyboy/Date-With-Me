/* =========================================================
   Password hashing and random tokens (WebCrypto: works in the Worker and in Node for tools/).

   Stored format: "pbkdf2$<iterations>$<salt base64>$<hash base64>" (PBKDF2-SHA256, 32-byte hash).
   100,000 iterations is the most Cloudflare Workers allow for PBKDF2. The count is stored
   with each hash, so it can be raised later without breaking old passwords.
   ========================================================= */
const ITERATIONS = 100000;
const enc = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...bytes));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

// Same length, compared without stopping early (so timing says nothing about how close a guess was)
function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(await derive(password, salt, ITERATIONS))}`;
}

// stored = null (no such user): still does the work, so "wrong username" takes as long as "wrong password"
export async function checkPassword(password, stored) {
  const parts = typeof stored === "string" ? stored.split("$") : [];
  if (parts.length !== 4 || parts[0] !== "pbkdf2") {
    await derive(password, new Uint8Array(16), ITERATIONS);
    return false;
  }
  const iterations = Number(parts[1]);
  if (!(iterations > 0 && iterations <= ITERATIONS)) return false;
  return sameBytes(await derive(password, unb64(parts[2]), iterations), unb64(parts[3]));
}

// A random token for cookies (base64url, 43 characters)
export function randomToken(bytes = 32) {
  return b64(crypto.getRandomValues(new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// SHA-256 as hex: the database stores this instead of the session token itself
export async function sha256hex(text) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
  return [...hash].map(x => x.toString(16).padStart(2, "0")).join("");
}
