/* =========================================================
   Covers: the 🎵 Covers screen on her home screen (PLAN-HANNAH.md, step 7).
     Song covers  — a little cassette player. The song covers are screen recordings of
                    a voice app (only a waveform), so only their sound plays, through <audio>.
     Piano covers — a recital: a little stage with curtains, and a drawn piano keyboard below it
                    where every white key is one cover. Pressing a key plays its note, the curtains
                    open and the cover plays; when it ends the next key plays, like a recital.
                    "Watch it big" opens the same cover in the dark viewer (prev/next, Esc to close).
   The background song pauses while a cover plays and comes back when she's done.
   Nothing downloads until she taps (preload="none"); the cards only load small posters.
   Files in media/covers/, texts in CONFIG.home.covers.
   ========================================================= */
class Covers {
  constructor(app, home) {
    this.app = app;
    this.home = home;
    this.cfg = CONFIG.home.covers;
    this.audio = $("#cvAudio");
    this.video = $("#vbVideo");          // the big viewer
    this.stageVideo = $("#cvPianoVideo"); // the stage
    this.pi = -1;                          // the cover on the stage
    this.box = $("#vbox");
    this.song = -1;       // the song in the cassette
    this.vi = 0;          // the piano video shown big
    this.built = false;
    this.bgmWas = false;

    // ---- songs
    const a = this.audio;
    a.addEventListener("play", () => { this.quietBgm(); this.mark(); });
    a.addEventListener("pause", () => this.mark());
    a.addEventListener("ended", () => {
      if (this.song < this.cfg.songs.length - 1) this.playSong(this.song + 1);
      else { this.mark(); this.restoreBgm(); }
    });
    a.addEventListener("timeupdate", () => this.progress());
    a.addEventListener("loadedmetadata", () => this.progress());
    $("#cvSeek").addEventListener("input", e => {
      if (a.duration) a.currentTime = (e.target.value / 1000) * a.duration;
    });
    $("#cvPlay").addEventListener("click", () => this.playSong(Math.max(0, this.song)));
    $("#cvPrev").addEventListener("click", () => this.playSong((this.song - 1 + this.cfg.songs.length) % this.cfg.songs.length, true));
    $("#cvNext").addEventListener("click", () => this.playSong((this.song + 1) % this.cfg.songs.length, true));

    // ---- the recital stage
    const sv = this.stageVideo;
    sv.addEventListener("play", () => { this.quietBgm(); if (!this.audio.paused) this.audio.pause(); this.markKeys(); });
    sv.addEventListener("pause", () => this.markKeys());
    sv.addEventListener("ended", () => {
      if (this.pi < this.cfg.piano.length - 1) this.playPiano(this.pi + 1);
      else this.endRecital();
    });
    $("#cvBig").addEventListener("click", () => { sv.pause(); this.openVideo(Math.max(0, this.pi), sv.currentTime); });

    // ---- piano viewer
    $("#vbClose").addEventListener("click", () => this.closeVideo());
    $("#vbPrev").addEventListener("click", () => this.showVideo(this.vi - 1));
    $("#vbNext").addEventListener("click", () => this.showVideo(this.vi + 1));
    this.box.addEventListener("click", e => { if (e.target === this.box) this.closeVideo(); });
    this.video.addEventListener("play", () => this.quietBgm());
    document.addEventListener("keydown", e => {
      if (this.box.hidden) return;
      if (e.key === "Escape") this.closeVideo();
      if (e.key === "ArrowLeft") this.showVideo(this.vi - 1);
      if (e.key === "ArrowRight") this.showVideo(this.vi + 1);
    });
    // Swipe left/right on the dark area (not on the video, where it would fight its own controls)
    let x0 = null;
    this.box.addEventListener("pointerdown", e => { x0 = e.target === this.video ? null : e.clientX; });
    this.box.addEventListener("pointerup", e => {
      if (x0 == null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) this.showVideo(this.vi + (dx < 0 ? 1 : -1));
    });
    // The music player resumes the background song when the tab comes back: keep it quiet while a cover plays
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && this.playing()) setTimeout(() => this.app.music.audio.pause(), 50);
    });
  }

  text(s) { return this.home.text(s); }
  playing() { return !this.audio.paused || !this.video.paused || !this.stageVideo.paused; }

  open() {
    const C = this.cfg;
    const set = (id, s) => { $(id).textContent = this.text(s); };
    set("#cvTitle", C.title);
    set("#cvHint", C.hint);
    set("#cvSongsTitle", C.songsTitle);
    set("#cvSongsHint", C.songsHint);
    set("#cvPianoTitle", C.pianoTitle);
    set("#cvPianoHint", C.pianoHint);
    set("#cvStageText", C.stageIdle);
    set("#cvBig", C.big);
    if (!this.built) { this.build(); this.built = true; }
    this.home.show($("#homeCovers"));
  }

  build() {
    const C = this.cfg;
    // song list
    const list = $("#cvSongs");
    C.songs.forEach((s, i) => {
      const li = document.createElement("li");
      const b = Object.assign(document.createElement("button"), { type: "button", className: "cv-song" });
      b.innerHTML = `<span class="cv-icon" aria-hidden="true">▶</span><span class="cv-name"></span><span class="cv-len"></span>`;
      $(".cv-name", b).textContent = this.text(s.title);
      $(".cv-len", b).textContent = s.length || "";
      b.addEventListener("click", () => this.playSong(i));
      li.appendChild(b);
      list.appendChild(li);
    });
    this.label(0);
    this.buildKeys();
  }

  // ---------- the recital: a keyboard with one white key per cover (black keys between are decoration)
  buildKeys() {
    const keys = $("#cvKeys"), list = this.cfg.piano;
    keys.style.setProperty("--n", list.length);
    list.forEach((p, i) => {
      const k = Object.assign(document.createElement("button"), { type: "button", className: "key" });
      k.setAttribute("aria-label", `Play ${this.text(p.title)}`);
      k.innerHTML = `<span class="key-no"></span><span class="key-len"></span>`;
      $(".key-no", k).textContent = `#${i + 1}`;
      $(".key-len", k).textContent = p.length || "";
      k.addEventListener("click", () => this.pressKey(i));
      keys.appendChild(k);
      // a black key after every white key except the last (like C# D# … on a real piano, skipping some)
      if (i < list.length - 1 && i % 3 !== 2) {
        const bk = Object.assign(document.createElement("span"), { className: "black-key" });
        bk.setAttribute("aria-hidden", "true");
        bk.style.setProperty("--i", i + 1);
        keys.appendChild(bk);
      }
    });
  }

  // C, E, G, C, E, G… : the note each key plays when pressed
  note(i) {
    const f = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568][i % 6];
    this.app.sfx.tone(f, f, 0.9, "triangle", 0.18);
    this.app.sfx.tone(f * 2, f * 2, 0.5, "sine", 0.05);
  }

  pressKey(i) {
    const k = $$("#cvKeys .key")[i];
    restart(k, "press");
    if (i === this.pi && !this.stageVideo.ended) {
      const v = this.stageVideo;
      if (v.paused) v.play().catch(() => {}); else v.pause();
      return;
    }
    this.note(i);
    this.playPiano(i);
  }

  playPiano(i) {
    const p = this.cfg.piano[i], v = this.stageVideo;
    if (!this.audio.paused) this.audio.pause();
    this.pi = i;
    v.poster = encodeURI(p.poster);
    v.src = encodeURI(p.src);
    $("#cvStage").classList.add("open");
    $("#cvStageIdle").hidden = true;
    $("#cvBig").hidden = false;
    $("#cvPianoNow").textContent = this.text(this.cfg.nowPlaying).replace("{title}", this.text(p.title));
    v.play().catch(() => {});
  }

  endRecital() {
    $("#cvStage").classList.remove("open");
    $("#cvPianoNow").textContent = this.text(this.cfg.recitalDone);
    this.pi = -1;
    this.markKeys();
    this.restoreBgm();
    this.app.confetti.burst(50);
  }

  markKeys() {
    const on = !this.stageVideo.paused;
    $$("#cvKeys .key").forEach((k, n) => {
      k.classList.toggle("on", n === this.pi);
      k.classList.toggle("live", n === this.pi && on);
      k.setAttribute("aria-pressed", String(n === this.pi && on));
    });
  }

  // ---------- cassette player
  // Tapping the song that's on toggles play/pause; another song starts from its beginning
  playSong(i, fresh = false) {
    const a = this.audio, s = this.cfg.songs[i];
    if (!this.video.paused) this.video.pause();
    if (!this.stageVideo.paused) this.stageVideo.pause();
    if (i === this.song && !fresh) {
      if (a.paused) a.play().catch(() => {}); else a.pause();
      return;
    }
    this.song = i;
    a.src = encodeURI(s.src);
    this.label(i);
    a.play().catch(() => {});
  }

  label(i) {
    const s = this.cfg.songs[i];
    $("#cvTape").textContent = this.text(s.title);
    $("#cvTime").textContent = `0:00 / ${s.length || "–"}`;
    $("#cvSeek").value = 0;
  }

  mark() {
    const on = !this.audio.paused;
    $("#cassette").classList.toggle("playing", on);
    $("#cvPlay").textContent = on ? "❚❚" : "▶";
    $("#cvPlay").setAttribute("aria-label", on ? "Pause" : "Play");
    $$("#cvSongs .cv-song").forEach((b, k) => {
      const cur = k === this.song;
      b.classList.toggle("on", cur);
      b.setAttribute("aria-current", cur ? "true" : "false");
      $(".cv-icon", b).textContent = cur && on ? "❚❚" : "▶";
    });
  }

  progress() {
    const a = this.audio;
    if (!a.duration) return;
    $("#cvSeek").value = Math.round((a.currentTime / a.duration) * 1000);
    $("#cvTime").textContent = `${Covers.mmss(a.currentTime)} / ${Covers.mmss(a.duration)}`;
  }

  static mmss(t) { t = Math.floor(t || 0); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }

  // ---------- piano viewer
  openVideo(i, at = 0) {
    if (!this.audio.paused) this.audio.pause();
    this.startAt = at;
    this.back = document.activeElement;
    this.box.hidden = false;
    document.body.classList.add("lb-on");
    this.showVideo(i);
    $("#vbClose").focus({ preventScroll: true });
  }

  showVideo(i) {
    const list = this.cfg.piano, n = list.length;
    this.vi = (i + n) % n;
    const p = list[this.vi];
    this.video.poster = encodeURI(p.poster);
    this.video.src = encodeURI(p.src);
    if (this.startAt) { const t = this.startAt; this.startAt = 0; this.video.addEventListener("loadedmetadata", () => { this.video.currentTime = t; }, { once: true }); }
    $("#vbCap").textContent = this.text(p.title);
    $("#vbPrev").hidden = $("#vbNext").hidden = n < 2;
    this.video.play().catch(() => {});
  }

  closeVideo() {
    if (this.box.hidden) return;
    this.video.pause();
    this.box.hidden = true;
    document.body.classList.remove("lb-on");
    if (this.audio.paused && this.stageVideo.paused) this.restoreBgm();
    if (this.back) this.back.focus({ preventScroll: true });
  }

  // Leaving the screen: everything stops and the background song comes back
  stop() {
    if (!this.audio.paused) this.audio.pause();
    if (!this.stageVideo.paused) this.stageVideo.pause();
    this.closeVideo();
    this.restoreBgm();
  }

  // ---------- background song
  quietBgm() {
    const m = this.app.music;
    if (!m.audio.paused) { this.bgmWas = true; m.audio.pause(); }
  }
  restoreBgm() {
    if (!this.bgmWas) return;
    this.bgmWas = false;
    this.app.music.tryPlay();
  }
}
