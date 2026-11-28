// Makes the sample photos for the Date With Me, Please! demo (no real people, free to use):
// soft pastel scenes with one big emoji, as SVG files.
//
//   node tools/dwmp-photos.mjs   → dwmp/layouts/booking/assets/samples/sample-01.svg … sample-17.svg
//
// They are the default pictures on pages made with the creator, for every photo spot left empty.
//
// Order (see SAMPLES in js/core/custom-config.js):
// 1–9 exhibit wall, 10–12 outfit fan, 13–16 instant photos, 17 scratch card.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "dwmp/layouts/booking/assets/samples");

// [emoji, top color, bottom color, small things floating around]
const scenes = [
  ["☕", "#fbd9c4", "#e9a98b", "🤎"], ["🌅", "#ffd29d", "#f07a8a", "✨"], ["🌷", "#fde2ea", "#f5a3bd", "🌸"],
  ["🐱", "#e8e2f8", "#b8a8e6", "💜"], ["🏖️", "#c9eefa", "#f9e1b0", "🐚"], ["🍰", "#fff0d6", "#f6b8c8", "🍓"],
  ["📚", "#e3efe0", "#a8cfa0", "🔖"], ["🎡", "#d9e6ff", "#f2b8d8", "⭐"], ["🌙", "#3d3b6e", "#8b6fb8", "✨"],
  ["👗", "#fde0e8", "#e889a8", "💕"], ["🧥", "#efe4d6", "#c6a27e", "🍂"], ["👟", "#e0f3ef", "#8ccfbf", "💫"],
  ["🚗", "#ffe9b3", "#f6a66b", "🎵"], ["🌻", "#fff5c2", "#f9c74f", "☀️"], ["🪟", "#e6f0f7", "#9fc3dd", "🌤️"],
  ["🎀", "#ffe0ee", "#f28bb5", "💖"], ["💝", "#ffd6e0", "#df3567", "✨"]
];

// Small deterministic random, so every build makes the same pictures
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const W = 600, H = 700;
const svg = ([emo, c1, c2, small], i) => {
  const dark = i === 8;
  const bubbles = Array.from({ length: 7 }, () =>
    `<circle cx="${(rnd() * W) | 0}" cy="${(rnd() * H) | 0}" r="${(30 + rnd() * 90) | 0}" fill="#fff" opacity="${(0.08 + rnd() * 0.14).toFixed(2)}"/>`).join("");
  const floats = Array.from({ length: 4 }, (_, k) => {
    const x = k % 2 ? 470 + rnd() * 60 : 50 + rnd() * 60, y = 110 + k * 130 + rnd() * 40;
    return `<text x="${x | 0}" y="${y | 0}" font-size="${(38 + rnd() * 22) | 0}" text-anchor="middle" transform="rotate(${((rnd() - .5) * 40) | 0} ${x | 0} ${y | 0})">${small}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  ${bubbles}
  <ellipse cx="${W / 2}" cy="${H / 2 + 150}" rx="150" ry="22" fill="#000" opacity=".08"/>
  <text x="${W / 2}" y="${H / 2 + 95}" font-size="250" text-anchor="middle" font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif">${emo}</text>
  <g font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif">${floats}</g>
  <text x="${W / 2}" y="${H - 34}" font-size="22" letter-spacing="5" text-anchor="middle" fill="${dark ? "#fff" : "#3f1229"}" opacity=".55" font-family="ui-monospace,Consolas,monospace">SAMPLE PHOTO</text>
</svg>
`;
};

fs.mkdirSync(dir, { recursive: true });
scenes.forEach((s, i) => fs.writeFileSync(path.join(dir, `sample-${String(i + 1).padStart(2, "0")}.svg`), svg(s, i)));
console.log(`${scenes.length} sample photos written to ${path.relative(root, dir)}`);
