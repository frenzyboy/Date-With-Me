/* =========================================================
   Date With Me, Please! · talking to the server (dwmp/worker.js)
   Api.live()            → true when the server answers here (not when opened from disk or on claude.ai)
   Api.call(method, path, body) → { ok, status, data }   (never throws; data.error has a friendly message)
   ========================================================= */
const Api = {
  url: path => new URL(path, location.href).href,

  async live() {
    if (!/^https?:$/.test(location.protocol)) return false;
    try {
      const r = await fetch(Api.url("/api/health"), { cache: "no-store" });
      return (await r.json()).ok === true;
    } catch { return false; }
  },

  async call(method, path, body) {
    try {
      const r = await fetch(Api.url(path), {
        method,
        credentials: "same-origin",
        cache: "no-store",
        headers: body ? { "content-type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok && !data.error) data.error = "Something went wrong. Try again.";
      return { ok: r.ok, status: r.status, data };
    } catch {
      return { ok: false, status: 0, data: { error: "Can't reach the site right now. Check your internet and try again." } };
    }
  },

  me: async () => (await Api.call("GET", "/api/account/me")).data.user || null,
  logout: () => Api.call("POST", "/api/account/logout"),

  // One login page for everyone (account/). A page that needs a login sends people there with
  // ?next=<page>; after logging in they come back to the exact address they left (hash included).
  RETURN: "dwmp-after-login",
  goLogin(next, hash = "") {
    try { sessionStorage.setItem(Api.RETURN, location.href); } catch {}
    location.replace(Api.url(`/account/index.html?next=${next}${hash}`));
  },
  // Where to go after logging in: the saved address if it is on this site and in the `next` page's
  // folder (so a link can't send people anywhere else), otherwise that page's start.
  backTo(next) {
    let saved = "";
    try { saved = sessionStorage.getItem(Api.RETURN) || ""; sessionStorage.removeItem(Api.RETURN); } catch {}
    try {
      const u = new URL(saved);
      if (u.origin === location.origin && u.pathname.startsWith(`/${next}/`)) return u.href;
    } catch {}
    return Api.url(`/${next}/index.html`);
  }
};
