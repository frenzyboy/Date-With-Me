/* =========================================================
   LilyBouquet: lilies on her home screen (she loves lilies).
   A small hand-drawn bouquet (inline SVG) of 7 lilies that grows with her visits:
   one lily is open for every day she came here (Keepsake days), the rest wait as buds.
   On a new day, that day's lily opens while she watches. Every tap sways the flowers
   and shows the next note from CONFIG.home.lily.
   Also a few lily petals drifting behind the home screen (petals()).
   ========================================================= */
class LilyBouquet {
  static COUNT = 7;

  constructor(app, btn, note, hint) {
    this.app = app;
    this.btn = btn;
    this.noteEl = note;
    this.hintEl = hint;
    this.cfg = CONFIG.home.lily;
    this.n = -1;
    btn.innerHTML = LilyBouquet.svg();
    // in the order they open (the drawing order is back to front)
    this.flowers = $$(".lily-flower", btn).sort((a, b) => a.dataset.order - b.dataset.order);
    btn.addEventListener("click", () => this.tap());
  }

  text(s) { return this.app.home.text(s); }

  // The home screen opened. days = days she has visited; newDay = today counts for the first time.
  async enter(days, newDay) {
    const C = LilyBouquet.COUNT, n = Math.min(Math.max(days, 1), C), left = C - n;
    this.hintEl.textContent = this.text(left ? this.cfg.growHint : this.cfg.hint);
    if (this.started) return this.grow(n);
    this.started = true;
    const fill = s => this.text(s).replaceAll("{n}", n).replaceAll("{left}", left);
    // The lilies of earlier days are open already; today's opens in front of her
    const before = newDay ? n - 1 : n;
    this.flowers.slice(0, before).forEach(f => f.classList.add("open"));
    let note;
    if (days <= 1) note = this.cfg.first;
    else if (newDay && days < C) note = this.cfg.day;
    else if (newDay && days === C) note = this.cfg.full;
    else note = left ? this.cfg.again : this.cfg.fullAgain;
    this.noteEl.textContent = fill(note);
    if (before < n) {
      await this.app.pacer.wait(900);
      this.open(this.flowers[n - 1]);
      this.app.sfx.chime();
      restart(this.noteEl, "pop");
    }
  }

  // More days came in later (from her other phone, through the db): open those too
  grow(n) {
    this.flowers.slice(0, Math.min(n, LilyBouquet.COUNT)).forEach(f => this.open(f));
    this.hintEl.textContent = this.text(n < LilyBouquet.COUNT ? this.cfg.growHint : this.cfg.hint);
  }

  open(f) {
    if (!f || f.classList.contains("open")) return false;
    f.classList.add("open");
    return true;
  }

  tap() {
    restart(this.btn, "sway");
    this.app.sfx.pop();
    const notes = this.cfg.notes;
    this.n = (this.n + 1) % notes.length;
    this.noteEl.textContent = this.text(notes[this.n]);
    restart(this.noteEl, "pop");
  }

  // ---------- drawing
  // One lily seen from above: 3 wide outer petals, 3 narrower inner ones, pink stripe and spots,
  // 6 stamens with rust anthers. Petals start small and unfold when the flower gets class "open".
  static flower(x, y, s, tilt, order) {
    const OUT = "M0 0 C -11 -9 -13 -27 0 -44 C 13 -27 11 -9 0 0 Z";
    const IN = "M0 0 C -8 -10 -9 -26 0 -38 C 9 -26 8 -10 0 0 Z";
    const petal = (a, inner, k) => `
      <g transform="rotate(${a})"><g class="lp" style="--d:${k * 70}ms">
        <path d="${inner ? IN : OUT}" fill="url(#lilyPetal)" stroke="#f3b6c9" stroke-width=".8"/>
        <path d="M0 -5 Q1 -18 0 ${inner ? -30 : -36}" stroke="#d63a6d" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".75"/>
        <g fill="#b0244f" opacity=".7"><circle cx="-3.2" cy="-10" r="1"/><circle cx="3" cy="-13" r="1"/><circle cx="-2.6" cy="-17" r=".9"/><circle cx="2.8" cy="-20" r=".8"/></g>
      </g></g>`;
    const stamen = a => `<g transform="rotate(${a})"><path d="M0 0 Q2 -10 0 -19" stroke="#c9d98a" stroke-width="1.2" fill="none"/><ellipse cx="0" cy="-20" rx="1.6" ry="3.4" fill="#9a4a26"/></g>`;
    return `
      <g transform="translate(${x} ${y}) rotate(${tilt}) scale(${s})">
        <g class="lily-flower" data-order="${order}"><g class="lily-head">
          <path class="lily-bud" d="M0 6 C -9 -6 -8 -30 0 -46 C 8 -30 9 -6 0 6 Z" fill="url(#lilyBud)"/>
          ${[0, 120, 240].map((a, k) => petal(a, false, k)).join("")}
          ${[60, 180, 300].map((a, k) => petal(a, true, k + 3)).join("")}
          <g class="lily-stamens">${[30, 90, 150, 210, 270, 330].map(stamen).join("")}
            <path d="M0 0 L0 -16" stroke="#a9c46a" stroke-width="1.6"/><circle cx="0" cy="-17" r="2.4" fill="#7fa34a"/>
            <circle cx="0" cy="0" r="4" fill="#dff0a8"/></g>
        </g></g>
      </g>`;
  }

  // Where the 7 lilies sit: [x, y, size, tilt], in the order they open (the middle one first)
  static SPOTS = [
    [112, 62, 1, 0], [64, 84, .8, -18], [162, 74, .78, 18],
    [34, 118, .6, -32], [190, 110, .6, 30], [84, 122, .6, -10], [140, 120, .6, 12]
  ];

  static svg() {
    const leaf = (d, flip) => `<path d="${d}" fill="url(#lilyLeaf)" ${flip ? 'opacity=".9"' : ""}/>`;
    return `
    <svg class="lily-svg" viewBox="0 0 220 180" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="lilyPetal" x1=".5" y1="1" x2=".5" y2="0">
          <stop offset="0" stop-color="#e2557f"/><stop offset=".45" stop-color="#f6a9c0"/><stop offset="1" stop-color="#fff7f9"/>
        </linearGradient>
        <linearGradient id="lilyBud" x1=".5" y1="1" x2=".5" y2="0">
          <stop offset="0" stop-color="#8fb85a"/><stop offset=".55" stop-color="#e9c3cf"/><stop offset="1" stop-color="#f7a6bd"/>
        </linearGradient>
        <linearGradient id="lilyLeaf" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#4f8a3c"/><stop offset="1" stop-color="#9cc56b"/>
        </linearGradient>
      </defs>
      <g class="lily-stems" fill="none" stroke="#5f9a43" stroke-width="3" stroke-linecap="round">
        ${LilyBouquet.SPOTS.map(([x, y]) => `<path d="M110 160 C ${110 + (x - 110) * .15} 132 ${x} ${y + 36} ${x} ${y + 4}"/>`).join("")}
      </g>
      ${leaf("M108 150 C 86 140 70 120 66 104 C 84 112 100 128 108 150 Z")}
      ${leaf("M112 150 C 132 142 150 126 158 110 C 138 116 122 130 112 150 Z", true)}
      ${leaf("M110 140 C 104 122 106 108 116 96 C 118 114 116 128 110 140 Z")}
      ${LilyBouquet.SPOTS.map((p, i) => [p, i]).sort((a, b) => a[0][1] - b[0][1])
        .map(([[x, y, sc, tilt], i]) => LilyBouquet.flower(x, y, sc, tilt, i)).join("")}
      <g class="lily-bow" transform="translate(110 156)">
        <path d="M0 0 C -14 -10 -24 -4 -20 4 C -16 10 -6 6 0 0 Z M0 0 C 14 -10 24 -4 20 4 C 16 10 6 6 0 0 Z" fill="#df3567"/>
        <path d="M-2 2 L-10 20 M2 2 L10 20" stroke="#df3567" stroke-width="3" stroke-linecap="round"/>
        <circle r="3.5" fill="#a81f48"/>
      </g>
    </svg>`;
  }

  // A few lily petals drifting down behind a screen (box = the screen's element)
  static petals(box, count = 9) {
    if (reduceMotion || $(".petals", box)) return;
    const wrap = Object.assign(document.createElement("div"), { className: "petals" });
    wrap.setAttribute("aria-hidden", "true");
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      p.style.setProperty("--x", `${Math.round(4 + Math.random() * 88)}%`);
      p.style.setProperty("--t", `${(11 + Math.random() * 8).toFixed(1)}s`);
      p.style.setProperty("--delay", `${(-Math.random() * 16).toFixed(1)}s`);
      p.style.setProperty("--s", (0.6 + Math.random() * 0.6).toFixed(2));
      p.style.setProperty("--r", `${Math.round(Math.random() * 360)}deg`);
      p.innerHTML = `<svg viewBox="-12 -46 24 48"><path d="M0 0 C -11 -9 -13 -27 0 -44 C 13 -27 11 -9 0 0 Z" fill="url(#lilyPetal)"/></svg>`;
      wrap.appendChild(p);
    }
    box.prepend(wrap);
  }
}
