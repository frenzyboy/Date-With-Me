// Builds the Date With Me, Please! site (dwmp/) into dist-dwmp/. Separate from tools/build.mjs:
// it never changes the original page (it only reads js/config.js to make sure her second name stays out).
//
//   node tools/build-dwmp.mjs   → dist-dwmp/index.html           (home page)
//                                 dist-dwmp/booking/index.html   (The Booking layout)
//                                 dist-dwmp/create/index.html    (creator form)
//                                 dist-dwmp/booking/assets/…     (demo photos and song)
//                                 dist-dwmp/_headers
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "dwmp");
const dist = path.join(root, "dist-dwmp");
const indent = text => text.replace(/\s+$/, "").split("\n").map(l => (l ? "  " + l : l)).join("\n");

// Inlines the local CSS and JS a page links to (paths are relative to the page's folder)
function inline(pageRel) {
  const dir = path.dirname(path.join(src, pageRel));
  const read = rel => fs.readFileSync(path.join(dir, rel), "utf8");
  const missing = [];
  let html = fs.readFileSync(path.join(src, pageRel), "utf8");
  html = html.replace(/<link rel="stylesheet" href="((?!https?:)[^"]+)">/g, (m, href) => {
    if (!fs.existsSync(path.join(dir, href))) { missing.push(href); return m; }
    return `<style>\n  /* ${href} */\n${indent(read(href))}\n</style>`;
  });
  html = html.replace(/<script src="((?!https?:)[^"]+)"><\/script>/g, (m, s) => {
    if (!fs.existsSync(path.join(dir, s))) { missing.push(s); return m; }
    const code = read(s);
    if (/<\/script/i.test(code)) throw new Error(`${s} contains "</script"`);
    return `<script>\n/* ${s} */\n${code.replace(/\s+$/, "")}\n</script>`;
  });
  if (missing.length) throw new Error(`${pageRel}: missing files: ${missing.join(", ")}`);
  return html;
}

// Safety check: nothing from the original (personal) page may end up in this site
function checkClean(name, html) {
  const banned = [/BMusic\//, /images\/hannah/i, /td14-progress/];
  const orig = fs.readFileSync(path.join(root, "js/config.js"), "utf8").match(/SECOND_NAME:\s*"([^"]*)"/);
  if (orig && orig[1].trim().length >= 3) banned.push(new RegExp(`\\b${orig[1].trim()}\\b`, "i"));
  const hit = banned.find(re => re.test(html));
  if (hit) throw new Error(`${name} contains something from the original page (${hit}). Remove it and build again.`);
}

// Empty dist-dwmp/ instead of deleting it: Windows refuses to delete a folder that another
// program (a terminal, an editor, a local test server) has open.
fs.mkdirSync(dist, { recursive: true });
for (const entry of fs.readdirSync(dist)) fs.rmSync(path.join(dist, entry), { recursive: true, force: true });
fs.mkdirSync(path.join(dist, "booking"), { recursive: true });

// Pages link to each other by file name, so the build works from disk, on Cloudflare Pages
// and as a claude.ai artifact. The build serves layouts/booking/ at booking/.
// Each page gets a doctype (no quirks mode); the artifact publish strips the home page's one,
// because the artifact wraps its main page itself.
const page = html => `<!doctype html>\n<html lang="en">\n${html}`;
const home = page(inline("index.html").replaceAll('href="layouts/booking/index.html"', 'href="booking/index.html"'));
const booking = page(inline("layouts/booking/index.html").replaceAll('href="../../index.html"', 'href="../index.html"'));
const create = page(inline("create/index.html")
  .replace('data-booking="../layouts/booking/index.html"', 'data-booking="../booking/index.html"'));
checkClean("home page", home);
checkClean("booking layout", booking);
checkClean("creator page", create);
fs.mkdirSync(path.join(dist, "create"), { recursive: true });
fs.writeFileSync(path.join(dist, "index.html"), home);
fs.writeFileSync(path.join(dist, "booking/index.html"), booking);
fs.writeFileSync(path.join(dist, "create/index.html"), create);
fs.cpSync(path.join(src, "layouts/booking/assets"), path.join(dist, "booking/assets"), { recursive: true });

// Asks search engines not to list the site. Delete this line when you want it to be findable.
// (With _worker.js the worker also sets this header on every response; remove it there too.)
fs.writeFileSync(path.join(dist, "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n");

// Photo uploads from the creator page (Cloudflare Pages "advanced mode": dist-dwmp/_worker.js).
// Needs an R2 bucket bound as PHOTOS; see the top of dwmp/worker.js.
fs.copyFileSync(path.join(src, "worker.js"), path.join(dist, "_worker.js"));

const kb = f => (fs.statSync(path.join(dist, f)).size / 1024).toFixed(1) + " KB";
console.log(`dist-dwmp/index.html (${kb("index.html")}), dist-dwmp/booking/index.html (${kb("booking/index.html")}), assets, _headers and _worker.js written`);
