/* =========================================================
   The new minigames on her home screen (PLAN-HANNAH.md, step 6).
   Each one builds its own markup inside `root` and reports a result with onEnd(…).
   Minigames (minigames.js) opens them, keeps the best scores and shows "Play again".
     MemoryMatch — flip two cards at a time, find the pairs of her photos
     ScratchGame — scratch a card to reveal a random photo and a little note
     FeedBear    — drag the bear left and right to catch falling treats
   Texts live in CONFIG.home.games.list.
   ========================================================= */

// Every photo of hers in the secret room (CONFIG.room.gallery), as { src, caption }
const allPhotos = () => {
  const g = CONFIG.room.gallery || {};
  const list = [g.wall, g.instant, g.outfits].flatMap(c => (c && c.photos) || []);
  if (g.scratch && g.scratch.photo) list.push(g.scratch.photo);
  return list.map(p => ({ src: encodeURI(p.src), caption: p.caption || "" }));
};
const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

class MemoryMatch {
  static PAIRS = 6;

  constructor(app, root, cfg, text, onEnd) {
    this.app = app;
    this.cfg = cfg;
    this.text = text;
    this.onEnd = onEnd;
    root.innerHTML = `<p class="mem-moves" aria-live="polite"></p><div class="mem-grid"></div><p class="note mem-note" aria-live="polite"></p>`;
    this.movesEl = $(".mem-moves", root);
    this.grid = $(".mem-grid", root);
    this.note = $(".mem-note", root);
    this.start();
  }

  start() {
    const photos = shuffle(allPhotos()).slice(0, MemoryMatch.PAIRS);
    this.cards = shuffle([...photos, ...photos]);
    this.up = [];
    this.found = 0;
    this.moves = 0;
    this.busy = false;
    this.note.textContent = "";
    this.grid.innerHTML = "";
    this.cards.forEach((p, i) => {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "mem-card" });
      b.setAttribute("aria-label", `Card ${i + 1}`);
      b.innerHTML = `<span class="mem-inner"><span class="mem-front" aria-hidden="true">💗</span><span class="mem-back"></span></span>`;
      $(".mem-back", b).appendChild(Object.assign(document.createElement("img"), { src: p.src, alt: "", draggable: false }));
      b.addEventListener("click", () => this.flip(b, p));
      this.grid.appendChild(b);
    });
    this.count();
  }

  count() { this.movesEl.textContent = this.text(this.cfg.moves).replaceAll("{moves}", this.moves); }

  async flip(b, p) {
    if (this.busy || b.classList.contains("up")) return;
    b.classList.add("up");
    b.setAttribute("aria-label", p.caption ? this.text(p.caption) : "Photo");
    this.app.sfx.blip();
    this.up.push([b, p]);
    if (this.up.length < 2) return;

    this.moves++;
    this.count();
    const [[b1, p1], [b2, p2]] = this.up;
    this.up = [];
    if (p1.src === p2.src) {
      [b1, b2].forEach(x => { x.classList.add("got"); x.disabled = true; });
      this.app.sfx.pop();
      if (++this.found === MemoryMatch.PAIRS) this.win();
      return;
    }
    this.busy = true;
    await this.app.pacer.wait(900);
    [b1, b2].forEach(x => {
      x.classList.remove("up");
      x.setAttribute("aria-label", `Card ${[...this.grid.children].indexOf(x) + 1}`);
    });
    this.busy = false;
  }

  win() {
    this.note.textContent = this.text(this.cfg.done).replaceAll("{moves}", this.moves);
    this.app.confetti.burst(90);
    this.app.sfx.chime();
    this.onEnd(this.moves);
  }
}

class ScratchGame {
  constructor(app, root, cfg, text, onEnd) {
    this.app = app;
    this.cfg = cfg;
    this.text = text;
    this.onEnd = onEnd;
    this.last = null;
    root.innerHTML = `<div class="scratch"><img alt=""><canvas aria-label="Scratch card: rub it to reveal a photo"></canvas></div><p class="scratch-caption" hidden></p>`;
    this.cap = $(".scratch-caption", root);
    this.card = new ScratchCard($(".scratch", root), () => this.text(cfg.cover), () => this.done());
    // Tapping the revealed photo opens it big (and it can be saved there)
    $(".scratch", root).addEventListener("click", () => {
      if (this.card.done) app.room.gallery.lightbox.open([{ src: this.photo.src, caption: this.text(this.photo.caption) }], 0);
    });
  }

  // A new card: a different photo from last time, painted once it's on screen
  start() {
    const photos = allPhotos().filter(p => !this.last || p.src !== this.last.src);
    this.photo = this.last = photos[(Math.random() * photos.length) | 0];
    this.cap.hidden = true;
    this.card.reset(this.photo.src, this.text(this.photo.caption));
    requestAnimationFrame(() => this.card.paint(true));
  }

  done() {
    const notes = this.cfg.notes;
    this.cap.textContent = this.text(notes[(Math.random() * notes.length) | 0]);
    this.cap.hidden = false;
    this.app.confetti.burst(70);
    this.app.sfx.chime();
    this.onEnd();
  }
}

class FeedBear {
  constructor(app, root, cfg, text, onEnd) {
    this.app = app;
    this.cfg = cfg;
    this.text = text;
    this.onEnd = onEnd;
    this.seconds = cfg.seconds || 20;
    this.running = false;
    this.round = 0;
    root.innerHTML = `
      <div class="game">
        <div class="game-hud" aria-live="off"><span>🍯 <b class="fb-score">0</b></span><span>⏱️ <b class="fb-time">${this.seconds.toFixed(1)}</b>s</span></div>
        <div class="game-stage feed-stage" tabindex="0" aria-label="Feed the bear: use the arrow keys or drag to move the bear">
          <canvas aria-hidden="true"></canvas>
          <div class="feed-bear" aria-hidden="true"></div>
          <div class="game-overlay">
            <p class="game-title" aria-live="polite"></p>
            <p class="small fb-sub"></p>
            <button class="btn fb-start" type="button"></button>
          </div>
        </div>
      </div>`;
    this.stage = $(".feed-stage", root);
    this.cv = $("canvas", root);
    this.ctx = this.cv.getContext("2d");
    this.bearEl = $(".feed-bear", root);
    this.mascot = new Mascot(this.bearEl, "nervous");
    this.overlay = $(".game-overlay", root);
    this.title = $(".game-title", root);
    this.sub = $(".fb-sub", root);
    this.btn = $(".fb-start", root);
    this.title.textContent = this.text("Feed {bear}! 🐻");
    this.sub.textContent = this.text(cfg.hint);
    this.btn.textContent = this.text(cfg.start);
    this.btn.addEventListener("click", () => this.start());

    // Drag (or just touch) anywhere on the stage to move the bear there; arrow keys work too
    const aim = e => { if (this.running) { const r = this.stage.getBoundingClientRect(); this.target = e.clientX - r.left; } };
    this.stage.addEventListener("pointerdown", e => { aim(e); if (this.running) e.preventDefault(); });
    this.stage.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons) aim(e); });
    this.stage.addEventListener("keydown", e => {
      if (!this.running) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); this.target = Math.max(0, this.target - this.w / 6); }
      if (e.key === "ArrowRight") { e.preventDefault(); this.target = Math.min(this.w, this.target + this.w / 6); }
    });
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const r = this.cv.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.w = r.width; this.h = r.height;
    this.cv.width = Math.round(r.width * dpr);
    this.cv.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.x == null) this.x = this.target = this.w / 2;
    this.placeBear();
  }

  placeBear() { this.bearEl.style.transform = `translateX(${this.x - this.bearEl.offsetWidth / 2}px)`; }

  async start() {
    if (this.running || this.counting) return;
    const round = ++this.round;
    this.counting = true;
    this.resize();
    this.x = this.target = this.w / 2;
    this.placeBear();
    this.sub.hidden = this.btn.hidden = true;
    this.mascot.set("nervous");
    for (const n of ["3", "2", "1", "Go! 🍯"]) {
      this.title.textContent = n;
      restart(this.title, "pop");
      await new Promise(r => setTimeout(r, 650));
      if (round !== this.round) { this.counting = false; return; }
    }
    this.counting = false;
    this.overlay.hidden = true;
    this.items = []; this.pops = [];
    this.score = 0; this.misses = 0;
    this.running = true;
    this.t0 = this.last = performance.now();
    this.nextSpawn = 0;
    this.stage.focus({ preventScroll: true });
    requestAnimationFrame(t => this.loop(t));
  }

  spawn(elapsed) {
    const r = Math.random();
    const kind = r < 0.12 ? "chili" : r < 0.24 ? "honey" : "heart";
    const speedUp = 1 + elapsed / this.seconds;
    this.items.push({
      kind,
      emo: kind === "chili" ? "🌶️" : kind === "honey" ? "🍯" : ["❤️", "💖", "💗", "🍪", "🍓"][(Math.random() * 5) | 0],
      value: kind === "chili" ? -2 : kind === "honey" ? 3 : 1,
      x: 20 + Math.random() * Math.max(0, this.w - 40),
      y: -20,
      vy: (90 + Math.random() * 60) * speedUp * (this.h / 340),
      size: kind === "honey" ? 32 : 28
    });
  }

  loop(t) {
    if (!this.running) return;
    const dt = Math.min(0.05, (t - this.last) / 1000), elapsed = (t - this.t0) / 1000;
    this.last = t;
    if (elapsed >= this.nextSpawn) {
      this.spawn(elapsed);
      this.nextSpawn = elapsed + Math.max(0.35, 0.75 - elapsed * 0.02);
    }
    // The bear walks toward where she points
    this.x += (this.target - this.x) * Math.min(1, dt * 12);
    this.placeBear();

    const bw = this.bearEl.offsetWidth, mouthY = this.h - bw * 0.55;
    this.items.forEach(it => { it.y += it.vy * dt; });
    this.items = this.items.filter(it => {
      if (it.y >= mouthY && it.y < mouthY + 30 && Math.abs(it.x - this.x) < bw * 0.45) { this.eat(it); return false; }
      if (it.y > this.h + 30) { if (it.kind !== "chili") this.miss(); return false; }
      return true;
    });
    this.pops.forEach(p => p.t += dt);
    this.pops = this.pops.filter(p => p.t < 0.8);
    this.draw();
    this.hud(Math.max(0, this.seconds - elapsed));
    if (elapsed >= this.seconds) this.end();
    else requestAnimationFrame(n => this.loop(n));
  }

  eat(it) {
    this.score = Math.max(0, this.score + it.value);
    this.pops.push({ x: it.x, y: it.y - 20, text: (it.value > 0 ? "+" : "") + it.value, t: 0, bad: it.value < 0 });
    if (it.kind === "chili") { this.mood("shocked"); this.app.sfx.thunk(); }
    else { this.misses = 0; this.mood("happy"); this.app.sfx.blip(); }
    try { navigator.vibrate && navigator.vibrate(12); } catch {}
  }

  // Missed treats make the bear sadder: sad, then a rain cloud after 5 in a row
  miss() {
    this.misses++;
    if (this.misses >= 5) this.mascot.set("sad", "rain");
    else if (this.misses >= 3) this.mascot.set("sad");
  }

  mood(m) {
    this.mascot.set(m);
    clearTimeout(this.moodTimer);
    this.moodTimer = setTimeout(() => { if (this.running) this.mascot.set(this.misses >= 3 ? "sad" : "nervous"); }, 600);
  }

  draw() {
    const { ctx, w, h } = this;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    (this.items || []).forEach(it => {
      ctx.font = `${it.size}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      ctx.fillText(it.emo, it.x, it.y);
    });
    (this.pops || []).forEach(p => {
      ctx.globalAlpha = 1 - p.t / 0.8;
      ctx.fillStyle = p.bad ? "#c81e3a" : "#df3567";
      ctx.font = `800 ${22 + p.t * 10}px Nunito, sans-serif`;
      ctx.fillText(p.text, p.x, p.y - p.t * 60);
      ctx.globalAlpha = 1;
    });
  }

  hud(left) {
    $(".fb-score", this.stage.parentElement).textContent = this.score;
    $(".fb-time", this.stage.parentElement).textContent = left.toFixed(1);
  }

  end() {
    this.running = false;
    this.items = []; this.pops = [];
    this.draw();
    const c = this.cfg, s = this.score;
    this.title.textContent = this.text(`${s} treats! 🍯`);
    this.sub.textContent = this.text(s < 12 ? c.low : s < 25 ? c.mid : c.high);
    this.btn.textContent = this.text("Play again 🔁");
    this.sub.hidden = this.btn.hidden = false;
    this.overlay.hidden = false;
    restart(this.title, "pop");
    this.mascot.set("happy");
    this.app.confetti.burst(70);
    this.onEnd(s);
  }

  // Leaving the game: end the round without a score
  stop() {
    this.round++;
    this.counting = false;
    if (!this.running && this.overlay.hidden === false && !this.btn.hidden) return;
    this.running = false;
    this.items = []; this.pops = [];
    this.draw();
    this.title.textContent = this.text("Feed {bear}! 🐻");
    this.sub.textContent = this.text(this.cfg.hint);
    this.btn.textContent = this.text(this.cfg.start);
    this.sub.hidden = this.btn.hidden = false;
    this.overlay.hidden = false;
    this.mascot.set("nervous");
  }
}
