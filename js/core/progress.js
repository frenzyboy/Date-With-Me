/* =========================================================
   Progress: remembers where she is, so a refresh doesn't start over.
   Kept in this browser (localStorage). Only Keepsake (EXTRAS) also saves to the artifact's db, when it can.
   App.collect() builds the snapshot and App.restore() puts it back.
   Add ?reset=1 to the link to forget everything and start fresh.

   Keys:
     KEY     her real booking (the yes, the ticket, the room)
     REPLAY  a replay of the invitation from her home screen, kept apart so the real yes stays safe
     MODE    "replay" while a replay is running
     GAMES   best scores of the minigames on her home screen
     EXTRAS  her keepsakes on the home screen (Keepsake): visit days, coupons used, her notes, letters opened
   ========================================================= */
class Progress {
  static KEY = "td14-progress-v1";
  static REPLAY = "td14-progress-v1-replay";
  static MODE = "td14-mode-v1";
  static GAMES = "td14-games-v1";
  static EXTRAS = "td14-extras-v1";

  static read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; }
  }
  static write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }
  static remove(key) { try { localStorage.removeItem(key); } catch {} }
  static clearAll() { [Progress.KEY, Progress.REPLAY, Progress.MODE, Progress.GAMES, Progress.EXTRAS].forEach(Progress.remove); }
  // ?reset=1 in the link forgets everything (call before reading anything)
  static handleReset() {
    if (new URLSearchParams(location.search).has("reset")) Progress.clearAll();
  }

  constructor(collect, key = Progress.KEY) {
    this.collect = collect;
    this.key = key;
    this.timer = null;
    this.enabled = true;
    // Save shortly after anything she does
    ["click", "input", "change", "pointerup"].forEach(ev =>
      document.addEventListener(ev, () => this.soon(), true));
    window.addEventListener("pagehide", () => this.save());
  }

  load() { return Progress.read(this.key); }
  soon() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), 500);
  }
  save() {
    if (!this.enabled) return;
    if (Progress.write(this.key, this.collect())) return;
    // Storage full (a big selfie) or blocked: try once more without the photo
    const s = this.collect(); s.selfie = null; Progress.write(this.key, s);
  }
  clear() { Progress.remove(this.key); }
}
