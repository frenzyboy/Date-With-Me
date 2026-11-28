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
    letter: [...CONFIG.room.letter],   // the layout signs it with "{me} 💌" by itself
    meNote: CONFIG.room.meNote,
    reasons: CONFIG.room.reasons.map(r => ({ front: r.front, back: r.back })),
    door: [...CONFIG.room.door.message],
    lastDoor: [...CONFIG.room.lastDoor.message],
    terms: [...CONFIG.terms],
    music: true,
    photos: []
  });

  let data = defaults();
  let loadedLock = null;   // secret word hashes from a loaded link (the word itself is unknown)

  // ---------- simple fields (data-k) ----------
  const split = (v, how) => how === "para"
    ? v.split(/\n\s*\n/).map(s => s.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean)
    : v.split("\n").map(s => s.trim()).filter(Boolean);
  const join = (v, how) => (v || []).join(how === "para" ? "\n\n" : "\n");

  function fillSimple() {
    $$("[data-k]").forEach(el => {
      const k = el.dataset.k;
      if (el.type === "checkbox") el.checked = data[k] !== false;
      else if (el.dataset.split) el.value = join(data[k], el.dataset.split);
      else el.value = data[k] || "";
    });
    $("#keepWord").hidden = !loadedLock;
  }
  $$("[data-k]").forEach(el => el.addEventListener("input", () => {
    const k = el.dataset.k;
    data[k] = el.type === "checkbox" ? el.checked : el.dataset.split ? split(el.value, el.dataset.split) : el.value;
    changed();
  }));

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
  function problems() {
    const p = [];
    if (!data.me.trim()) p.push("Add your name (part 1).");
    const word = normalizeName(data.word || "").replace(/ /g, "");
    if (!word && !loadedLock) p.push("Add their secret word (part 1).");
    else if (word && word.length < 2) p.push("The secret word needs at least 2 letters (only letters count).");
    if (data.quiz.some(q => q.q.trim() && q.options.filter(o => o.trim()).length < 2)) p.push("Each quiz question needs at least 2 answer options (part 2).");
    if (data.activities.filter(a => a.t.trim()).length < 2) p.push("Add at least 2 date ideas with a title (part 3).");
    if (!data.dates.some(d => d.d)) p.push("Pick at least one day (part 4).");
    const today = new Date().toISOString().slice(0, 10);
    if (data.dates.some(d => d.d && d.d < today)) p.push("One of the days is in the past (part 4).");
    if ((data.photos || []).some(u => !/^https:\/\/[^\s"'()]+$/i.test(u))) p.push("Photo links must start with https:// (part 8). Others are skipped.");
    return p;
  }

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
      letter: data.letter, meNote: t(data.meNote),
      reasons: data.reasons.filter(r => t(r.back)).map(r => ({ front: t(r.front), back: t(r.back) })),
      door: data.door, lastDoor: data.lastDoor, terms: data.terms,
      music: data.music !== false,
      photos: (data.photos || []).filter(u => /^https:\/\/[^\s"'()]+$/i.test(u))
    };
  }

  let linkUrl = "", stamp = 0;
  async function updateLink() {
    const mine = ++stamp;
    const p = problems();
    const blocking = p.filter(x => !/skipped/.test(x));
    $("#problems").replaceChildren(...p.map(x => Object.assign(document.createElement("li"), { textContent: x })));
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
      if (d && d.data && d.data.v === 1) { data = { ...defaults(), ...d.data }; loadedLock = d.loadedLock || null; }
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
      pickup: [...(c.pickup || []), "", "", ""].slice(0, 3)
    };
    delete data.lock;
    loadedLock = c.lock || null;
    fillSimple(); renderLists(); changed();
  }
  $("#loadBtn").addEventListener("click", async () => {
    const note = $("#loadNote");
    try { await loadFrom($("#loadUrl").value.trim()); note.textContent = "Loaded! Change what you like; a new link appears at the bottom. 💗"; }
    catch { note.textContent = "That doesn't look like a Date With Me, Please! link. Check that you copied all of it."; }
  });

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
  // Opened as create/#c=… → load that link for editing
  if (LinkData.fromHash()) loadFrom(location.hash).then(() => { $("#loadNote").textContent = "Loaded the link from the address bar. 💗"; $(".load-link").open = true; }).catch(() => {});
})();
