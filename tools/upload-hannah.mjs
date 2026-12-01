// Copies Hannah's photos into the private R2 storage for the admin page's Hannah tab.
//   npm run upload-hannah            → the local test storage (npm run dev)
//   npm run upload-hannah -- --remote → the live Cloudflare bucket
// It only READS images/hannah/ (the original page's folder is never changed) and uploads copies to
//   R2 dwmp-photos / private/hannah/batch-<n>/<file>
// They are never copied into dist-dwmp/ (every file there is public); the worker only serves them
// to a logged-in admin (dwmp/server/hannah.js). Running it again just replaces the same files.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "images/hannah");
const remote = process.argv.includes("--remote");
const BUCKET = "dwmp-photos";
const WRANGLER = path.join(root, "node_modules/wrangler/bin/wrangler.js");
if (!fs.existsSync(WRANGLER)) { console.error("wrangler isn't installed yet. Run npm install first."); process.exit(1); }
const TYPES = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" };

const files = [];
for (const dir of fs.readdirSync(src, { withFileTypes: true })) {
  const m = dir.isDirectory() && dir.name.match(/^batch (\d+)$/);
  if (!m) continue;
  for (const f of fs.readdirSync(path.join(src, dir.name))) {
    const type = TYPES[path.extname(f).toLowerCase()];
    if (type && /^[A-Za-z0-9_.-]+$/.test(f)) files.push({ file: path.join(src, dir.name, f), key: `private/hannah/batch-${m[1]}/${f}`, type });
  }
}
if (!files.length) { console.error("No photos found in images/hannah/batch <n>/."); process.exit(1); }

console.log(`Uploading ${files.length} photos to ${remote ? "the LIVE bucket" : "the local test storage"}…`);
let ok = 0;
for (const f of files) {
  // wrangler's own script through Node, without a shell, so folder names with spaces ("batch 1") stay whole
  const r = spawnSync(process.execPath, [WRANGLER, "r2", "object", "put", `${BUCKET}/${f.key}`, "--file", f.file, "--content-type", f.type, remote ? "--remote" : "--local"],
    { cwd: root, encoding: "utf8" });
  // wrangler on Windows sometimes crashes while exiting *after* a good upload, so trust its message, not the exit code
  if (/Upload complete/.test(r.stdout || "")) { ok++; process.stdout.write("."); }
  else { console.error(`\nFailed: ${f.key}\n${(r.stderr || r.stdout || "").trim().split("\n").slice(-3).join("\n")}`); }
}
console.log(`\nDone: ${ok} of ${files.length} uploaded.`);
process.exit(ok === files.length ? 0 : 1);
