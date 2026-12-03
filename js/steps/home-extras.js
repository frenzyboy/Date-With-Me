/* =========================================================
   Her home screen, the extras (PLAN-HANNAH.md, step 10). Texts in CONFIG.home.
     OpenWhen   "Open when…" letters: sealed envelopes, each opening into a letter from {me}
     Coupons    coupons she can use; each use is stamped, saved (Keepsake) and can be sent on WhatsApp
     WriteBack  "Write to {me}": her notes, saved for him (db) or sent on WhatsApp
     Inbox      📬 for {me} only (the artifact's owner): her visits, notes, coupons and letters
   Everything she does is kept by Keepsake (js/core/keepsake.js). Each class gets the home
   screen (HannahHome) for its text(), show() and the shared Keepsake.
   ========================================================= */

// A small element builder: el("p", { className: "x" }, "text", child…). Text always goes in as text.
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  kids.flat().forEach(k => k != null && e.append(k));
  return e;
};

// WhatsApp link to {me} (CONFIG.share.whatsapp: his number, or "" to let her pick the chat).
// A plain link: it opens outside the page, which also works inside claude.ai.
const waLink = text => {
  const num = String((CONFIG.share && CONFIG.share.whatsapp) || "").replace(/\D/g, "");
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
};
const waAnchor = (label, text, cls = "btn ghost") =>
  el("a", { className: cls, href: waLink(text), target: "_blank", rel: "noopener", textContent: label });

const shortDate = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const longStamp = iso => new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// ---------- "Open when…" letters
class OpenWhen {
  constructor(home) {
    this.home = home;
    this.cfg = CONFIG.home.letters;
    this.built = false;
    $("#olClose").addEventListener("click", () => this.fold());
  }

  open() {
    const t = s => this.home.text(s);
    $("#olTitle").textContent = t(this.cfg.title);
    $("#olHint").textContent = t(this.cfg.hint);
    $("#olClose").textContent = t(this.cfg.close);
    if (!this.built) this.build();
    this.refresh();
    this.fold(true);
    this.home.show($("#homeLetters"));
  }

  build() {
    this.built = true;
    const grid = $("#olGrid");
    this.cfg.list.forEach(L => {
      const b = el("button", { type: "button", className: "ol-env" },
        el("span", { className: "ol-flap" }),
        el("span", { className: "ol-seal", textContent: L.emo }),
        el("span", { className: "ol-when" }, el("small", { textContent: "Open when…" }), el("b", { textContent: this.home.text(L.when) })),
        el("span", { className: "ol-done" }));
      b.dataset.id = L.id;
      b.addEventListener("click", () => this.read(L, b));
      grid.appendChild(b);
    });
  }

  refresh() {
    $$("#olGrid .ol-env").forEach(b => {
      const done = this.home.keep.wasOpened(b.dataset.id);
      b.classList.toggle("is-open", done);
      $(".ol-done", b).textContent = done ? `✓ ${this.home.text(this.cfg.opened)}` : "";
    });
  }

  async read(L, btn) {
    const t = s => this.home.text(s);
    restart(btn, "opening");
    this.home.app.sfx.pop();
    await this.home.app.pacer.wait(reduceMotion ? 0 : 450);
    this.home.keep.open(L.id);
    this.refresh();
    $("#olWhen").textContent = `Open when ${t(L.when)} ${L.emo}`;
    $("#olBody").replaceChildren(...L.text.map(p => el("p", { textContent: t(p) })));
    $("#olSign").textContent = t(this.cfg.sign);
    $("#olGrid").hidden = true;
    $("#olHint").hidden = true;
    $("#olLetter").hidden = false;
    restart($("#olLetter"), "unfold");
    $("#olLetter").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  fold(quiet) {
    $("#olLetter").hidden = true;
    $("#olGrid").hidden = false;
    $("#olHint").hidden = false;
    if (!quiet) $("#homeLetters").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }
}

// ---------- coupons
class Coupons {
  constructor(home) {
    this.home = home;
    this.cfg = CONFIG.home.coupons;
  }

  open() {
    const t = s => this.home.text(s);
    $("#cpTitle").textContent = t(this.cfg.title);
    $("#cpHint").textContent = t(this.cfg.hint);
    this.render();
    this.home.show($("#homeCoupons"));
  }

  render() {
    $("#cpList").replaceChildren(...this.cfg.list.map(c => this.card(c)));
  }

  card(c) {
    const t = s => this.home.text(s), keep = this.home.keep;
    const max = c.uses || 1, used = keep.uses(c.id), left = Math.max(0, max - used), last = keep.lastUse(c.id);
    const status = el("p", { className: "small cp-status", role: "status" });
    const actions = el("div", { className: "cp-actions" });
    const card = el("article", { className: `coupon${left ? "" : " is-used"}` },
      el("span", { className: "cp-emo", textContent: c.emo }),
      el("div", { className: "cp-text" },
        el("b", { textContent: t(c.t) }),
        el("span", { className: "small", textContent: t(c.s) }),
        max > 1 && left ? el("span", { className: "cp-left", textContent: t(this.cfg.left).replace("{n}", left) }) : null),
      actions, status);
    if (last && !left) card.appendChild(el("span", { className: "cp-stamp", textContent: t(this.cfg.stamp).replace("{day}", shortDate(last)) }));

    if (left) {
      let armed = false, timer = 0;
      const use = el("button", { type: "button", className: "btn cp-use", textContent: t(this.cfg.redeem) });
      use.addEventListener("click", () => {
        if (!armed) {
          armed = true;
          use.textContent = t(this.cfg.confirm);
          use.classList.add("armed");
          timer = setTimeout(() => { armed = false; use.textContent = t(this.cfg.redeem); use.classList.remove("armed"); }, 4000);
          return;
        }
        clearTimeout(timer);
        keep.redeem(c.id);
        this.home.app.sfx.thunk();
        this.home.app.confetti.burst(50);
        const fresh = this.card(c);
        card.replaceWith(fresh);
        restart(fresh, "stamped");
        $(".cp-status", fresh).textContent = t(keep.cloud ? this.cfg.doneCloud : this.cfg.doneLocal);
      });
      actions.appendChild(use);
    }
    // Once used: a link to tell {me} (the message is ready; she just presses send)
    if (used) actions.appendChild(waAnchor(t(this.cfg.tell), t(c.msg || c.t), "btn ghost cp-tell"));
    return card;
  }
}

// ---------- "Write to {me}"
class WriteBack {
  constructor(home) {
    this.home = home;
    this.cfg = CONFIG.home.write;
    this.text = $("#wbText");
    this.text.maxLength = Keepsake.MAX_TEXT;
    this.text.addEventListener("input", () => this.update());
    $("#wbSend").addEventListener("click", () => this.send());
    // Without the db the button is a WhatsApp link: save her copy as she taps it
    $("#wbWa").addEventListener("click", e => {
      const v = this.text.value.trim();
      if (!v) { e.preventDefault(); this.say(this.cfg.empty); this.text.focus(); return; }
      this.home.keep.addNote(v);
      this.text.value = "";
      this.update();
      this.list();
      this.say(this.cfg.sentWa);
    });
    home.keep.onChange(() => { if (!$("#homeWrite").hidden) { this.mode(); this.list(); } });
  }

  open() {
    const t = s => this.home.text(s);
    $("#wbTitle").textContent = t(this.cfg.title);
    $("#wbHint").textContent = t(this.cfg.hint);
    this.text.placeholder = t(this.cfg.placeholder);
    $("#wbMineTitle").textContent = t(this.cfg.mine);
    this.say("");
    this.mode();
    this.update();
    this.list();
    this.home.show($("#homeWrite"));
  }

  say(s) { $("#wbStatus").textContent = s ? this.home.text(s) : ""; }

  // Saving for {me} (db) or WhatsApp
  mode() {
    const t = s => this.home.text(s), cloud = this.home.keep.cloud;
    $("#wbSend").hidden = !cloud;
    $("#wbWa").className = cloud ? "wb-or" : "btn";
    $("#wbWa").textContent = t(cloud ? this.cfg.orWa : this.cfg.sendWa);
    $("#wbSend").textContent = t(this.cfg.send);
    $("#wbWhere").textContent = t(cloud ? this.cfg.cloud : this.cfg.local);
  }

  update() {
    const v = this.text.value;
    $("#wbCount").textContent = `${v.length} / ${Keepsake.MAX_TEXT}`;
    $("#wbWa").href = waLink(v.trim());
  }

  async send() {
    const v = this.text.value.trim();
    if (!v) { this.say(this.cfg.empty); this.text.focus(); return; }
    this.home.keep.addNote(v);
    await this.home.keep.writing;
    this.text.value = "";
    this.update();
    this.list();
    this.home.app.sfx.chime();
    this.say(this.home.keep.cloud ? this.cfg.sent : this.cfg.sentWa);
    this.mode();
  }

  list() {
    const notes = this.home.keep.notes();
    $("#wbList").replaceChildren(...(notes.length
      ? notes.map(n => el("li", { className: "wb-note" }, el("p", { textContent: n.text }), el("span", { className: "small", textContent: longStamp(n.at) })))
      : [el("li", { className: "small wb-none", textContent: this.home.text(this.cfg.none) })]));
  }
}

// ---------- 📬 Inbox, for {me} only
class Inbox {
  constructor(home) {
    this.home = home;
    this.cfg = CONFIG.home.inbox;
    this.unsub = null;
    this.docs = [];
  }

  open() {
    const t = s => this.home.text(s);
    $("#ibTitle").textContent = t(this.cfg.title);
    $("#ibHint").textContent = t(this.cfg.hint);
    this.home.show($("#homeInbox"));
    const keep = this.home.keep;
    if (!keep.db) { $("#ibStatus").textContent = t(this.cfg.offline); return; }
    if (this.unsub) return this.render();
    $("#ibStatus").textContent = t(this.cfg.loading);
    const timer = setTimeout(() => { if (!this.docs.length) $("#ibStatus").textContent = "Can't reach the saved data yet. It may show up in a moment."; }, 10000);
    // Subscribe once; snapshots only redraw
    this.unsub = keep.db.collection("visitors").onSnapshot(snap => {
      if (!snap.metadata.fromCache) clearTimeout(timer);
      this.docs = snap.docs;
      this.render();
    }, err => {
      clearTimeout(timer);
      $("#ibStatus").textContent = `Couldn't load the inbox (${err.code}).`;
    });
  }

  async render() {
    const t = s => this.home.text(s), keep = this.home.keep;
    const docs = this.docs.filter(d => d.exists);
    $("#ibStatus").textContent = docs.length ? "" : t(this.cfg.empty);
    let names = {};
    try { names = (await keep.user.profiles(docs.map(d => d.id))) || {}; } catch {}
    let myId = null;
    try { myId = await keep.user.id(); } catch {}
    const C = CONFIG.home;
    const coupon = id => (C.coupons.list.find(c => c.id === id) || { emo: "🎫", t: id });
    const letter = id => (C.letters.list.find(l => l.id === id) || { emo: "✉️", when: id });
    const cards = docs
      .sort((a, b) => ((a.data().lastSeen || "") < (b.data().lastSeen || "") ? 1 : -1))
      .map(d => {
        const v = d.data(), days = Array.isArray(v.days) ? v.days : [];
        const who = d.id === myId ? t(this.cfg.you) : ((names[d.id] && names[d.id].name) || t(this.cfg.someone));
        const nums = new Set(days.map(Keepsake.dayNo));
        let streak = 0;
        for (let n = Keepsake.dayNo(Keepsake.today()); nums.has(n); n--) streak++;
        const notes = (Array.isArray(v.notes) ? v.notes : []).slice().sort((a, b) => (a.at < b.at ? 1 : -1));
        const used = Object.entries(v.redeemed || {}).flatMap(([id, list]) => (Array.isArray(list) ? list : []).map(at => ({ id, at }))).sort((a, b) => (a.at < b.at ? 1 : -1));
        const opened = Object.entries(v.opened || {}).sort((a, b) => (a[1] < b[1] ? 1 : -1));
        const sec = (title, items) => items.length ? el("div", { className: "ib-sec" }, el("span", { className: "label", textContent: title }), el("ul", {}, items)) : null;
        return el("article", { className: "ib-card" },
          el("div", { className: "ib-head" },
            el("b", { textContent: who }),
            el("span", { className: "small", textContent: v.lastSeen ? `Last here ${longStamp(v.lastSeen)}` : "" })),
          el("div", { className: "ib-chips" },
            el("span", { className: "chip", textContent: `💗 ${days.length} day${days.length === 1 ? "" : "s"} visited` }),
            el("span", { className: "chip", textContent: `🔥 ${streak} in a row` }),
            el("span", { className: "chip", textContent: `🌸 ${Math.min(days.length, LilyBouquet.COUNT)}/7 lilies` })),
          sec(`Notes (${notes.length})`, notes.map(n => el("li", { className: "wb-note" }, el("p", { textContent: String(n.text || "") }), el("span", { className: "small", textContent: n.at ? longStamp(n.at) : "" })))),
          sec("Coupons used", used.map(u => { const c = coupon(u.id); return el("li", { textContent: `${c.emo} ${t(c.t)} · ${longStamp(u.at)}` }); })),
          sec("Letters opened", opened.map(([id, at]) => { const l = letter(id); return el("li", { textContent: `${l.emo} Open when ${t(l.when)} · ${longStamp(at)}` }); })));
      });
    $("#ibList").replaceChildren(...cards);
  }
}
