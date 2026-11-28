// Makes the demo background song for Date With Me, Please! (an original, so it's free to use).
// A soft music-box tune over warm pad chords, written as a seamless loop.
//
//   node tools/dwmp-song.mjs   → dwmp/layouts/booking/assets/music/sweet-little-loop.wav
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "dwmp/layouts/booking/assets/music/sweet-little-loop.wav");

const RATE = 22050, BPM = 84, BEAT = 60 / BPM, BAR = BEAT * 4;
const midi = n => 440 * 2 ** ((n - 69) / 12);

// Chords per bar (I – vi – IV – V in C, then a variation), as MIDI notes
const C = [48, 55, 60, 64], Am = [45, 52, 57, 60], F = [41, 48, 53, 57], G = [43, 50, 55, 59], Em = [40, 47, 52, 55], Dm = [38, 45, 50, 53];
const chords = [C, Am, F, G, C, Am, F, G, F, G, Em, Am, Dm, G, C, G];

// Melody: [bar, beat, midi, beats long]
const tune = [];
const phrase = (bar, notes) => notes.forEach(([b, n, l]) => tune.push([bar, b, n, l]));
const A1 = [[0, 76, 1], [1, 79, 1], [2, 81, 1.5], [3.5, 79, .5]];
const A2 = [[0, 76, 1], [1, 74, 1], [2, 72, 2]];
const A3 = [[0, 77, 1], [1, 76, 1], [2, 74, 1], [3, 72, 1]];
const A4 = [[0, 74, 1.5], [1.5, 76, .5], [2, 79, 2]];
[A1, A2, A3, A4, A1, A2, A3, [[0, 74, 1], [1, 72, 1], [2, 71, 2]]].forEach((p, i) => phrase(i, p));
const B = [
  [[0, 81, 1], [1, 79, 1], [2, 77, 1], [3, 76, 1]],
  [[0, 74, 1], [1, 76, 1], [2, 79, 2]],
  [[0, 79, 1], [1, 76, 1], [2, 71, 1], [3, 72, 1]],
  [[0, 76, 1.5], [1.5, 72, .5], [2, 69, 2]],
  [[0, 77, 1], [1, 74, 1], [2, 69, 1], [3, 74, 1]],
  [[0, 79, 1], [1, 77, 1], [2, 74, 2]],
  [[0, 76, 1], [1, 79, 1], [2, 84, 1.5], [3.5, 79, .5]],
  [[0, 76, 2], [2, 74, 2]]
];
B.forEach((p, i) => phrase(8 + i, p));

const total = Math.round(chords.length * BAR * RATE);
const mix = new Float32Array(total);
// Adds a note; anything past the end wraps to the start so the loop has no seam
function add(start, len, fn) {
  const s0 = Math.round(start * RATE), n = Math.round(len * RATE);
  for (let i = 0; i < n; i++) mix[(s0 + i) % total] += fn(i / RATE);
}

// Music box: bright sine + octave partial, fast attack, long decay
for (const [bar, beat, note, beats] of tune) {
  const f = midi(note);
  add(bar * BAR + beat * BEAT, beats * BEAT + 1.6, t => {
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 2.6);
    return 0.22 * env * (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t) + 0.08 * Math.sin(6 * Math.PI * f * t));
  });
}
// Pad: soft detuned sines that swell in and out over each bar
chords.forEach((ch, bar) => {
  for (const note of ch) {
    const f = midi(note);
    add(bar * BAR, BAR + 0.6, t => {
      const env = Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (BAR + 0.6 - t) / 0.8));
      return 0.045 * env * (Math.sin(2 * Math.PI * f * t) + Math.sin(2 * Math.PI * f * 1.003 * t));
    });
  }
  // Gentle bass pluck on beats 1 and 3
  for (const beat of [0, 2]) {
    const f = midi(ch[0] - 12 < 28 ? ch[0] : ch[0] - 12);
    add(bar * BAR + beat * BEAT, 1.4, t => 0.13 * Math.min(1, t / 0.01) * Math.exp(-t * 3) * Math.sin(2 * Math.PI * f * t));
  }
});

// Normalize and write a 16-bit mono WAV
let peak = 0;
for (const v of mix) peak = Math.max(peak, Math.abs(v));
const gain = 0.85 / (peak || 1);
const data = Buffer.alloc(total * 2);
for (let i = 0; i < total; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mix[i] * gain)) * 32767), i * 2);
const head = Buffer.alloc(44);
head.write("RIFF", 0); head.writeUInt32LE(36 + data.length, 4); head.write("WAVE", 8);
head.write("fmt ", 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
head.write("data", 36); head.writeUInt32LE(data.length, 40);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([head, data]));
console.log(`${path.relative(root, out)} written (${(total / RATE).toFixed(1)} s, ${((44 + data.length) / 1024 / 1024).toFixed(1)} MB)`);
