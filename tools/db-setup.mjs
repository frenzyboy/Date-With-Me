// Creates the Date With Me, Please! tables (dwmp/schema.sql) in MySQL.
//   npm run db:setup
// The connection comes from .env (CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE).
// Safe to run again: the schema only creates what's missing.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const url = process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE;
if (!url) {
  console.error("No database connection. Copy .env.example to .env and fill in your MySQL login.");
  process.exit(1);
}

const conn = await mysql.createConnection({ uri: url, multipleStatements: true, charset: "utf8mb4" });
try {
  await conn.query(fs.readFileSync(path.join(root, "dwmp/schema.sql"), "utf8"));
  const [tables] = await conn.query("SHOW TABLES");
  const { hostname, pathname } = new URL(url);
  console.log(`Tables in ${pathname.slice(1)} on ${hostname}: ${tables.map(t => Object.values(t)[0]).join(", ")}`);
} finally {
  await conn.end();
}
