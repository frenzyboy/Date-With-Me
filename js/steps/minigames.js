/* =========================================================
   Minigames: the games list on her home screen, and one game at a time.
   The five games from the invitation are run on their own: their parts are
   moved from their step into #gmMount while the game is open, and put back when
   she leaves (the wizard isn't shown on the home screen, so nothing else needs them).
   Their results never reach her real booking: after the yes, Progress saves the
   frozen snapshot (see App.collect), so playing again can't change her ticket.
   Best scores are kept in Progress.GAMES, with a scoreboard: for every game the times played,
   the last result and (for games with a score) its top 5 with dates, in GAMES._stats.
   The three new games are in extra-games.js.
   Texts live in CONFIG.home.games.
   ========================================================= */
class Minigames {
  constructor(app, home) {
    this.app = app;
    this.home = home;
    this.cfg = CONFIG.home.games;
    this.best = Progress.read(Progress.GAMES) || {};
    this.stats = this.best._stats || (this.best._stats = {});
    this.mount = $("#gmMount");
    this.borrowed = [];
    this.cur = null;
    this.extra = {};     // the new games, built the first time they're opened
    this.adapters = this.makeAdapters();
    $("#gmBack").addEventListener("click", () => this.openList());
    $("#gmAgain").addEventListener("click", () => this.cur && this.cur.again && this.cur.again());
  }

  text(s) { return this.home.text(s); }
  info(id) { return this.cfg.list.find(g => g.id === id); }

  // ---------- best scores
  // how: "max" = higher is better, "min" = lower is better, "set" = always keep the latest
  record(id, value, how = "max") {
    const old = this.best[id];
    const better = old == null || how === "set" || (how === "max" ? value > old : value < old);
    if (better) this.best[id] = value;
    this.addStat(id, value, how);
    if (!Progress.write(Progress.GAMES, this.best) && id === "booth") {
      // A big photo didn't fit: keep it for now, save the rest without it
      const rest = { ...this.best }; delete rest.booth; Progress.write(Progress.GAMES, rest);
    }
    this.showBest(id);
    return better && old != null;
  }

  // Scoreboard: times played, and the top 5 for games that have a score (CONFIG: `score`)
  addStat(id, value, how) {
    const st = this.stats[id] || (this.stats[id] = { plays: 0, top: [] });
    st.plays++;
    st.at = Date.now();
    if (!this.info(id).score || how === "set") return;
    st.top.push({ v: value, at: st.at });
    st.top.sort((a, b) => (how === "min" ? a.v - b.v : b.v - a.v) || a.at - b.at);
    st.top = st.top.slice(0, 5);
  }

  // A score as text, e.g. "14 hearts" or "3.2s"
  scoreText(id, v) {
    return this.text(this.info(id).score).replace("{v}", id === "runaway" ? (v / 1000).toFixed(1) : v);
  }

  // Top 5 under the game's title. Catch the hearts also lists {me}'s own record to beat.
  showTop(id) {
    const box = $("#gmTop"), g = this.info(id), B = this.cfg.board;
    box.innerHTML = "";
    box.hidden = !g.score;
    if (!g.score) return;
    const rows = ((this.stats[id] || {}).top || []).map(r => ({ ...r, mine: true }));
    if (id === "heart" && CONFIG.game.myBest) {
      rows.push({ v: CONFIG.game.myBest, me: true });
      rows.sort((a, b) => b.v - a.v || (a.me ? 1 : -1));
    }
    box.appendChild(Object.assign(document.createElement("span"), { className: "label", textContent: this.text(B.top) }));
    if (!rows.some(r => r.mine)) {
      box.appendChild(Object.assign(document.createElement("p"), { className: "small", textContent: this.text(B.empty) }));
      if (!rows.length) return;
    }
    const ol = Object.assign(document.createElement("ol"), { className: "top-list" });
    const latest = Math.max(0, ...rows.filter(r => r.mine).map(r => r.at));
    rows.slice(0, 6).forEach((r, i) => {
      const li = document.createElement("li");
      if (r.me) li.className = "rival";
      else if (r.at === latest) li.className = "new";
      const medal = ["🥇", "🥈", "🥉"][i] || `${i + 1}.`;
      const who = r.me ? this.text(B.me) : new Date(r.at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      li.innerHTML = `<span class="medal"></span><b></b><span class="when"></span>`;
      $(".medal", li).textContent = medal;
      $("b", li).textContent = this.scoreText(id, r.v);
      $(".when", li).textContent = who;
      ol.appendChild(li);
    });
    box.appendChild(ol);
  }

  // The scoreboard on the games list: every game, its best and how often it was played
  showBoard() {
    const B = this.cfg.board, box = $("#gmBoard");
    box.innerHTML = "";
    box.appendChild(Object.assign(document.createElement("span"), { className: "label", textContent: this.text(B.title) }));
    const table = document.createElement("table");
    table.className = "board";
    table.innerHTML = "<thead><tr><th></th><th></th><th></th></tr></thead><tbody></tbody>";
    [B.game, B.best, B.plays].forEach((t, i) => table.tHead.rows[0].cells[i].textContent = this.text(t));
    let total = 0;
    this.cfg.list.forEach(g => {
      const plays = (this.stats[g.id] || {}).plays || 0;
      total += plays;
      const tr = table.tBodies[0].insertRow();
      const name = tr.insertCell(), best = tr.insertCell(), n = tr.insertCell();
      name.textContent = `${g.emo} ${this.text(g.t)}`;
      best.textContent = this.best[g.id] == null ? "–" : this.boardBest(g.id);
      n.textContent = plays;
      tr.addEventListener("click", () => this.open(g.id));
      tr.tabIndex = 0;
      tr.addEventListener("keydown", e => { if (e.key === "Enter") this.open(g.id); });
    });
    box.appendChild(table);
    box.appendChild(Object.assign(document.createElement("p"), { className: "fine", textContent: this.text(B.total).replace("{n}", total) }));
  }
  boardBest(id) {
    const v = this.best[id];
    if (this.info(id).score) return this.scoreText(id, v);
    if (id === "pickup") return `⭐ #${v + 1}`;
    if (id === "booth") return "📸";
    return String(v);
  }
  bestText(id) {
    const g = this.info(id), v = this.best[id];
    if (v == null) return this.text(this.cfg.noBest);
    if (id === "pickup") return this.text(g.best).replace("{best}", fill(CONFIG.pickup.lines[v].line));
    if (id === "runaway") return this.text(g.best).replace("{best}", (v / 1000).toFixed(1));
    return this.text(g.best).replace("{best}", v);
  }
  showBest(id) { $("#gmBest").textContent = this.bestText(id); this.showTop(id); }

  // ---------- screens
  openList() {
    this.leave();
    $("#gmTitle").textContent = this.text(this.cfg.title);
    $("#gmHint").textContent = this.text(this.cfg.hint);
    const list = $("#gmList");
    list.innerHTML = "";
    this.cfg.list.forEach(g => {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "tile home-tile" });
      b.innerHTML = `<span class="emo" aria-hidden="true"></span><span class="t"></span><span class="s"></span><span class="gm-tile-best"></span>`;
      $(".emo", b).textContent = g.emo;
      $(".t", b).textContent = this.text(g.t);
      $(".s", b).textContent = this.text(g.s);
      $(".gm-tile-best", b).textContent = this.bestText(g.id);
      b.addEventListener("click", () => this.open(g.id));
      list.appendChild(b);
    });
    this.showBoard();
    this.home.show($("#homeGames"));
  }

  open(id) {
    this.leave();
    const g = this.info(id), a = this.adapters[id];
    this.cur = a;
    $("#gmName").textContent = `${g.emo} ${this.text(g.t)}`;
    $("#gmGameHint").textContent = this.text(g.hint || "");
    $("#gmBack").textContent = this.text(this.cfg.back);
    $("#gmAgain").textContent = this.text(this.cfg.again);
    $("#gmAgain").hidden = !a.again;
    this.showBest(id);
    this.home.show($("#homeGame"));
    a.mount();
  }

  // Leaving a game: stop it and put its parts back where they came from
  leave() {
    if (this.cur && this.cur.leave) this.cur.leave();
    this.cur = null;
    this.borrowed.forEach(([mark, el]) => mark.replaceWith(el));
    this.borrowed = [];
    [...this.mount.children].forEach(el => el.hidden = true);   // the new games stay built, just hidden
  }

  // Moves a step's element into the game screen, leaving a marker so it can go back
  borrow(...els) {
    els.forEach(el => {
      const mark = document.createComment("minigame");
      el.before(mark);
      this.borrowed.push([mark, el]);
      this.mount.appendChild(el);
    });
  }

  // A new game's own box inside #gmMount (made once, then shown/hidden)
  box(id, Game, onEnd) {
    if (!this.extra[id]) {
      const root = Object.assign(document.createElement("div"), { className: `gm-extra gm-${id}` });
      this.mount.appendChild(root);
      this.extra[id] = { root, game: new Game(this.app, root, this.info(id), s => this.text(s), onEnd) };
    }
    this.extra[id].root.hidden = false;
    return this.extra[id].game;
  }

  // ---------- one adapter per game: mount (open it), again (play again), leave
  makeAdapters() {
    const app = this.app;
    return {
      heart: {
        mount: () => {
          const g = app.game;
          this.borrow($('section[data-key="game"] .game'));
          g.onEnd = score => this.record("heart", score, "max");
          g.resize();
        },
        leave: () => {
          const g = app.game;
          if (g.running || g.counting) g.stop();
          g.onEnd = null;
        }
      },

      quiz: {
        mount: () => {
          this.borrow($("#quizCard"), $("#quizResult"));
          app.quiz.onDone = score => this.record("quiz", score, "max");
          app.quiz.reset();
        },
        again: () => app.quiz.reset(),
        leave: () => { app.quiz.onDone = null; }
      },

      runaway: {
        mount: () => {
          const q = $("#question"), r = app.runaway, g = this.info("runaway");
          this.saved = { hidden: q.hidden, q1: $("#q1").textContent, q2: $("#q2").textContent };
          this.borrow(q);
          q.hidden = false;
          [...q.children].forEach(el => el.classList.remove("pre"));
          $(".answers", q).classList.remove("arming");
          q.firstElementChild.hidden = true;   // "One last question…" (the game's hint is above)
          $("#q1").textContent = this.text(g.q1);
          $("#q2").textContent = this.text(g.q2);
          r.reset();
          r.onGiveUp = ms => {
            this.record("runaway", Math.round(ms), "min");
            r.plead.textContent = this.text(g.gaveUp).replace("{secs}", (ms / 1000).toFixed(1));
          };
          r.onYes = () => {
            r.finish();
            r.mascot.set("happy");
            r.plead.textContent = this.text(g.win);
            app.confetti.burst(60);
            app.sfx.chime();
          };
        },
        again: () => app.runaway.reset(),
        leave: () => {
          const q = $("#question"), r = app.runaway;
          r.onYes = r.onGiveUp = null;
          r.reset();
          // Back as it was in the final step
          q.hidden = this.saved.hidden;
          q.firstElementChild.hidden = false;
          $("#q1").textContent = this.saved.q1;
          $("#q2").textContent = this.saved.q2;
          if (app.answered) r.finish();
        }
      },

      pickup: {
        mount: () => {
          this.borrow($("#pickups"), $("#pickupNote"));
          app.pickup.reset();
          // Favourite = the line she rated highest this time (the first one on a tie)
          app.pickup.onDone = ratings => this.record("pickup", ratings.indexOf(Math.max(...ratings)), "set");
        },
        again: () => app.pickup.reset(),
        leave: () => { app.pickup.onDone = null; }
      },

      booth: {
        mount: () => this.boothGame().show(),
        leave: () => {}
      },

      memory: {
        mount: () => {
          const fresh = !this.extra.memory;
          const m = this.box("memory", MemoryMatch, moves => this.record("memory", moves, "min"));
          if (!fresh) m.start();
        },
        again: () => this.extra.memory.game.start()
      },

      scratch: {
        mount: () => this.box("scratch", ScratchGame, () => this.record("scratch", (this.best.scratch || 0) + 1, "max")).start(),
        again: () => this.extra.scratch.game.start()
      },

      feed: {
        mount: () => this.box("feed", FeedBear, score => this.record("feed", score, "max")).resize(),
        leave: () => this.extra.feed && this.extra.feed.game.stop()
      }
    };
  }

  // ---------- photo booth on its own: its own file input, so her real selfie isn't touched
  boothGame() {
    if (this.booth) { this.booth.root.hidden = false; return this.booth; }
    const g = this.info("booth"), app = this.app;
    const root = Object.assign(document.createElement("div"), { className: "gm-extra gm-booth" });
    root.innerHTML = `
      <div class="booth">
        <div class="bear-wrap" aria-hidden="true"></div>
        <figure class="polaroid empty">
          <div class="polaroid-photo"><img alt="Your Polaroid" hidden><span aria-hidden="true">📷</span></div>
          <figcaption class="polaroid-caption"></figcaption>
        </figure>
      </div>
      <label class="photo-drop" for="gmSelfie">
        <span class="photo-thumb" aria-hidden="true">🤳</span>
        <span class="photo-text"><strong>Tap to take or choose a photo</strong><span class="small">It stays on this phone.</span></span>
      </label>
      <input type="file" id="gmSelfie" accept="image/*" class="sr-only">
      <button class="btn gm-booth-dl" type="button" hidden></button>
      <p class="small gm-booth-status" aria-live="polite"></p>`;
    this.mount.appendChild(root);
    const mascot = new Mascot($(".bear-wrap", root), "camera");
    const fig = $(".polaroid", root), img = $("img", fig), icon = $(".polaroid-photo span", fig), dl = $(".gm-booth-dl", root);
    dl.textContent = this.text(g.download);
    const put = url => {
      img.src = url; img.hidden = false; icon.hidden = true;
      fig.classList.remove("empty");
      $(".polaroid-caption", fig).textContent = this.text(g.caption);
      dl.hidden = !app.downloads.ready();
    };
    $("#gmSelfie").addEventListener("change", async e => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f || !f.type.startsWith("image/")) return;
      const url = await Minigames.shrink(URL.createObjectURL(f), 1000);
      if (!url) return;
      restart($("#flash"), "go");
      app.sfx.shutter();
      put(url);
      restart(fig, "drop");
      mascot.set("happy");
      this.record("booth", url, "set");
    });
    dl.addEventListener("click", () => app.downloads.save(
      () => Minigames.polaroidBlob(img, this.text(g.caption)), "Polaroid.jpg", $(".gm-booth-status", root), this.text(g.saved)));
    this.booth = {
      root,
      // The last Polaroid from this game, or her selfie from the invitation
      show: () => {
        root.hidden = false;
        const last = this.best.booth || app.portrait.saved || app.portrait.url;
        if (last && !img.src) put(last);
      }
    };
    return this.booth;
  }

  // A smaller JPEG copy of a photo (so it fits in the browser's storage)
  static async shrink(url, max) {
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.82);
    } catch { return null; } finally { URL.revokeObjectURL(url); }
  }

  // The photo as a downloadable Polaroid: white frame, square photo, caption underneath
  static async polaroidBlob(img, caption) {
    if (!img.src) return null;
    await img.decode().catch(() => {});
    const W = 1000, P = 60, S = W - P * 2, H = P + S + 200;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, P, P, S, S);
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--mono");
    try { await document.fonts.load(`500 34px ${mono}`); } catch {}
    ctx.fillStyle = "#84566b"; ctx.font = `500 34px ${mono}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(caption, W / 2, P + S + 100, W - P * 2);
    return new Promise(res => c.toBlob(res, "image/jpeg", 0.92));
  }
}
