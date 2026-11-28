/* =========================================================
   CustomConfig: when the link has #c=… (made on the creator page),
   its content replaces the demo texts in CONFIG before the App starts.

   Anyone can make a link, so everything from it is treated as untrusted:
   texts are cut to a sane length and lose < and > (some texts end up in HTML),
   photos must be https:// links, and anything unexpected falls back to the demo.

   CONFIG_READY resolves once CONFIG is final; app.js waits for it.
   CONFIG.storageKey gives each link its own saved progress (read by Progress).
   ========================================================= */
const CustomConfig = {
  text(v, max = 300, fallback = "") {
    if (typeof v !== "string") return fallback;
    const s = v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").replace(/</g, "‹").replace(/>/g, "›").trim().slice(0, max);
    return s || fallback;
  },
  list(v, max) { return Array.isArray(v) ? v.slice(0, max) : []; },
  lines(v, maxItems, maxLen) { return CustomConfig.list(v, maxItems).map(s => CustomConfig.text(s, maxLen)).filter(Boolean); },
  emoji(v, fallback) { return CustomConfig.text(v, 8, fallback); },

  // NameLock made on the creator page: only hashes, never the word itself
  lock(v) {
    if (!v || typeof v !== "object") return null;
    const ok = typeof v.exact === "string" && /^[a-z0-9]{1,16}$/.test(v.exact) &&
      Array.isArray(v.near) && v.near.length <= 2000 && v.near.every(h => typeof h === "string" && /^[a-z0-9]{1,16}$/.test(h)) &&
      Number.isInteger(v.len) && v.len > 0 && v.len < 60 && typeof v.letter === "string" && /^[A-Z]?$/.test(v.letter);
    return ok ? { exact: v.exact, near: v.near, len: v.len, letter: v.letter } : null;
  },

  apply(c) {
    const T = CustomConfig.text, L = CustomConfig.lines;
    const lock = CustomConfig.lock(c.lock);
    if (!lock) throw new Error("link has no valid secret word");

    CONFIG.MY_NAME = T(c.me, 30, "Someone");
    CONFIG.HER_NAME = T(c.nick, 30, "Cutie");
    CONFIG.SECOND_NAME = "";
    CONFIG.NAME_LOCK = lock;
    CONFIG.DEMO_HINT = "";
    CONFIG.finalQuestion = T(c.question, 120, CONFIG.finalQuestion);
    const junior = CONFIG.bearName.ideas.find(i => i.id === "junior");
    if (junior) junior.t = `${CONFIG.MY_NAME} Jr.`;

    // Quiz: 1–5 questions with 2–5 options each
    const quiz = CustomConfig.list(c.quiz, 5).map(q => {
      const options = L(q && q.options, 5, 60);
      const answer = q && q.answer === "any" ? "any" : Number.isInteger(q && q.answer) && q.answer >= 0 && q.answer < options.length ? q.answer : "any";
      return { q: T(q && q.q, 140), options, answer, yes: T(q && q.yes, 200, "Correct! 💗"), no: T(q && q.no, 200, "Not quite… but you're still my favorite. 💗") };
    }).filter(q => q.q && q.options.length >= 2);
    if (quiz.length) CONFIG.quiz = quiz;

    // Date ideas (activity tiles), each with its own reply and a happy corner bear
    const acts = CustomConfig.list(c.activities, 6).map((a, i) => ({
      id: "a" + i, emo: CustomConfig.emoji(a && a.emo, "💗"), t: T(a && a.t, 30), s: T(a && a.s, 40), note: T(a && a.note, 160, "Great choice. 💗")
    })).filter(a => a.t);
    if (acts.length >= 2) {
      CONFIG.activities = acts;
      CONFIG.buddy.activity = Object.fromEntries(acts.map(a => [a.id, ["happy", `${a.t}! Great pick. ${a.emo}`]]));
    }

    // Dates: YYYY-MM-DD, only real dates
    const dates = CustomConfig.list(c.dates, 4).map(d => ({ id: T(d && d.d, 10), emo: CustomConfig.emoji(d && d.emo, "📅"), s: T(d && d.s, 40) }))
      .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.id) && !isNaN(new Date(d.id + "T12:00:00")));
    if (dates.length) CONFIG.dates = dates;

    // Pickup lines with general reactions
    const pickups = L(c.pickup, 3, 160);
    if (pickups.length) CONFIG.pickup.lines = pickups.map(line => ({
      line, low: "Ouch. 😅 {me} will work on it.", mid: "A solid 3. {me} accepts.", high: "{me} is never going to stop smiling about this. 💖"
    }));

    // Secret room texts
    const R = CONFIG.room;
    R.meNote = T(c.meNote, 600, R.meNote);
    const letter = L(c.letter, 12, 800);
    if (letter.length) R.letter = letter;
    const door = L(c.door, 10, 800);
    if (door.length) R.door.message = door;
    const last = L(c.lastDoor, 10, 800);
    if (last.length) R.lastDoor.message = last;
    const reasons = CustomConfig.list(c.reasons, 8).map(r => ({ front: CustomConfig.emoji(r && r.front, "💗"), back: T(r && r.back, 200) })).filter(r => r.back);
    if (reasons.length) R.reasons = reasons;

    const terms = L(c.terms, 15, 300);
    if (terms.length) CONFIG.terms = terms;

    // Photos: only https links, shown on the exhibit wall. The demo photos never show on a custom link.
    const photos = CustomConfig.list(c.photos, 9).map(u => T(u, 500)).filter(u => /^https:\/\/[^\s"'()]+$/i.test(u));
    R.gallery = photos.length ? { wall: { ...R.gallery.wall, photos: photos.map((src, i) => ({ src, caption: `Exhibit ${"ABCDEFGHI"[i]}` })) } } : {};

    if (c.music === false) {
      const a = document.getElementById("bgm"), b = document.getElementById("musicBtn");
      if (a) { a.removeAttribute("src"); a.load(); }
      if (b) b.hidden = true;
    }
  },

  async load() {
    const raw = LinkData.fromHash();
    if (!raw) return;
    CONFIG.storageKey = "-" + NameLock.hash(raw);   // own saved progress per link
    try {
      CustomConfig.apply(await LinkData.decode(raw));
    } catch (e) {
      console.warn("Custom link could not be read:", e);
      CONFIG.DEMO_HINT = "Hmm, this link looks broken (maybe it got cut off when it was copied). Showing the demo instead. The secret word is “Demo” 🐻";
    }
  }
};

// Synchronous part first, so Progress (loaded next) already sees the per-link key
if (LinkData.fromHash()) CONFIG.storageKey = "-" + NameLock.hash(LinkData.fromHash());
const CONFIG_READY = CustomConfig.load();
// A different link opened in the same tab only changes the #, which doesn't reload the page by itself
const loadedLinkData = LinkData.fromHash();
window.addEventListener("hashchange", () => { if (LinkData.fromHash() !== loadedLinkData) location.reload(); });
