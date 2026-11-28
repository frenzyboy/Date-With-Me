/* =========================================================
   Creator form for The Booking layout.
   data (below) mirrors what goes into the link; LinkData packs it into #c=….
   The secret word never goes into the link: NameLock turns it into hashes.
   Starts from the demo texts in CONFIG (layouts/booking/js/config.js).
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const DRAFT = "dwmp-creator-draft-v1";
  const LIMITS = { quiz: 5, activities: 6, dates: 4, reasons: 8 };
  const main = $("#creator");

  // Secret room sections that can be ticked on or off: [key, label]. Keys match CustomConfig's hide list.
  const ROOM_PARTS = [
    ["notice", "📜 Official notice"], ["letter", "💌 Sealed letter"], ["countdown", "⏳ Countdown + add to calendar"],
    ["wall", "🖼️ Photo wall (9)"], ["instant", "📷 Instant photos (4)"], ["outfits", "👗 Outfit cards (3)"],
    ["pile", "📸 Camera roll pile (1–20)"], ["scratch", "✨ Scratch card (1)"], ["reasons", "🃏 Reasons I like you"],
    ["date", "📅 About our date"], ["me", "🙋 A little about me"], ["prank", "🐸 Prank door"],
    ["door", "🚪 The door you don't need to open"], ["lastDoor", "✨ The last door"]
  ];
  // Photo spots per section (the pile grows from 0 to 20); empty spots show sample pictures
  const PHOTO_SLOTS = { wall: 9, instant: 4, outfits: 3, pile: 20, scratch: 1 };
  const FIXED = ["wall", "instant", "outfits", "scratch"];
  const PHOTO_NAMES = { wall: "photo wall", instant: "instant photo", outfits: "outfit card", pile: "camera roll", scratch: "scratch card" };
  // Ready-made captions to pick from, per photo section (they can still type their own)
  const CAPTIONS = {
    wall: ["Evidence of cuteness", "Caught being adorable", "Main character energy", "That smile, though", "Candid. Perfect.",
      "Okay, this one's my favorite", "No filter needed", "Certified cutie ✔", "Golden hour", "Caught you looking", "11/10"],
    instant: ["Shy mode: on 🙈", "Passenger princess 🚗", "Window light, perfect timing", "11/10, no filter needed",
      "Road trip vibes 🎵", "Sunday mood ☀️", "Blurry but cute", "Mid-laugh 😂"],
    outfits: ["Outfit check: passed ✔", "Dress code: exceeded", "Security alert: too good-looking", "10/10 outfit",
      "Cozy mode 🧸", "Ready to go 💃", "Date night ready", "This one. Wear this one."],
    scratch: ["Saving the best for last 💗", "Officially the cutest. {bear} agrees.", "The prettiest surprise ✨",
      "Worth the scratching", "My favorite photo of you"],
  };
  CAPTIONS.pile = [...new Set([...CAPTIONS.wall, ...CAPTIONS.instant, ...CAPTIONS.outfits, "Saving the best for last 💗"])];
  // One <datalist> per section, so every caption box suggests the list for its section
  Object.entries(CAPTIONS).forEach(([k, list]) => {
    const dl = Object.assign(document.createElement("datalist"), { id: `caps-${k}` });
    list.forEach(c => dl.append(new Option(c)));
    document.body.append(dl);
  });
  const emptyGallery = () => ({ ...Object.fromEntries(FIXED.map(k => [k, Array.from({ length: PHOTO_SLOTS[k] }, () => ({ u: "", c: "" }))])), pile: [] });
  // ["Knock knock. 🚪", "Who's there?", "Real.", "Real who?", punchline] → { who: "Real", punch }
  const knockOf = k => ({ who: (k[2] || "").replace(/[.!?]+$/, ""), punch: k[4] || "" });
  // Photos only come from the gallery: uploaded to this site, stored as "/p/<32 hex>.jpg"
  const isUpload = u => /^\/p\/[0-9a-f]{32}\.(jpg|png|webp)$/.test(u);
  const goodUrl = isUpload;
  // Older drafts and links keep photos as plain strings
  const normPhotos = list => (Array.isArray(list) ? list : []).map(p => typeof p === "string" ? { u: p, c: "" } : { u: (p && p.u) || "", c: (p && p.c) || "" });
  // Any gallery (from a draft or a link) → every fixed section at its exact size, the pile as a list.
  // Older links only had one photos list: it filled the wall and the pile.
  const normGallery = g => {
    const out = emptyGallery();
    if (!g || typeof g !== "object") return out;
    FIXED.forEach(k => normPhotos(g[k]).slice(0, PHOTO_SLOTS[k]).forEach((p, i) => { out[k][i] = p; }));
    out.pile = normPhotos(g.pile).slice(0, PHOTO_SLOTS.pile);
    return out;
  };
  const galleryFrom = c => normGallery(c.gallery || (c.photos ? { wall: c.photos, pile: c.photos } : null));
  // What goes into the link: fixed sections keep their spot order (empty spot = 0), trailing empty spots dropped
  const galleryPayload = () => {
    const out = {}, one = p => goodUrl(p.u.trim()) ? (p.c.trim() ? { u: p.u.trim(), c: p.c.trim() } : { u: p.u.trim() }) : 0;
    FIXED.forEach(k => {
      if (data.show[k] === false) return;
      const list = data.gallery[k].map(one);
      while (list.length && !list[list.length - 1]) list.pop();
      if (list.length) out[k] = list;
    });
    if (data.show.pile !== false) {
      const pile = data.gallery.pile.map(one).filter(Boolean);
      if (pile.length) out.pile = pile;
    }
    return out;
  };

  // ---------- defaults: the demo content, with fresh dates ----------
  const nextDays = n => {
    // the next n Saturdays from today
    const out = [], d = new Date();
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
    for (let i = 0; i < n; i++) {
      out.push({ d: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, emo: ["✨", "💗", "🌙"][i % 3], s: "Saturday" });
      d.setDate(d.getDate() + 7);
    }
    return out;
  };
  const defaults = () => ({
    v: 1,
    me: "", word: "", nick: "", question: CONFIG.finalQuestion,
    quiz: CONFIG.quiz.map(q => ({ q: q.q, options: [...q.options], answer: q.answer, yes: q.yes, no: q.no || "" })),
    activities: CONFIG.activities.filter(a => !a.blocked).map(a => ({ emo: a.emo, t: a.t, s: a.s, note: a.note })),
    dates: nextDays(3),
    pickup: CONFIG.pickup.lines.map(l => l.line),
    // Secret room
    roomTitle: CONFIG.room.title,
    roomIntro: CONFIG.room.intro,
    show: Object.fromEntries(ROOM_PARTS.map(([k]) => [k, true])),
    notice: [...CONFIG.room.notice.lines],
    letter: [...CONFIG.room.letter],   // the layout signs it with "{me} 💌" by itself
    dateNote: CONFIG.room.dateNote,
    meNote: CONFIG.room.meNote,
    reasons: CONFIG.room.reasons.map(r => ({ front: r.front, back: r.back })),
    prankReveal: CONFIG.room.prank.reveal,
    doorKnock: knockOf(CONFIG.room.door.knock),
    door: [...CONFIG.room.door.message],
    lastKnock: knockOf(CONFIG.room.lastDoor.knock),
    lastDoor: [...CONFIG.room.lastDoor.message],
    terms: [...CONFIG.terms],
    music: true,
    gallery: emptyGallery()   // { wall: [9 × { u, c }], instant: [4], outfits: [3], scratch: [1], pile: [0–20] }
  });

  let data = defaults();
  let loadedLock = null;   // secret word hashes from a loaded link (the word itself is unknown)

  // ---------- simple fields (data-k) ----------
  const split = (v, how) => how === "para"
    ? v.split(/\n\s*\n/).map(s => s.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean)
    : v.split("\n").map(s => s.trim()).filter(Boolean);
  const join = (v, how) => (v || []).join(how === "para" ? "\n\n" : "\n");

  // data-k can be "doorKnock.who": one level of nesting
  const getK = k => k.split(".").reduce((o, p) => (o == null ? o : o[p]), data);
  const setK = (k, v) => {
    const parts = k.split("."), last = parts.pop();
    const obj = parts.reduce((o, p) => (o[p] = o[p] && typeof o[p] === "object" ? o[p] : {}), data);
    obj[last] = v;
  };

  function fillSimple() {
    $$("[data-k]").forEach(el => {
      const k = el.dataset.k, v = getK(k);
      if (el.type === "checkbox") el.checked = v !== false;
      else if (el.dataset.split) el.value = join(v, el.dataset.split);
      else el.value = v || "";
    });
    $("#keepWord").hidden = !loadedLock;
    renderToggles();
  }
  $$("[data-k]").forEach(el => el.addEventListener("input", () => {
    const k = el.dataset.k;
    setK(k, el.type === "checkbox" ? el.checked
      : el.dataset.split ? split(el.value, el.dataset.split) : el.value);
    changed();
  }));

  // ---------- secret room: tick boxes for what's in the room ----------
  function renderToggles() {
    const box = $("#roomToggles");
    box.innerHTML = "";
    data.show = { ...Object.fromEntries(ROOM_PARTS.map(([k]) => [k, true])), ...(data.show || {}) };
    ROOM_PARTS.forEach(([k, label]) => {
      const l = Object.assign(document.createElement("label"), { className: "check toggle" });
      const cb = Object.assign(document.createElement("input"), { type: "checkbox", checked: data.show[k] !== false, id: `show-${k}` });
      cb.addEventListener("change", () => { data.show[k] = cb.checked; showParts(); changed(); });
      l.append(cb, Object.assign(document.createElement("span"), { textContent: label }));
      box.append(l);
    });
    showParts();
  }
  // A text group shows while at least one of its sections is ticked (data-part="wall pile" → either one)
  function showParts() {
    $$(".room-part").forEach(g => { g.hidden = !g.dataset.part.split(" ").some(k => data.show[k] !== false); });
  }

  // ---------- list editors ----------
  const input = (value, ph, max, onInput, cls = "") => {
    const el = Object.assign(document.createElement("input"), { type: "text", value: value || "", placeholder: ph, maxLength: max, className: cls });
    el.addEventListener("input", () => { onInput(el.value); changed(); });
    return el;
  };
  const labeled = (text, el) => {
    const l = document.createElement("label");
    l.className = "field";
    l.append(Object.assign(document.createElement("span"), { className: "label", textContent: text }), el);
    return l;
  };
  const removeBtn = (list, i, min) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "remove", textContent: "×", title: "Remove" });
    b.setAttribute("aria-label", "Remove");
    b.disabled = list.length <= min;
    b.addEventListener("click", () => { list.splice(i, 1); renderLists(); changed(); });
    return b;
  };

  function renderQuiz() {
    const box = $("#quizList");
    box.innerHTML = "";
    data.quiz.forEach((q, i) => {
      const item = document.createElement("div");
      item.className = "item quiz-item";
      const head = Object.assign(document.createElement("div"), { className: "item-head" });
      head.append(Object.assign(document.createElement("b"), { textContent: `Question ${i + 1}` }), removeBtn(data.quiz, i, 1));
      const opts = Object.assign(document.createElement("textarea"), { rows: 3, value: q.options.join("\n") });
      const sel = document.createElement("select");
      const fillSel = () => {
        sel.innerHTML = "";
        q.options.forEach((o, j) => sel.append(new Option(`✔ ${o}`, j)));
        sel.append(new Option("✔ Any answer is right", "any"));
        if (q.answer !== "any" && !(q.answer < q.options.length)) q.answer = "any";
        sel.value = String(q.answer);
      };
      opts.addEventListener("input", () => { q.options = split(opts.value, "line").slice(0, 5); fillSel(); changed(); });
      sel.addEventListener("change", () => { q.answer = sel.value === "any" ? "any" : Number(sel.value); changed(); });
      fillSel();
      item.append(head,
        labeled("Question", input(q.q, "What's my favorite food?", 140, v => q.q = v)),
        labeled("Answer options (one per line, 2 to 5)", opts),
        labeled("The right answer", sel),
        labeled("Reply when they get it right", input(q.yes, "Correct! 💗", 200, v => q.yes = v)),
        labeled("Reply when they miss", input(q.no, "Not quite… 💗", 200, v => q.no = v)));
      box.append(item);
    });
  }

  function renderRows(boxId, list, min, cols) {
    const box = $(boxId);
    box.innerHTML = "";
    list.forEach((row, i) => {
      const item = document.createElement("div");
      item.className = "item row-item";
      cols.forEach(c => {
        let el;
        if (c.date) {
          el = Object.assign(document.createElement("input"), { type: "date", value: row[c.k] || "", className: c.cls || "" });
          el.addEventListener("input", () => { row[c.k] = el.value; changed(); });
        } else el = input(row[c.k], c.ph, c.max, v => row[c.k] = v, c.cls || "");
        el.setAttribute("aria-label", c.label);
        item.append(el);
      });
      item.append(removeBtn(list, i, min));
      box.append(item);
    });
  }

  // ---------- photo spots: one row per spot (thumbnail, Choose, caption) ----------
  const thumb = (url) => {
    const box = Object.assign(document.createElement("span"), { className: "thumb" });
    const show = u => {
      box.replaceChildren();
      box.className = "thumb";
      if (!u) return;
      if (!isUpload(u)) return;
      const img = Object.assign(document.createElement("img"), { src: u, alt: "" });
      img.addEventListener("error", () => { box.classList.add("bad"); box.replaceChildren("?"); box.title = "This photo didn't load. Choose it again."; });
      box.title = "";
      box.append(img);
    };
    show(url);
    return { box, show };
  };
  const rowUI = new WeakMap();   // photo → its row's controls, so uploads can update the right row
  // ---------- photos from the phone's gallery: shrink, then upload to the site (dwmp/worker.js) ----------
  const API = new URL("/api/photo", location.href).href;
  let uploadsOn = false;   // true once the site answers that uploads work here
  async function checkUploads() {
    try {
      if (!/^https?:$/.test(location.protocol)) throw 0;
      const r = await fetch(API, { cache: "no-store" });
      uploadsOn = r.ok && (await r.json()).ok === true;
    } catch { uploadsOn = false; }
    document.documentElement.classList.toggle("uploads-on", uploadsOn);
    $$("[data-upload-note]").forEach(el => { el.hidden = uploadsOn; });
    Object.keys(PHOTO_SLOTS).forEach(renderPhotos);   // switch the Choose buttons on or off
  }
  // Longest side 1600 px, JPEG: a few hundred KB instead of several MB
  async function shrink(file) {
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch {
      src = await new Promise((ok, fail) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => fail(new Error("unreadable"));
        img.src = URL.createObjectURL(file);
      });
    }
    const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
    const k = Math.min(1, 1600 / Math.max(w, h));
    const cv = Object.assign(document.createElement("canvas"), { width: Math.round(w * k), height: Math.round(h * k) });
    cv.getContext("2d").drawImage(src, 0, 0, cv.width, cv.height);
    return new Promise((ok, fail) => cv.toBlob(b => (b ? ok(b) : fail(new Error("unreadable"))), "image/jpeg", 0.85));
  }
  // Uploads one file into photo p; ui = the row's { thumb, pick, clear, note } so it can show progress
  async function uploadInto(p, file, ui) {
    ui.pick.disabled = true;
    ui.thumb.box.classList.add("busy");
    ui.note.textContent = "Uploading…";
    try {
      const blob = await shrink(file).catch(() => { throw new Error("This photo can't be opened here. Try a JPEG or PNG."); });
      const r = await fetch(API, { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.url) throw new Error(res.error || "The upload didn't work. Try again.");
      p.u = res.url;
      ui.thumb.show(res.url);
      if (ui.clear) ui.clear.hidden = false;
      ui.note.textContent = "";
      countPhotos(ui.key);
      changed();
    } catch (e) {
      ui.note.textContent = e.message || "The upload didn't work. Try again.";
    } finally {
      ui.pick.disabled = false;
      ui.thumb.box.classList.remove("busy");
    }
  }
  const filePicker = (multiple, onFiles) => {
    const f = Object.assign(document.createElement("input"), { type: "file", accept: "image/*", multiple, hidden: true });
    f.addEventListener("change", () => { const files = [...f.files]; f.value = ""; if (files.length) onFiles(files); });
    document.body.append(f);
    return f;
  };

  // One shared picker for the single-photo "Choose" buttons; pickTarget says which spot asked
  let pickTarget = null;
  const singlePicker = filePicker(false, ([file]) => { if (pickTarget) uploadInto(pickTarget.p, file, pickTarget.ui); });

  function renderPhotos(key) {
    const box = $(`#photos-${key}`), list = data.gallery[key], fixed = key !== "pile";
    box.innerHTML = "";
    list.forEach((p, i) => {
      const row = Object.assign(document.createElement("div"), { className: "photo-row" });
      const num = Object.assign(document.createElement("span"), { className: "slot-no", textContent: i + 1 });
      const t = thumb(isUpload(p.u.trim()) ? p.u.trim() : "");
      const cap = Object.assign(document.createElement("input"), { type: "text", value: p.c, placeholder: "Pick or type a caption", maxLength: 60, className: "cap" });
      cap.setAttribute("list", `caps-${key}`);   // suggestions from CAPTIONS
      cap.setAttribute("aria-label", `${PHOTO_NAMES[key]} ${i + 1}: caption`);
      cap.addEventListener("input", () => { p.c = cap.value; changed(); });
      // "Choose" opens the phone's gallery; picking again replaces the photo
      const pick = Object.assign(document.createElement("button"), { type: "button", className: "pick", textContent: "🖼️ Choose" });
      pick.setAttribute("aria-label", `${PHOTO_NAMES[key]} ${i + 1}: choose a photo from your gallery`);
      pick.disabled = !uploadsOn;
      const note = Object.assign(document.createElement("span"), { className: "up-note" });
      note.setAttribute("aria-live", "polite");
      // × : the camera roll drops the row; the other sections empty the spot (a sample picture shows again)
      const clear = Object.assign(document.createElement("button"), { type: "button", className: "remove", textContent: "×" });
      clear.title = fixed ? "Remove this photo (a sample picture shows instead)" : "Remove this photo";
      clear.setAttribute("aria-label", `${PHOTO_NAMES[key]} ${i + 1}: remove photo`);
      clear.hidden = fixed && !isUpload(p.u.trim());
      clear.addEventListener("click", () => {
        if (fixed) { p.u = ""; t.show(""); clear.hidden = true; countPhotos(key); }
        else { list.splice(i, 1); renderPhotos(key); }
        changed();
      });
      const ui = { thumb: t, pick, clear, note, key };
      rowUI.set(p, ui);
      pick.addEventListener("click", () => { pickTarget = { p, ui }; singlePicker.click(); });
      row.append(num, t.box, pick, cap, clear, note);
      box.append(row);
    });
    if (!fixed) $("#addPileGallery").disabled = !uploadsOn || list.length >= PHOTO_SLOTS.pile;
    countPhotos(key);
  }
  function countPhotos(key) {
    const list = data.gallery[key], have = list.filter(p => goodUrl(p.u.trim())).length;
    const el = $(`#count-${key}`);
    if (key === "pile") el.textContent = have ? `${have} of up to 20 photos added.` : "No photos yet, so it shows the sample pictures.";
    else el.textContent = have === list.length ? `All ${have} added. 💗` : `${have} of ${list.length} added · ${list.length - have === 1 ? "the empty spot shows a sample picture" : `the ${list.length - have} empty spots show sample pictures`}.`;
  }
  // Camera roll: pick several photos at once; each gets its own row and uploads one after another
  const pilePicker = filePicker(true, async files => {
    const room = PHOTO_SLOTS.pile - data.gallery.pile.length;
    const take = files.slice(0, room);
    const added = take.map(() => ({ u: "", c: "" }));
    data.gallery.pile.push(...added);
    renderPhotos("pile");
    for (let i = 0; i < take.length; i++) await uploadInto(added[i], take[i], rowUI.get(added[i]));
    if (files.length > room) $("#count-pile").textContent += ` (${files.length - room} left out: the camera roll holds 20.)`;
  });
  $("#addPileGallery").addEventListener("click", () => pilePicker.click());

  function renderPickups() {
    const box = $("#pickupList");
    box.innerHTML = "";
    for (let i = 0; i < 3; i++) {
      const el = input(data.pickup[i], `Pickup line ${i + 1}`, 160, v => { data.pickup[i] = v; });
      el.setAttribute("aria-label", `Pickup line ${i + 1}`);
      box.append(el);
    }
  }

  function renderLists() {
    renderQuiz();
    renderRows("#activityList", data.activities, 2, [
      { k: "emo", ph: "☕", max: 8, cls: "emo", label: "Emoji" },
      { k: "t", ph: "Coffee", max: 30, label: "Title" },
      { k: "s", ph: "Cozy & classic", max: 40, label: "Short line" },
      { k: "note", ph: "Your reply when they pick it", max: 160, cls: "wide", label: "Your reply" }
    ]);
    renderRows("#dateList", data.dates, 1, [
      { k: "emo", ph: "✨", max: 8, cls: "emo", label: "Emoji" },
      { k: "d", date: true, label: "Day" },
      { k: "s", ph: "e.g. Saturday", max: 40, label: "Label" }
    ]);
    renderRows("#reasonList", data.reasons, 1, [
      { k: "front", ph: "😄", max: 8, cls: "emo", label: "Emoji" },
      { k: "back", ph: "Your laugh. It's my favorite sound.", max: 200, cls: "wide", label: "Reason" }
    ]);
    renderPickups();
    Object.keys(PHOTO_SLOTS).forEach(renderPhotos);
    $$("[data-add]").forEach(b => { b.disabled = data[b.dataset.add].length >= LIMITS[b.dataset.add]; });
  }

  const blank = {
    quiz: () => ({ q: "", options: ["", ""], answer: "any", yes: "", no: "" }),
    activities: () => ({ emo: "💗", t: "", s: "", note: "" }),
    dates: () => ({ d: "", emo: "📅", s: "" }),
    reasons: () => ({ front: "💗", back: "" })
  };
  $$("[data-add]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.add;
    if (data[k].length >= LIMITS[k]) return;
    data[k].push(blank[k]());
    renderLists();
    changed();
  }));

  // ---------- checks and the link ----------
  // Everything that's missing or wrong: { text, at: the field to jump to, soft: true = only a note, the link still works }
  function problems() {
    const p = [];
    const add = (text, at, soft = false) => p.push({ text, at, soft });
    if (!data.me.trim()) add("Add your name (part 1)", '[data-k="me"]');
    const word = normalizeName(data.word || "").replace(/ /g, "");
    if (!word && !loadedLock) add("Add their secret word (part 1)", '[data-k="word"]');
    else if (word && word.length < 2) add("The secret word needs at least 2 letters (part 1)", '[data-k="word"]');
    const qi = data.quiz.findIndex(q => q.q.trim() && q.options.filter(o => o.trim()).length < 2);
    if (qi >= 0) add(`Quiz question ${qi + 1} needs at least 2 answer options (part 2)`, `#quizList .quiz-item:nth-child(${qi + 1}) textarea`);
    if (data.activities.filter(a => a.t.trim()).length < 2) add("Add at least 2 date ideas with a title (part 3)", "#activityList");
    if (!data.dates.some(d => d.d)) add("Pick at least one day (part 4)", '#dateList input[type="date"]');
    const today = new Date().toISOString().slice(0, 10);
    const past = data.dates.findIndex(d => d.d && d.d < today);
    if (past >= 0) add("One of the days is in the past (part 4)", `#dateList .row-item:nth-child(${past + 1}) input[type="date"]`);
    for (const [k, name] of [["doorKnock", "first door"], ["lastKnock", "last door"]]) {
      const kk = data[k] || {};
      if (data.show[k === "doorKnock" ? "door" : "lastDoor"] !== false && !!(kk.who || "").trim() !== !!(kk.punch || "").trim())
        add(`Fill in both parts of the ${name}'s knock-knock joke, or leave both empty (part 6)`, `[data-k="${k}.${(kk.who || "").trim() ? "punch" : "who"}"]`);
    }
    return p;
  }

  // Scroll to a field, put the cursor in it and make it blink once
  function jumpTo(selector) {
    const el = $(selector);
    if (!el) return;
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    const field = el.matches("input, textarea, select") ? el : $("input, textarea, select", el);
    if (field) field.focus({ preventScroll: true });
    el.classList.remove("attention");
    void el.offsetWidth;
    el.classList.add("attention");
  }
  const firstBlocking = () => problems().find(x => !x.soft);

  // What goes into the link: no secret word, empty rows dropped
  function payload() {
    const word = (data.word || "").trim();
    const t = s => (s || "").trim();
    return {
      v: 1,
      me: t(data.me), nick: t(data.nick), question: t(data.question),
      lock: word ? NameLock.make(word) : loadedLock,
      quiz: data.quiz.filter(q => t(q.q)).map(q => ({ q: t(q.q), options: q.options.map(t).filter(Boolean), answer: q.answer, yes: t(q.yes), no: t(q.no) })),
      activities: data.activities.filter(a => t(a.t)).map(a => ({ emo: t(a.emo), t: t(a.t), s: t(a.s), note: t(a.note) })),
      dates: data.dates.filter(d => d.d).map(d => ({ d: d.d, emo: t(d.emo), s: t(d.s) })),
      pickup: data.pickup.map(t).filter(Boolean),
      roomTitle: t(data.roomTitle), roomIntro: t(data.roomIntro), notice: data.notice,
      hide: ROOM_PARTS.map(([k]) => k).filter(k => data.show[k] === false),
      letter: data.letter, dateNote: t(data.dateNote), meNote: t(data.meNote),
      reasons: data.reasons.filter(r => t(r.back)).map(r => ({ front: t(r.front), back: t(r.back) })),
      prankReveal: t(data.prankReveal),
      doorKnock: { who: t(data.doorKnock && data.doorKnock.who), punch: t(data.doorKnock && data.doorKnock.punch) },
      lastKnock: { who: t(data.lastKnock && data.lastKnock.who), punch: t(data.lastKnock && data.lastKnock.punch) },
      door: data.door, lastDoor: data.lastDoor, terms: data.terms,
      music: data.music !== false,
      gallery: galleryPayload()
    };
  }

  let linkUrl = "", stamp = 0;
  async function updateLink() {
    const mine = ++stamp;
    const p = problems();
    const blocking = p.filter(x => !x.soft);
    // Each problem is a button that jumps to its field
    $("#problems").replaceChildren(...p.map(x => {
      const li = document.createElement("li");
      li.className = x.soft ? "soft" : "";
      const b = Object.assign(document.createElement("button"), { type: "button", className: "jump", textContent: x.text + " →" });
      b.addEventListener("click", () => jumpTo(x.at));
      li.append(b);
      return li;
    }));
    $("#linkWait").hidden = !blocking.length;
    if (blocking.length) { $("#linkBox").hidden = true; linkUrl = ""; return; }
    const code = await LinkData.encode(payload());
    if (mine !== stamp) return;   // a newer edit already started
    const base = new URL(main.dataset.booking, location.href);
    base.hash = "c=" + code;
    linkUrl = base.href;
    $("#linkOut").value = linkUrl;
    const preview = new URL(linkUrl);
    preview.search = "?reset=1";
    $("#previewBtn").href = preview.href;
    $("#linkInfo").textContent = `${linkUrl.length.toLocaleString()} characters. ${linkUrl.length > 6000 ? "That's long; some apps may cut it. Shorter texts make a shorter link." : "Fits fine in any chat app."}`;
    $("#linkBox").hidden = false;
  }

  // ---------- saving the draft ----------
  let timer = 0;
  function changed() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { localStorage.setItem(DRAFT, JSON.stringify({ data, loadedLock })); } catch {}
      updateLink();
    }, 250);
  }
  function restoreDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT));
      if (d && d.data && d.data.v === 1) {
        data = { ...defaults(), ...d.data };
        data.gallery = normGallery(d.data.gallery || (d.data.photos ? { wall: d.data.photos, pile: d.data.photos } : null));
        delete data.photos;
        loadedLock = d.loadedLock || null;
      }
    } catch {}
  }

  // ---------- loading an existing link to edit it ----------
  async function loadFrom(url) {
    const code = LinkData.fromHash(url.includes("#") ? url.slice(url.indexOf("#")) : "");
    if (!code) throw new Error("no data in link");
    const c = await LinkData.decode(code);
    const d = defaults();
    data = {
      ...d, ...c, word: "",
      quiz: (c.quiz || d.quiz).map(q => ({ q: q.q || "", options: q.options || [], answer: q.answer ?? "any", yes: q.yes || "", no: q.no || "" })),
      pickup: [...(c.pickup || []), "", "", ""].slice(0, 3),
      show: Object.fromEntries(ROOM_PARTS.map(([k]) => [k, !(c.hide || []).includes(k)])),
      doorKnock: c.doorKnock && c.doorKnock.who ? c.doorKnock : d.doorKnock,
      lastKnock: c.lastKnock && c.lastKnock.who ? c.lastKnock : d.lastKnock,
      gallery: galleryFrom(c)
    };
    delete data.lock;
    delete data.hide;
    delete data.photos;
    loadedLock = c.lock || null;
    fillSimple(); renderLists(); changed();
  }
  $("#loadBtn").addEventListener("click", async () => {
    const note = $("#loadNote");
    try { await loadFrom($("#loadUrl").value.trim()); note.textContent = "Loaded! Change what you like; a new link appears at the bottom. 💗"; }
    catch { note.textContent = "That doesn't look like a Date With Me, Please! link. Check that you copied all of it."; }
  });

  // ---------- Test it here: the page in a phone-sized frame ----------
  const tester = $("#tester"), frame = $("#testFrame");
  const testUrl = () => {
    const u = new URL(linkUrl);
    u.search = `?reset=1&preview=1&t=${Date.now()}`;   // t: a fresh load every time, even with the same link
    return u.href;
  };
  function openTester() {
    // Not ready yet: take them to the first thing that's missing instead
    if (!linkUrl) { const f = firstBlocking(); if (f) jumpTo(f.at); return; }
    const word = (data.word || "").trim();
    $("#testerWord").textContent = word ? `Secret word: ${word}` : "Secret word: the one from the link you loaded";
    frame.src = testUrl();
    tester.hidden = false;
    document.documentElement.classList.add("testing");
    $("#testClose").focus();
  }
  function closeTester() {
    tester.hidden = true;
    frame.src = "about:blank";   // stops the music and timers inside
    document.documentElement.classList.remove("testing");
    $("#testBtn").focus();
  }
  $("#testBtn").addEventListener("click", openTester);
  // "Get my link" in the header: straight to the first missing field when the link isn't ready
  $(".nav-cta").addEventListener("click", e => {
    const f = !linkUrl && firstBlocking();
    if (f) { e.preventDefault(); jumpTo(f.at); }
  });
  $("#testClose").addEventListener("click", closeTester);
  $("#testRestart").addEventListener("click", () => { frame.src = testUrl(); });
  $("#testRoom").addEventListener("click", () => { if (frame.contentWindow) frame.contentWindow.postMessage("dwmp:room", "*"); });
  tester.addEventListener("click", e => { if (e.target === tester) closeTester(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !tester.hidden) closeTester(); });

  // ---------- result buttons ----------
  $("#copyBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(linkUrl); }
    catch { $("#linkOut").select(); document.execCommand("copy"); }
    $("#copyNote").textContent = "Copied! Now send it… when you're brave enough. 😳";
  });
  if (navigator.share) {
    $("#shareBtn").hidden = false;
    $("#shareBtn").addEventListener("click", () => navigator.share({ title: "You have 1 new letter 💌", url: linkUrl }).catch(() => {}));
  }
  $("#linkOut").addEventListener("focus", e => e.target.select());
  let resetArmed = false;
  $("#resetBtn").addEventListener("click", () => {
    if (!resetArmed) { resetArmed = true; $("#resetBtn").textContent = "Tap again to clear everything"; setTimeout(() => { resetArmed = false; $("#resetBtn").textContent = "Start from scratch"; }, 4000); return; }
    try { localStorage.removeItem(DRAFT); } catch {}
    data = defaults(); loadedLock = null; resetArmed = false;
    $("#resetBtn").textContent = "Start from scratch";
    fillSimple(); renderLists(); updateLink();
  });

  // ---------- start ----------
  restoreDraft();
  fillSimple();
  renderLists();
  updateLink();
  checkUploads();
  // Opened as create/#c=… → load that link for editing
  if (LinkData.fromHash()) loadFrom(location.hash).then(() => { $("#loadNote").textContent = "Loaded the link from the address bar. 💗"; $(".load-link").open = true; }).catch(() => {});
})();
