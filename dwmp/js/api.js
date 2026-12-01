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
  logout: () => Api.call("POST", "/api/account/logout")
};
