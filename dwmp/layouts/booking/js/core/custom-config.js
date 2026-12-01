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

  // ---------- photos ----------
  // Each photo section has a fixed number of spots (the pile takes 1–20). Spots the creator left
  // empty get a sample picture (assets/samples/, made by tools/dwmp-photos.mjs), never the demo's photos.
  SAMPLE: n => `assets/samples/sample-${String(n).padStart(2, "0")}.svg`,
  SLOTS: { wall: 9, instant: 4, outfits: 3, scratch: 1, pile: 20 },
  SAMPLES: {
    wall: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, i) => ({ n, caption: `Exhibit ${"ABCDEFGHI"[i]}: ${["coffee dates", "sunsets", "flowers, obviously", "a cat (negotiable)", "beach day", "dessert (yours)", "bookstore wandering", "fair rides", "late walks"][i]}` })),
    instant: [[13, "Road trip playlist ready 🚗"], [14, "Sunflower season 🌻"], [15, "Window seat, perfect light"], [16, "Dressed up, just because 🎀"]].map(([n, caption]) => ({ n, caption })),
    outfits: [[10, "10/10 OUTFIT", "Option A: dressed up"], [11, "COZY ✔", "Option B: cozy and warm"], [12, "COMFY ✔", "Option C: comfy shoes for walking"]].map(([n, stamp, caption]) => ({ n, stamp, caption })),
    scratch: [{ n: 17, caption: "A little gift is waiting for you on the date. 💝" }]
  },

  // One photo from the link: { u: "/p/<32 hex>.jpg", c: "caption" }.
  // Only photos uploaded to this site (dwmp/worker.js) are shown, so a link can't pull in pictures
  // from anywhere else. Anything else (older links with pasted web links, typos) shows a sample picture.
  photo(p) {
    const o = p && typeof p === "object" ? p : {};
    const src = CustomConfig.text(o.u, 60);
    return (/^\/p\/[0-9a-f]{32}\.(jpg|png|webp)$/.test(src) || /^\/_blob\/[A-Za-z0-9_-]{32}$/.test(src)) ? { src, caption: CustomConfig.text(o.c, 60) } : null;
  },

  gallery(c, hide) {
    const G = CONFIG.room.gallery, S = CustomConfig.SAMPLES, out = {};
    // c.gallery = { wall: [9 spots, null = empty], instant: [4], outfits: [3], scratch: [1], pile: [1–20] }
    // Older links only have c.photos (one list): it fills the wall and the pile.
    const g = c.gallery && typeof c.gallery === "object" ? c.gallery : { wall: c.photos, pile: c.photos };
    const spots = (key) => {
      const given = CustomConfig.list(g[key], CustomConfig.SLOTS[key]).map(CustomConfig.photo);
      return S[key].map((def, i) => {
        const p = given[i];
        return p ? { src: p.src, caption: p.caption || def.fallback || "", mine: true, def } : { src: CustomConfig.SAMPLE(def.n), caption: def.caption, def };
      });
    };
    if (!hide.has("wall")) out.wall = { ...G.wall, hint: "Tap any photo to look closer.",
      photos: spots("wall").map((p, i) => ({ src: p.src, caption: p.mine ? p.caption || `Exhibit ${"ABCDEFGHI"[i]}` : p.caption })) };
    if (!hide.has("instant")) out.instant = { ...G.instant,
      photos: spots("instant").map((p, i) => ({ src: p.src, caption: p.mine ? p.caption || `Photo ${i + 1}` : p.caption })) };
    if (!hide.has("outfits")) out.outfits = { ...G.outfits,
      photos: spots("outfits").map((p, i) => ({ src: p.src, stamp: p.def.stamp, caption: p.mine ? p.caption || `Option ${"ABC"[i]}` : p.caption })) };
    if (!hide.has("scratch")) { const [p] = spots("scratch"); out.scratch = { ...G.scratch, photo: { src: p.src, caption: p.mine ? p.caption || "💗" : p.caption } }; }
    if (!hide.has("pile")) {
      const mine = CustomConfig.list(g.pile, CustomConfig.SLOTS.pile).map(CustomConfig.photo).filter(Boolean);
      out.pile = { ...G.pile, photos: mine.length
        ? mine.map((p, i) => ({ src: p.src, caption: p.caption || `Photo ${i + 1}` }))
        : [...S.wall, ...S.outfits, ...S.instant, ...S.scratch].map(d => ({ src: CustomConfig.SAMPLE(d.n), caption: d.caption.replace(/^Exhibit .: /, "") })) };
    }
    return out;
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
    CONFIG.demo = false;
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
    R.title = T(c.roomTitle, 80, R.title);
    R.intro = T(c.roomIntro, 200, R.intro);
    const notice = L(c.notice, 6, 300);
    if (notice.length) R.notice.lines = notice;
    R.dateNote = T(c.dateNote, 600, R.dateNote);
    R.prank.reveal = T(c.prankReveal, 300, R.prank.reveal);
    // Knock-knock: they only pick "who" and the punchline; the rest is the joke's fixed shape
    const knock = (k, fallback) => {
      const who = T(k && k.who, 40).replace(/[.!?]+$/, ""), punch = T(k && k.punch, 200);
      return who && punch ? ["Knock knock. 🚪", "Who's there?", who + ".", who + " who?", punch] : fallback;
    };
    R.door.knock = knock(c.doorKnock, R.door.knock);
    R.lastDoor.knock = knock(c.lastKnock, R.lastDoor.knock);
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

    // Which room sections to leave out (ticked off on the creator page)
    const hide = new Set(CustomConfig.list(c.hide, 20).filter(k => typeof k === "string"));

    R.gallery = CustomConfig.gallery(c, hide);
    R.applicantPhoto = null;   // real pages show the visitor's own selfie in the carousel

    // Hide the room sections that were ticked off (the photo sections hide themselves when empty)
    const sections = { notice: "noticeTitle", letter: "letterTitle", countdown: "countTitle", reasons: "reasonsTitle",
      date: "roomDateTitle", me: "roomMeTitle", prank: "prankTitle", door: "doorTitle", lastDoor: "lastDoorTitle" };
    Object.entries(sections).forEach(([k, id]) => {
      const el = document.getElementById(id), box = el && el.closest("article");
      if (box && hide.has(k)) box.hidden = true;
    });

    if (c.music === false) {
      const a = document.getElementById("bgm"), b = document.getElementById("musicBtn");
      if (a) { a.removeAttribute("src"); a.load(); }
      if (b) b.hidden = true;
    }
  },

  // ---------- paid invitations: #i=<id> (the content lives on the server, dwmp/server/invitations.js) ----------
  inviteId: () => (location.hash.match(/^#i=([A-Za-z0-9_-]{12})$/) || [])[1] || null,

  // "Not active yet" and friends: a card over the whole page; the app never starts behind it
  stop(title, text) {
    const box = document.createElement("div");
    box.className = "invite-stop";
    box.setAttribute("role", "alert");
    const card = document.createElement("div");
    card.className = "invite-stop-card";
    const bear = document.createElement("div");
    bear.className = "bear-wrap invite-stop-bear";
    const h = Object.assign(document.createElement("h1"), { textContent: title });
    const p = Object.assign(document.createElement("p"), { textContent: text });
    const a = Object.assign(document.createElement("a"), { href: "../index.html", textContent: "Made with Date With Me, Please! 💌" });
    card.append(bear, h, p, a);
    box.append(card);
    document.body.append(box);
    if (typeof Mascot === "function") new Mascot(bear, "sad");
    return new Promise(() => {});   // CONFIG_READY never resolves: the booking doesn't start
  },

  // A faint PREVIEW watermark over everything (clicks go through) and a small label at the bottom.
  // Free #c= links and unpaid invitations get it, so only paid ones are worth sending.
  markPreview(why) {
    document.documentElement.classList.add("is-preview");
    const mark = document.createElement("div");
    mark.className = "preview-mark";
    mark.setAttribute("aria-hidden", "true");
    const label = Object.assign(document.createElement("div"), { className: "preview-label", textContent: `PREVIEW · ${why}` });
    document.body.append(mark, label);
  },

  async loadInvite(id) {
    let res, body;
    try {
      res = await fetch(new URL(`/api/invite/${id}`, location.href), { credentials: "same-origin", cache: "no-store" });
      body = await res.json();
    } catch {
      return CustomConfig.stop("Can't open this right now 😢", "Check your internet, then reload the page.");
    }
    if (!res.ok) {
      if (body && body.state === "inactive") return CustomConfig.stop("Almost ready… 💌", "This invitation isn't active yet. Check back a little later!");
      if (body && body.state === "disabled") return CustomConfig.stop("This invitation is closed 🔒", "It isn't available any more.");
      return CustomConfig.stop("Hmm, nothing here 🧐", "This link doesn't lead to an invitation. Check that you copied all of it.");
    }
    try {
      CustomConfig.apply({ ...body.page, lock: body.lock });
    } catch (e) {
      console.warn("Invitation could not be read:", e);
      return CustomConfig.stop("Not quite finished 🛠️", "This invitation is missing a few parts. Ask the person who sent it.");
    }
    if (body.status === "preview") CustomConfig.markPreview("only you can see this until it's approved");
    // "Said yes 💗" for the creator's list: approved invitations only, once (the server ignores the owner's own tests)
    if (body.status === "active") {
      window.addEventListener("dwmp:yes", () => {
        fetch(new URL(`/api/invite/${id}/yes`, location.href), { method: "POST", credentials: "same-origin", keepalive: true }).catch(() => {});
      }, { once: true });
    }
  },

  async load() {
    const id = CustomConfig.inviteId();
    if (id) return CustomConfig.loadInvite(id);
    const raw = LinkData.fromHash();
    if (!raw) return;
    CONFIG.storageKey = "-" + NameLock.hash(raw);   // own saved progress per link
    try {
      CustomConfig.apply(await LinkData.decode(raw));
      CustomConfig.markPreview("not activated");
    } catch (e) {
      console.warn("Custom link could not be read:", e);
      CONFIG.DEMO_HINT = "Hmm, this link looks broken (maybe it got cut off when it was copied). Showing the demo instead. The secret word is “Demo” 🐻";
    }
  }
};

// Synchronous part first, so Progress (loaded next) already sees the per-link / per-invitation key
if (CustomConfig.inviteId()) CONFIG.storageKey = "-i-" + CustomConfig.inviteId();
else if (LinkData.fromHash()) CONFIG.storageKey = "-" + NameLock.hash(LinkData.fromHash());
const CONFIG_READY = CustomConfig.load();
// A different link opened in the same tab only changes the #, which doesn't reload the page by itself
const loadedLinkData = location.hash;
window.addEventListener("hashchange", () => {
  const now = location.hash;
  if ((/^#(i|c)=/.test(now) || /^#(i|c)=/.test(loadedLinkData)) && now !== loadedLinkData) location.reload();
});
