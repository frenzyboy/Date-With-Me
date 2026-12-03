/* =========================================================
   HannahHome: her own place after she said yes (PLAN-HANNAH.md).
   After a saved yes, the page opens here instead of the secret room.
   Tiles (CONFIG.home.tiles): My ticket, Open when… (OpenWhen), Coupons, Write to {me} (WriteBack),
   Photos, Covers (Covers), Minigames (Minigames), Try the invitation again (a replay) and the
   Secret room (SecretRoom, unchanged); {me} also gets a 📬 Inbox (Inbox, owner only).
   Under the greeting: her visit chips, the note of the day and the lilies that grow with her visits.
   What she leaves (visits, coupons, notes, letters) is kept by Keepsake (js/core/keepsake.js).
   None of these screens are data-step sections, so Wizard.total doesn't change.

   Replay: the page reloads in "replay" mode (Progress.MODE) with its own saved
   progress (Progress.REPLAY), so her real yes, ticket and room stay as they are.
   The name gate is skipped in a replay; everything else plays from the envelope.
   Texts live in CONFIG.home.
   ========================================================= */
class HannahHome {
  constructor(app) {
    this.app = app;
    this.cfg = CONFIG.home;
    this.screens = ["#home", "#homeTicket", "#homePhotos", "#homeGames", "#homeGame", "#homeCovers",
      "#homeLetters", "#homeCoupons", "#homeWrite", "#homeInbox"].map(s => $(s));
    this.keep = new Keepsake();
    this.seen = new Set();
    this.mascot = new Mascot($("#bearHome"), "happy");
    this.lily = new LilyBouquet(app, $("#lilyBtn"), $("#lilyNote"), $("#lilyHint"));
    this.games = new Minigames(app, this);
    this.covers = new Covers(app, this);
    this.letters = new OpenWhen(this);
    this.coupons = new Coupons(this);
    this.write = new WriteBack(this);
    this.inbox = new Inbox(this);
    this.photosBuilt = false;
    this.buildTiles();

    // Her data arrived from the db (another phone) or the db went away: redraw what shows it
    this.keep.onChange(() => { if (!$("#home").hidden) this.visits(); });
    // {me}, on his own page: the 📬 Inbox tile (and #inbox opens it straight away)
    this.keep.ready.then(() => {
      if (!this.keep.isOwner) return;
      this.addTile(this.cfg.inbox.tile);
      if (location.hash === "#inbox") this.inbox.open();
    });

    $$(".js-home").forEach(b => { b.textContent = this.text(this.cfg.back); b.addEventListener("click", () => this.open()); });
    $("#homeBtn").textContent = this.text(this.cfg.homeButton);
    $("#homeBtn").addEventListener("click", () => this.open());
    $("#tkOpen").addEventListener("click", () => this.lightbox.open([{ src: $("#tkImg").src, caption: this.text(this.cfg.photos.ticketCaption), file: this.ticketFile(this.ticketExt) }], 0));
    $("#tkDl").addEventListener("click", () => this.downloadTicket());
    $("#tkFull").addEventListener("click", () => this.showRegistration());
    $$(".js-replay-home").forEach(b => { b.textContent = this.text(this.cfg.replay.home); b.addEventListener("click", () => this.leaveReplay()); });
    $("#replayAgain").textContent = this.text(this.cfg.replay.again);
    $("#replayAgain").addEventListener("click", () => this.startReplay());
    if (app.replay) {
      $("#replayBar").hidden = false;
      $("#replayBarText").textContent = this.text(this.cfg.replay.bar);
      $("#roomDoor").hidden = true;
      $("#replayEnd").hidden = false;
      $("#replayDone").textContent = this.text(this.cfg.replay.done);
    }
  }

  get lightbox() { return this.app.room.gallery.lightbox; }

  // Texts: everything the secret room fills in ({her}, {me}, {bear}, {activity}, …) plus {ticket}
  text(s) { return this.app.room.text(s).replaceAll("{ticket}", this.app.state.ticketNo || "#LOVE"); }

  // The home screen is there once she has really said yes (not during a replay)
  available() { return this.app.answered && !this.app.replay; }

  // ---------- screens
  hideAll() {
    if (this.covers) this.covers.stop();   // a cover playing stops when she leaves its screen
    $$("section[data-step]").forEach(s => s.hidden = true);
    $("#saveRow").hidden = true;
    this.screens.forEach(s => s.hidden = true);
  }

  show(sec) {
    if (this.app.room.isOpen) this.app.room.leave();
    this.hideAll();
    this.app.buddy.enter(sec.id === "home" ? "home" : sec.id);
    sec.hidden = false;
    restart(sec, "enter");
    $("#stepLabel").textContent = this.text(this.cfg.label);
    $("#stepStatus").textContent = this.text(this.cfg.status);
    $("#fill").style.width = "100%";
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    const h = $("h1, h2", sec);
    if (h) h.focus({ preventScroll: true });
    const parts = [...sec.children];
    if (this.seen.has(sec)) this.app.pacer.show(parts);
    else { this.seen.add(sec); this.app.pacer.reveal(parts); }
  }

  open() {
    // From now on only the room visit is saved: games and replays can't change her booking
    if (!this.app.frozen) this.app.frozen = this.app.collect();
    this.games.leave();
    const set = (id, s) => { $(id).textContent = this.text(s); };
    set("#homeEyebrow", this.cfg.eyebrow);
    set("#homeTitle", this.cfg.title);
    set("#homeIntro", this.cfg.intro);
    set("#lilyTitle", this.cfg.lily.title);
    LilyBouquet.petals($("#home"));
    $$("#homeTiles .tile").forEach(b => {
      $(".t", b).textContent = this.text(b.tile.t);
      $(".s", b).textContent = this.text(b.tile.s);
    });
    // One visit per page load (Keepsake counts each day once)
    if (!this.visited) { this.visited = true; this.newDay = this.keep.visit(); }
    this.daily();
    this.visits();
    this.show($("#home"));
    this.lily.enter(this.keep.stats().visits, this.newDay);
    this.app.progress.save();
  }

  // The chips under the greeting: streak, visit days, lilies
  visits() {
    const { visits, streak } = this.keep.stats(), S = this.cfg.streak;
    const n = Math.min(Math.max(visits, 1), LilyBouquet.COUNT);
    const chips = [
      streak > 1 ? S.row.replace("{streak}", streak) : null,
      S.visits.replace("{visits}", Math.max(visits, 1)),
      S.lilies.replace("{n}", n)
    ].filter(Boolean);
    $("#homeStreak").replaceChildren(...chips.map(c => Object.assign(document.createElement("span"), { className: "chip", textContent: this.text(c) })));
    if (this.lily.started) this.lily.grow(n);
  }

  // The note of the day: a different one each day, going round the list
  daily() {
    const D = this.cfg.daily, today = Keepsake.today();
    $("#dailyTitle").textContent = this.text(D.title);
    $("#dailyDate").textContent = fmtDate(today, { weekday: "long", month: "long", day: "numeric" });
    $("#dailyNote").textContent = this.text(D.notes[Keepsake.dayNo(today) % D.notes.length]);
  }

  buildTiles() {
    this.go = {
      ticket: () => this.openTicket(),
      letters: () => this.letters.open(),
      coupons: () => this.coupons.open(),
      write: () => this.write.open(),
      replay: () => this.startReplay(),
      photos: () => this.openPhotos(),
      games: () => this.games.openList(),
      covers: () => this.covers.open(),
      room: () => this.app.room.open(),
      inbox: () => this.inbox.open()
    };
    this.cfg.tiles.forEach(t => this.addTile(t));
  }

  addTile(t) {
    if (!this.go[t.id] || $(`#homeTiles .tile-${t.id}`)) return;
    if (this.cfg[t.id] && this.cfg[t.id].enabled === false) return;   // a feature turned off in CONFIG.home
    const b = Object.assign(document.createElement("button"), { type: "button", className: `tile home-tile tile-${t.id}` });
    b.innerHTML = `<span class="emo" aria-hidden="true"></span><span class="t"></span><span class="s"></span>`;
    b.tile = t;
    $(".emo", b).textContent = t.emo;
    $(".t", b).textContent = this.text(t.t);
    $(".s", b).textContent = this.text(t.s);
    b.addEventListener("click", () => this.go[t.id]());
    $("#homeTiles").appendChild(b);
  }

  // ---------- my ticket: the ticket image as it is, or the one the page draws if the file is missing
  openTicket() {
    const T = this.cfg.ticket, { state } = this.app;
    const set = (id, s) => { $(id).textContent = this.text(s); };
    set("#tkEyebrow", "Booking confirmed · Ticket {ticket}");
    set("#tkTitle", T.title);
    set("#tkHint", T.hint);
    set("#tkDl", T.download);
    set("#tkFull", T.full);
    const facts = [
      ["Activity", "{activity}"],
      ["Date", fmtDate(state.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })],
      ["Time", `${state.slot.emo} ${state.slot.t}`]
    ];
    $("#tkFacts").replaceChildren(...facts.flatMap(([k, v]) => [
      Object.assign(document.createElement("dt"), { textContent: k }),
      Object.assign(document.createElement("dd"), { textContent: this.text(v) })
    ]));
    this.loadTicketImage();
    this.show($("#homeTicket"));
  }

  loadTicketImage() {
    const img = $("#tkImg");
    if (img.dataset.loaded) return;
    img.dataset.loaded = "1";
    this.ticketExt = (this.cfg.ticket.image.match(/\.(\w+)$/) || [, "webp"])[1];
    img.onerror = async () => {
      img.onerror = null;
      const blob = await this.renderedTicket();
      if (blob) { img.src = URL.createObjectURL(blob); this.ticketExt = "png"; this.usingRendered = true; }
    };
    img.src = encodeURI(this.cfg.ticket.image);
  }

  renderedTicket() { return this.app.ticketBlob || (this.app.ticketBlob = this.app.ticket.render()); }
  ticketFile(ext) { return `Temporary-Date-Ticket-${fileSafe(this.app.fullName())}.${ext}`; }

  async downloadTicket() {
    const img = $("#tkImg"), status = $("#tkStatus");
    let blob = null, ext = this.ticketExt;
    if (!this.usingRendered && location.protocol !== "file:") {
      try { const r = await fetch(img.src); if (r.ok) blob = await r.blob(); } catch {}
    }
    if (!blob) { blob = await this.renderedTicket(); ext = "png"; }
    this.app.downloads.save(() => blob, this.ticketFile(ext), status, this.text(this.cfg.ticket.saved));
  }

  // The old ticket page (with the lyric portrait downloads)
  showRegistration() {
    this.hideAll();
    const ticket = this.app.wizard.total + 1, seen = this.app.wizard.visited.has(ticket);
    this.app.wizard.go(ticket);
    if (seen) { $("#saveRow").hidden = false; $("#saveRow").classList.remove("pre"); }
    $("#roomBtn").hidden = false;
  }

  // ---------- photos: the ticket and every batch from the room, without the letter and doors
  openPhotos() {
    const P = this.cfg.photos;
    $("#phTitle").textContent = this.text(P.title);
    $("#phHint").textContent = this.text(P.hint);
    if (!this.photosBuilt) { this.buildPhotos(); this.photosBuilt = true; }
    this.show($("#homePhotos"));
  }

  buildPhotos() {
    const G = CONFIG.room.gallery || {}, P = this.cfg.photos;
    const sections = [{ title: P.ticket, photos: [{ src: this.cfg.ticket.image, caption: P.ticketCaption, ticket: true }] }];
    [G.wall, G.instant, G.outfits].forEach(c => { if (c && c.photos && c.photos.length) sections.push(c); });
    if (G.scratch && G.scratch.photo) sections.push({ title: G.scratch.title, photos: [G.scratch.photo] });

    const box = $("#phSections");
    sections.forEach(sec => {
      const list = sec.photos.map(p => ({
        src: encodeURI(p.src), caption: this.text(p.caption || ""),
        file: p.ticket ? this.ticketFile((p.src.match(/\.(\w+)$/) || [, "webp"])[1]) : undefined
      }));
      const art = Object.assign(document.createElement("article"), { className: "ph-section" + (sec.photos[0].ticket ? " ph-ticket" : "") });
      art.appendChild(Object.assign(document.createElement("span"), { className: "label", textContent: this.text(sec.title || "") }));
      const grid = Object.assign(document.createElement("div"), { className: "ph-grid" });
      list.forEach((p, i) => {
        const b = Object.assign(document.createElement("button"), { type: "button", className: "ph-thumb" });
        b.setAttribute("aria-label", `Open photo: ${p.caption || i + 1}`);
        const img = Object.assign(document.createElement("img"), { src: p.src, alt: p.caption, loading: "lazy", decoding: "async", draggable: false });
        // No ticket file: show the drawn ticket instead
        if (sec.photos[0].ticket) img.onerror = async () => {
          img.onerror = null;
          const blob = await this.renderedTicket();
          if (blob) { p.src = img.src = URL.createObjectURL(blob); p.file = this.ticketFile("png"); }
        };
        b.appendChild(img);
        b.addEventListener("click", () => this.lightbox.open(list, i));
        grid.appendChild(b);
      });
      art.appendChild(grid);
      box.appendChild(art);
    });
  }

  // ---------- replay: reload with its own progress, and come back home afterwards
  startReplay() {
    this.app.progress.save();
    Progress.remove(Progress.REPLAY);
    Progress.write(Progress.MODE, "replay");
    this.app.progress.enabled = false;
    location.reload();
  }

  leaveReplay() {
    this.app.progress.enabled = false;   // so the save on page unload doesn't write the replay back
    Progress.remove(Progress.REPLAY);
    Progress.remove(Progress.MODE);
    location.reload();
  }
}
