// Makes (or resets) the admin account for the Date With Me, Please! admin page.
//   npm run make-admin
// Asks for a username, a display name and a password in the terminal (the password isn't shown),
// then saves the admin straight into MySQL using the connection in .env.
// If the username already exists, that account becomes the admin and gets the new password.
// The only way to make an admin: sign up on the site always makes a creator.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { hashPassword } from "../dwmp/server/password.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const url = process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE;
if (!url) { console.error("No database connection. Copy .env.example to .env and fill in your MySQL login."); process.exit(1); }

// One line at a time from the terminal (or from a pipe); `hidden` hides what is typed
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
let muted = false;
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = s => { if (!muted) write(s); };   // while muted, typed keys aren't echoed
async function ask(question, hidden = false) {
  process.stdout.write(question);
  muted = hidden;
  const { value, done } = await lines.next();
  muted = false;
  if (hidden || !process.stdin.isTTY) process.stdout.write("\n");
  if (done) { console.error("\nStopped."); process.exit(1); }
  return value.trim();
}

const username = await ask("Admin username (3–20 letters, numbers or _): ");
if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) { console.error("That username won't work. Use 3–20 letters, numbers or _."); process.exit(1); }
const displayName = (await ask("Display name (shown on the admin page) [Admin]: ")) || "Admin";
const password = await ask("Password (at least 12 characters, not shown): ", true);
if (password.length < 12) { console.error("Use at least 12 characters for the admin password."); process.exit(1); }
const again = await ask("Password again: ", true);
if (again !== password) { console.error("The two passwords don't match."); process.exit(1); }
rl.close();

const conn = await mysql.createConnection({ uri: url, charset: "utf8mb4" });
try {
  const hash = await hashPassword(password);
  const [rows] = await conn.query("SELECT id FROM users WHERE username = ?", [username]);
  if (rows.length) {
    await conn.query("UPDATE users SET pass_hash = ?, display_name = ?, role = 'admin', disabled = 0 WHERE id = ?", [hash, displayName.slice(0, 60), rows[0].id]);
    await conn.query("DELETE FROM sessions WHERE user_id = ?", [rows[0].id]);   // log out everywhere with the old password
    console.log(`Done: "${username}" is the admin now, with the new password.`);
  } else {
    await conn.query(
      "INSERT INTO users (username, pass_hash, display_name, role, created_at) VALUES (?, ?, ?, 'admin', UTC_TIMESTAMP())",
      [username, hash, displayName.slice(0, 60)]
    );
    console.log(`Done: admin "${username}" created. Log in at /admin/.`);
  }
} finally {
  await conn.end();
}
