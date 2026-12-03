/* =========================================================
   Keepsake: what she leaves behind on her home screen.
     days      the days she visited ("2026-12-03"), for the streak and the growing lilies
     redeemed  coupon id → the times she used it
     notes     what she wrote to {me}: [{ id, text, at }]
     opened    "open when…" letter id → when she first opened it

   Always kept in this browser (Progress.EXTRAS). On claude.ai, when the page may use the
   artifact's db and she can write to it (invited as an Editor), the same data is also saved
   in db document visitors/<her user id>, so {me} sees it in the 📬 Inbox (owner only) and
   it follows her to another phone. Anywhere else (Cloudflare, opened from disk, signed out,
   view-only) it simply stays in the browser: every feature works without it.
   ========================================================= */
class Keepsake {
  static MAX_NOTES = 200;
  static MAX_TEXT = 1000;

  // Today as YYYY-MM-DD in her own time zone (never toISOString: that is UTC)
  static today(d = new Date()) {
    const p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  // Whole days since 1970 for a YYYY-MM-DD date (used for streaks and the note of the day)
  static dayNo(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 864e5);
  }

  constructor() {
    const s = Progress.read(Progress.EXTRAS) || {};
    this.s = {
      days: Array.isArray(s.days) ? s.days : [],
      redeemed: s.redeemed && typeof s.redeemed === "object" ? s.redeemed : {},
      notes: Array.isArray(s.notes) ? s.notes : [],
      opened: s.opened && typeof s.opened === "object" ? s.opened : {}
    };
    this.cloud = false;      // true while her data also saves to the db
    this.isOwner = false;    // {me}, looking at his own page
    this.listeners = [];
    this.writing = Promise.resolve();
    this.lastSent = "";
    this.ready = this.connect();
  }

  onChange(fn) { this.listeners.push(fn); }
  emit() { this.listeners.forEach(fn => { try { fn(); } catch (e) { console.warn(e); } }); }

  // ---------- reading
  get days() { return this.s.days; }
  stats() {
    const days = [...new Set(this.s.days)].sort();
    const nums = new Set(days.map(Keepsake.dayNo));
    let streak = 0;
    for (let n = Keepsake.dayNo(Keepsake.today()); nums.has(n); n--) streak++;
    return { visits: days.length, streak };
  }
  uses(id) { return (this.s.redeemed[id] || []).length; }
  lastUse(id) { const u = this.s.redeemed[id] || []; return u[u.length - 1] || null; }
  notes() { return [...this.s.notes].sort((a, b) => (a.at < b.at ? 1 : -1)); }
  wasOpened(id) { return !!this.s.opened[id]; }

  // ---------- changes (each one saves here, then to the db if it can)
  // A visit to the home screen. Returns true the first time on a new day.
  visit() {
    const t = Keepsake.today();
    this.s.lastSeen = new Date().toISOString();
    if (this.s.days.includes(t)) { this.save(); return false; }
    this.s.days.push(t);
    this.save();
    return true;
  }
  redeem(id) {
    (this.s.redeemed[id] = this.s.redeemed[id] || []).push(new Date().toISOString());
    this.save();
  }
  addNote(text) {
    const note = { id: `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, text: String(text).slice(0, Keepsake.MAX_TEXT), at: new Date().toISOString() };
    this.s.notes.push(note);
    this.s.notes = this.s.notes.slice(-Keepsake.MAX_NOTES);
    this.save();
    return note;
  }
  open(id) {
    if (this.s.opened[id]) return;
    this.s.opened[id] = new Date().toISOString();
    this.save();
  }

  save() {
    Progress.write(Progress.EXTRAS, this.s);
    this.push();
  }

  // ---------- the db (claude.ai only)
  async connect() {
    const C = window.claude;
    if (!C || typeof C.use !== "function") return false;
    try {
      const [db, user] = await Promise.all([C.use("db"), C.use("user")]);
      if (!db || !user) return false;
      this.db = db;
      this.user = user;
      this.isOwner = !!(await user.isOwner().catch(() => false));
      const id = await user.id();
      if (!id) { this.emit(); return false; }
      this.ref = db.doc(`visitors/${id}`);
      const snap = await Keepsake.timeout(this.ref.get(), 10000);
      this.merge(snap.exists ? snap.data() : null);
      Progress.write(Progress.EXTRAS, this.s);
      this.cloud = true;
      await this.push();
      this.emit();
      return this.cloud;
    } catch (e) {
      console.info("Keepsake: saving in this browser only", e && (e.code || e.message));
      this.cloud = false;
      this.emit();
      return false;
    }
  }

  static timeout(p, ms) {
    return Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: "timeout" }), ms))]);
  }

  // Put what the db has together with what this browser has (nothing is ever dropped)
  merge(r) {
    if (!r || typeof r !== "object") return;
    const s = this.s;
    if (Array.isArray(r.days)) s.days = [...new Set([...s.days, ...r.days.filter(d => /^\d{4}-\d\d-\d\d$/.test(d))])].sort();
    if (r.redeemed && typeof r.redeemed === "object") {
      for (const [k, list] of Object.entries(r.redeemed)) {
        if (!Array.isArray(list)) continue;
        s.redeemed[k] = [...new Set([...(s.redeemed[k] || []), ...list.map(String)])].sort();
      }
    }
    if (Array.isArray(r.notes)) {
      const have = new Set(s.notes.map(n => n.id));
      r.notes.forEach(n => { if (n && n.id && !have.has(n.id)) s.notes.push({ id: String(n.id), text: String(n.text || ""), at: String(n.at || "") }); });
      s.notes = s.notes.sort((a, b) => (a.at < b.at ? -1 : 1)).slice(-Keepsake.MAX_NOTES);
    }
    if (r.opened && typeof r.opened === "object") {
      for (const [k, at] of Object.entries(r.opened)) if (!s.opened[k] || String(at) < s.opened[k]) s.opened[k] = String(at);
    }
  }

  // One write at a time, and only when something changed
  push() {
    if (!this.cloud || !this.ref) return this.writing;
    this.writing = this.writing.then(async () => {
      const body = { days: this.s.days, redeemed: this.s.redeemed, notes: this.s.notes, opened: this.s.opened, lastSeen: this.s.lastSeen || null, v: 1 };
      const json = JSON.stringify(body);
      if (json === this.lastSent) return;
      for (let tries = 0; tries < 2; tries++) {
        try { await this.ref.set(body); this.lastSent = json; return; }
        catch (e) {
          if (e && e.code === "unavailable" && tries === 0) { await new Promise(r => setTimeout(r, 800 + Math.random() * 1200)); continue; }
          // Not allowed to write here (a viewer), or the db is gone: stay in this browser from now on
          console.info("Keepsake: can't save to the db", e && (e.code || e.message));
          this.cloud = false;
          this.emit();
          return;
        }
      }
    });
    return this.writing;
  }
}
