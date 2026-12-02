/* =========================================================
   Date With Me, Please! · admin page
   Only accounts with role "admin" get past the login (the server checks every call; this page only follows).
   Dashboard: how many payments wait + the price. Requests: Maya payments to approve or reject.
   Users and Hannah tabs come in P1.
   Everything from the server is put on the page with textContent, never as HTML.
   ========================================================= */
(async () => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (k.includes("-")) e.setAttribute(k, v); else e[k] = v; }
    kids.flat().forEach(k => k != null && k !== false && e.append(k));
    return e;
  };
  const peso = n => `₱${Number(n).toLocaleString()}`;
  const when = iso => iso ? new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
  function ago(iso) {
    const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    return `${Math.floor(s / 86400)} d ago`;
  }
  let toastTimer = 0;
  function toast(text) {
    const t = $("#toast");
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }
  // Any 401/403 from an admin call: the session ended, so back to the login
  function guard(res) {
    if (res.status === 401 || res.status === 403) { showLogin("Your admin session ended. Log in again."); return false; }
    return true;
  }

  // ---------- login gate ----------
  function showGate(id) {
    $("#admin").hidden = true;
    $("#gate").hidden = false;
    ["#loading", "#offline", "#auth"].forEach(s => { $(s).hidden = s !== id; });
  }
  function showLogin(note = "") {
    new LoginCard($("#auth"), {
      area: "admin",
      allowSignup: false,
      note: note || "Admin only. Log in to check payments and requests.",
      onDone: showAdmin
    });
    showGate("#auth");
  }
  function showAdmin(user) {
    $("#adminName").textContent = user.displayName || user.username;
    $("#adminHello").textContent = user.displayName || user.username;
    $("#gate").hidden = true;
    $("#admin").hidden = false;
    const [tab, sub] = location.hash.slice(1).split("/");
    openTab(tab || "hannah", sub);   // the Hannah tab is the first thing an admin sees
  }

  // ---------- tabs (#dashboard, #requests, #requests/<paymentId>) ----------
  function openTab(name, sub) {
    if (!$(`[data-panel="${name}"]`)) name = "hannah";
    $$("[data-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
    $$("[data-panel]").forEach(p => { p.hidden = p.dataset.panel !== name; });
    history.replaceState(null, "", `#${name}${sub ? `/${sub}` : ""}`);
    if (name === "dashboard") loadDashboard();
    if (name === "requests") { if (sub) openPayment(sub); else showList(); }
    if (name === "users") loadUsers();
    if (name === "hannah") loadHannah();
  }
  $$("[data-tab]").forEach(b => b.addEventListener("click", () => openTab(b.dataset.tab)));

  // The red number on the Requests tab
  function setWaiting(n) {
    const tab = $('[data-tab="requests"]');
    let badge = tab.querySelector(".count");
    if (!badge) { badge = el("span", { className: "count" }); tab.append(badge); }
    badge.textContent = n;
    badge.hidden = !n;
    $("#dashWaitingNum").textContent = n;
  }
  async function refreshSummary() {
    const res = await Api.call("GET", "/api/admin/summary");
    if (!guard(res) || !res.ok) return null;
    setWaiting(res.data.waiting);
    return res.data;
  }

  // One payment as a row in a list (Requests, and "Needs you now" on the dashboard)
  function paymentItem(p, waiting = p.status === "waiting") {
    const b = el("button", { type: "button", className: "card req-item" },
      el("span", { className: "req-title", textContent: p.title || "Untitled invitation" }),
      el("span", { className: "req-amount", textContent: peso(p.amount) }),
      el("span", { className: "req-meta", textContent: `@${p.creator.username} · ref ${p.reference} · ${waiting ? `sent ${ago(p.createdAt)}` : `${p.status} ${ago(p.reviewedAt)}`}` }),
      p.sameReference ? el("span", { className: "req-warn", textContent: `⚠ This reference number was used ${p.sameReference === 1 ? "once" : `${p.sameReference} times`} before` }) : null);
    b.addEventListener("click", () => openTab("requests", p.id));
    return b;
  }

  // ---------- dashboard ----------
  async function loadDashboard() {
    const s = await refreshSummary();
    if (!s) return;
    if (document.activeElement !== $("#priceInput")) $("#priceInput").value = s.price || "";
    $$("[data-count]").forEach(n => { const v = s[n.dataset.count]; n.textContent = n.dataset.count === "totalPaid" ? peso(v) : v; });
    $("#dashMore").textContent = `Also: ${s.drafts} draft${s.drafts === 1 ? "" : "s"} not paid yet, ${s.disabled} turned off.`;
    $("#needsYou").replaceChildren(...(s.needsYou.length
      ? s.needsYou.map(p => paymentItem(p))
      : [el("p", { className: "card req-empty small", textContent: "Nothing waiting. All caught up! 💗" })]));
    $("#cleanupNote").textContent = s.oldReceipts
      ? `${s.oldReceipts} screenshot${s.oldReceipts === 1 ? " is" : "s are"} older than ${s.receiptDays} days after review. They can show names and bank details, so it's best to delete them.`
      : `Nothing to clean up. Screenshots are deleted ${s.receiptDays} days after you review a payment (they can show names and bank details).`;
    $("#cleanupBtn").disabled = !s.oldReceipts;
    $("#draftNote").textContent = s.oldDrafts
      ? `${s.oldDrafts} draft${s.oldDrafts === 1 ? " was" : "s were"} never paid for and not touched for ${Math.round(s.draftDays / 30)} months. Their creators see a warning a month before.`
      : `No old drafts. Drafts nobody touched for ${Math.round(s.draftDays / 30)} months (and never paid for) can be deleted here.`;
    $("#draftBtn").disabled = !s.oldDrafts;
    // What was done lately, newest first
    $("#activity").replaceChildren(...(s.activity.length ? s.activity.map(a => el("li", {},
      el("span", { className: "act-when", textContent: when(a.at) }),
      el("span", {}, el("b", { textContent: a.action }), a.target ? ` · ${a.target}` : "", a.detail ? el("span", { className: "small", textContent: ` · ${a.detail}` }) : null)))
      : [el("li", { className: "small", textContent: "Nothing yet. Approvals, rejections and other changes show up here." })]));
  }
  let draftArmed = false;
  $("#draftBtn").addEventListener("click", async () => {
    const b = $("#draftBtn");
    if (!draftArmed) { draftArmed = true; b.textContent = "Tap again to delete them for good"; setTimeout(() => { draftArmed = false; b.textContent = "Delete old drafts"; }, 4000); return; }
    draftArmed = false; b.textContent = "Delete old drafts";
    const res = await Api.call("POST", "/api/admin/cleanup-drafts");
    if (!guard(res)) return;
    toast(res.ok ? `Deleted ${res.data.deleted} old draft${res.data.deleted === 1 ? "" : "s"}.` : res.data.error);
    loadDashboard();
  });
  $("#cleanupBtn").addEventListener("click", async () => {
    const res = await Api.call("POST", "/api/admin/cleanup-receipts");
    if (!guard(res)) return;
    toast(res.ok ? `Deleted ${res.data.deleted} old screenshot${res.data.deleted === 1 ? "" : "s"}.` : res.data.error);
    loadDashboard();
  });
  $("#dashWaiting").addEventListener("click", () => openTab("requests"));
  $("#priceForm").addEventListener("submit", async e => {
    e.preventDefault();
    const price = Number($("#priceInput").value);
    const res = await Api.call("PUT", "/api/admin/settings", { pricePhp: price });
    if (!guard(res)) return;
    if (!res.ok) return toast(res.data.error);
    toast(`Price saved: ${peso(res.data.pricePhp)}. Remember the QR has its own amount!`);
  });

  // ---------- requests: the list ----------
  let filter = "waiting";
  const HINTS = {
    waiting: "Oldest first, so nobody waits too long. Tap one to check it.",
    approved: "Newest first.",
    rejected: "Newest first. The creator sees your note and can send the payment again."
  };
  $$("[data-filter]").forEach(c => c.addEventListener("click", () => {
    filter = c.dataset.filter;
    $$("[data-filter]").forEach(x => x.setAttribute("aria-pressed", String(x === c)));
    loadList();
  }));

  function showList() {
    $("#reqDetailView").hidden = true;
    $("#reqListView").hidden = false;
    history.replaceState(null, "", "#requests");
    loadList();
  }
  $("#reqBack").addEventListener("click", showList);

  let searchTimer = 0;
  $("#reqSearch").addEventListener("input", () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadList, 300); });

  async function loadList() {
    $("#reqHint").textContent = HINTS[filter];
    const q = $("#reqSearch").value.trim();
    const res = await Api.call("GET", `/api/admin/payments?status=${filter}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
    if (!guard(res)) return;
    if (!res.ok) { $("#reqList").replaceChildren(el("p", { className: "card req-empty", textContent: res.data.error })); return; }
    refreshSummary();
    const list = res.data.payments;
    if (!list.length) {
      $("#reqList").replaceChildren(el("p", { className: "card req-empty small", textContent: q ? "Nothing matches that search." : filter === "waiting" ? "Nothing waiting. All caught up! 💗" : "None yet." }));
      return;
    }
    $("#reqList").replaceChildren(...list.map(p => paymentItem(p, filter === "waiting")));
  }

  // ---------- requests: one payment ----------
  async function openPayment(id) {
    $("#reqListView").hidden = true;
    $("#reqDetailView").hidden = false;
    $("#reqDetail").replaceChildren(el("p", { className: "small", textContent: "Loading…" }));
    history.replaceState(null, "", `#requests/${id}`);
    const res = await Api.call("GET", `/api/admin/payments/${id}`);
    if (!guard(res)) return;
    if (!res.ok) { $("#reqDetail").replaceChildren(el("p", { className: "card req-empty", textContent: res.data.error })); return; }
    renderPayment(res.data);
    scrollTo({ top: 0 });
  }

  const row = (label, value) => el("div", { className: "pd-row" }, el("span", { textContent: label }), value);

  function renderPayment({ payment: p, invitation: inv, history, sameReference, price }) {
    // The screenshot comes from an admin-only route; tap it for full size
    const img = el("img", { alt: "Screenshot of the Maya receipt", src: Api.url(`/api/admin/payments/${p.id}/receipt`) });
    img.addEventListener("click", () => { $("#zoomImg").src = img.src; $("#zoom").hidden = false; });
    img.addEventListener("error", () => img.replaceWith(el("p", { className: "small", textContent: "The screenshot isn't available (maybe cleaned up)." })));
    const receipt = el("div", { className: "card pd-receipt" }, p.hasReceipt ? img : el("p", { className: "small", textContent: "No screenshot on record." }), el("span", { className: "small", textContent: "Tap to see it full size" }));

    const short = price && p.amount < price;
    const c = inv.contents;
    const warns = [];
    if (sameReference.length) warns.push(el("div", { className: "pd-warn" },
      el("span", { textContent: "⚠ This reference number was used before. Someone may be reusing a receipt:" }),
      el("ul", {}, sameReference.map(s => el("li", { textContent: `"${s.title || "Untitled"}" by @${s.username}, ${s.status}, ${when(s.createdAt)}` })))));
    if (short) warns.push(el("div", { className: "pd-warn", textContent: `⚠ They paid ${peso(p.amount)}, less than the current price (${peso(price)}).` }));

    const info = el("div", { className: "pd-info" },
      warns,
      el("div", { className: "card pd-box" },
        row("Amount", el("b", { textContent: peso(p.amount) })),
        row("Maya ref", el("b", { className: "pd-ref", textContent: p.reference })),
        row("Sent", el("b", { textContent: `${when(p.createdAt)} (${ago(p.createdAt)})` })),
        row("From", el("b", { textContent: `${p.creator.displayName} (@${p.creator.username})${p.creator.contact ? ` · ${p.creator.contact}` : ""}` }))),
      el("div", { className: "card pd-box" },
        row("Invitation", el("b", { textContent: `${inv.title || "Untitled"} · ${inv.status}` })),
        row("Signed", el("b", { textContent: c.from || "(no name yet)" })),
        c.question ? row("Question", el("b", { textContent: `So, {her}… ${c.question}` })) : null,
        el("div", { className: "pd-contents" },
          [`${c.quiz} quiz questions`, `${c.dateIdeas} date ideas`, `${c.days} days`, `${c.reasons} reasons`, `${c.photos} photos`].map(t => el("span", { textContent: t }))),
        el("div", { className: "pd-actions" }, el("button", { type: "button", className: "btn small ghost", textContent: "Preview 👀", onclick: () => preview(inv) }), invControls(inv, p))),
      history.length ? el("div", { className: "card pd-box" },
        el("b", { textContent: "Earlier payment tries for this invitation" }),
        el("ul", { className: "pd-history" }, history.map(h => el("li", { textContent: `${when(h.createdAt)} · ${peso(h.amount)} · ref ${h.reference} · ${h.status}${h.adminNote ? ` · "${h.adminNote}"` : ""}` })))) : null,
      p.status === "waiting" ? decide(p) : el("div", { className: "card pd-box" },
        el("b", { textContent: p.status === "approved" ? `Approved ${when(p.reviewedAt)} ✅` : `Rejected ${when(p.reviewedAt)} ❌` }),
        p.adminNote ? el("span", { textContent: `Your note: "${p.adminNote}"` }) : null));

    $("#reqDetail").replaceChildren(
      el("div", { className: "pd-head" }, el("h2", { textContent: p.title || "Untitled invitation" }), el("span", { className: `badge ${p.status}`, textContent: p.status })),
      el("div", { className: "pd-grid" }, receipt, info));
  }

  // Turn the invitation off (its link shows "closed", the creator can't edit) or back on; delete it for good
  function invControls(inv, p) {
    const out = [];
    if (inv.status !== "waiting") {
      const off = inv.status !== "disabled";
      out.push(el("button", {
        type: "button", className: "btn small ghost", textContent: off ? "Turn off 🔒" : "Turn back on",
        onclick: async () => {
          const res = await Api.call("POST", `/api/admin/invitations/${inv.id}/on`, { on: !off });
          if (!guard(res)) return;
          if (!res.ok) return toast(res.data.error);
          toast(off ? "Turned off. Its link now says it's closed." : `Back on (${res.data.status}).`);
          openPayment(p.id);
        }
      }));
    }
    let armed = false;
    const del = el("button", { type: "button", className: "btn small ghost danger", textContent: "Delete" });
    del.addEventListener("click", async () => {
      if (!armed) { armed = true; del.textContent = "Tap again: deletes it and its payments for good"; setTimeout(() => { armed = false; del.textContent = "Delete"; }, 5000); return; }
      const res = await Api.call("DELETE", `/api/admin/invitations/${inv.id}`);
      if (!guard(res)) return;
      if (!res.ok) return toast(res.data.error);
      toast(`Deleted "${inv.title || "Untitled"}".`);
      showList();
    });
    out.push(del);
    return out;
  }

  // ---------- users ----------
  let userTimer = 0;
  $("#userSearch").addEventListener("input", () => { clearTimeout(userTimer); userTimer = setTimeout(loadUsers, 300); });
  async function loadUsers() {
    const q = $("#userSearch").value.trim();
    const res = await Api.call("GET", `/api/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    if (!guard(res)) return;
    if (!res.ok) return $("#userList").replaceChildren(el("p", { className: "card req-empty", textContent: res.data.error }));
    const list = res.data.users;
    $("#userList").replaceChildren(...(list.length ? list.map(userItem)
      : [el("p", { className: "card req-empty small", textContent: q ? "Nobody matches that search." : "No accounts yet." })]));
  }

  function userItem(u) {
    const body = el("div", { className: "user-body", hidden: true });
    const head = el("button", { type: "button", className: "user-head", "aria-expanded": "false" },
      el("span", { className: "req-title", textContent: `${u.displayName} ` }, el("span", { className: "small", textContent: `@${u.username}` })),
      el("span", { className: "user-tags" },
        u.role === "admin" ? el("span", { className: "badge", textContent: "admin" }) : null,
        u.disabled ? el("span", { className: "badge rejected", textContent: "turned off" }) : null,
        el("span", { className: "small", textContent: `${u.invitations} invitation${u.invitations === 1 ? "" : "s"}${u.active ? ` · ${u.active} active` : ""}` })),
      el("span", { className: "req-meta", textContent: `${u.contact || "no contact"} · joined ${when(u.createdAt)}` }));
    head.addEventListener("click", async () => {
      body.hidden = !body.hidden;
      head.setAttribute("aria-expanded", String(!body.hidden));
      if (!body.hidden && !body.dataset.loaded) { body.dataset.loaded = "1"; fillUser(u, body); }
    });
    return el("div", { className: "card user" }, head, body);
  }

  async function fillUser(u, body) {
    body.replaceChildren(el("p", { className: "small", textContent: "Loading…" }));
    const res = await Api.call("GET", `/api/admin/users/${u.id}/invitations`);
    if (!guard(res)) return;
    const invs = res.ok ? res.data.invitations : [];
    const list = el("ul", { className: "user-invs" }, invs.length ? invs.map(i => el("li", {},
      el("span", { className: `badge ${i.status}`, textContent: i.status }), " ",
      i.lastPaymentId
        ? el("a", { href: `#requests/${i.lastPaymentId}`, textContent: i.title || "Untitled", onclick: e => { e.preventDefault(); openTab("requests", i.lastPaymentId); } })
        : el("span", { textContent: `${i.title || "Untitled"} (no payment yet)` })))
      : el("li", { className: "small", textContent: "No invitations yet." }));

    const out = el("p", { className: "user-temp", role: "status" });
    const actions = el("div", { className: "pd-actions" });
    if (u.role !== "admin") {
      let armed = false;
      const reset = el("button", { type: "button", className: "btn small ghost", textContent: "Reset password" });
      reset.addEventListener("click", async () => {
        if (!armed) { armed = true; reset.textContent = "Tap again to reset"; setTimeout(() => { armed = false; reset.textContent = "Reset password"; }, 4000); return; }
        armed = false; reset.textContent = "Reset password";
        const r = await Api.call("POST", `/api/admin/users/${u.id}/reset-password`);
        if (!guard(r)) return;
        if (!r.ok) return toast(r.data.error);
        out.replaceChildren(
          el("span", { textContent: `New password for @${r.data.username}: ` }), el("b", { className: "pd-ref", textContent: r.data.password }),
          el("span", { className: "small", textContent: " Send it to them now; it isn't shown again. They can change it in their account settings." }));
      });
      const toggle = el("button", {
        type: "button", className: "btn small ghost danger", textContent: u.disabled ? "Turn account back on" : "Turn account off",
        onclick: async () => {
          const r = await Api.call("POST", `/api/admin/users/${u.id}/disable`, { disabled: !u.disabled });
          if (!guard(r)) return;
          if (!r.ok) return toast(r.data.error);
          toast(r.data.disabled ? `@${u.username} is turned off and logged out everywhere.` : `@${u.username} can log in again.`);
          loadUsers();
        }
      });
      actions.append(reset, toggle);
    } else {
      actions.append(el("span", { className: "small", textContent: "Admin accounts are managed with npm run make-admin." }));
    }
    body.replaceChildren(list, actions, out);
  }

  // ---------- Hannah 🔒: her photos (admin only, from private storage) ----------
  let hannahPhotos = [], viewing = 0;
  const hannahUrl = name => Api.url(`/api/admin/hannah/photo/${name.split("/").map(encodeURIComponent).join("/")}`);
  // Her invitation's address: only the server knows it (HANNAH_URL)
  let hannahLink = "";
  async function loadHannahLink() {
    if (hannahLink) return;
    const res = await Api.call("GET", "/api/admin/hannah/link");
    if (!guard(res)) return;
    hannahLink = res.ok ? res.data.url : "";
    $("#hannahOpen").hidden = $("#hannahCopy").hidden = !hannahLink;
    if (hannahLink) $("#hannahOpen").href = hannahLink;
    $("#hannahLinkNote").textContent = hannahLink
      ? "Her Temporary Date Reservation page. Opens in a new tab."
      : res.ok ? "No link set yet. Put HANNAH_URL=… in .env (on your PC) or add it as a Cloudflare secret (live)."
               : (res.data.error || "Couldn't load the link.");
  }
  $("#hannahCopy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(hannahLink); toast("Link copied 💌"); }
    catch { toast("Couldn't copy. Use Open and copy it from the address bar."); }
  });
  async function loadHannah() {
    loadHannahLink();
    if (hannahPhotos.length) return;
    const res = await Api.call("GET", "/api/admin/hannah/photos");
    if (!guard(res)) return;
    if (!res.ok) return $("#hannahGallery").replaceChildren(el("p", { className: "card req-empty", textContent: res.data.error }));
    const batches = res.data.batches;
    hannahPhotos = batches.flatMap(b => b.photos.map(p => p.name));
    $("#hannahCount").textContent = hannahPhotos.length ? `${hannahPhotos.length} photos` : "";
    $("#hannahZip").hidden = !hannahPhotos.length;
    if (!hannahPhotos.length) {
      return $("#hannahGallery").replaceChildren(el("p", { className: "card req-empty small", textContent: "No photos here yet. Run npm run upload-hannah (add -- --remote for the live site)." }));
    }
    $("#hannahGallery").replaceChildren(...batches.map(b => el("section", { className: "h-batch" },
      el("h3", { textContent: `Batch ${b.batch}` }),
      el("div", { className: "h-grid" }, b.photos.map(p => {
        const i = hannahPhotos.indexOf(p.name);
        return el("button", { type: "button", className: "h-tile", onclick: () => openViewer(i), "aria-label": `Open photo ${i + 1}` },
          el("img", { src: hannahUrl(p.name), alt: "", loading: "lazy" }));
      })))));
  }

  function openViewer(i) {
    viewing = (i + hannahPhotos.length) % hannahPhotos.length;
    $("#viewerImg").src = hannahUrl(hannahPhotos[viewing]);
    $("#viewerCount").textContent = `${viewing + 1} / ${hannahPhotos.length}`;
    $("#viewer").hidden = false;
    document.documentElement.classList.add("testing");
  }
  function closeViewer() {
    $("#viewer").hidden = true;
    $("#viewerImg").removeAttribute("src");
    document.documentElement.classList.remove("testing");
  }
  $("#viewerPrev").addEventListener("click", () => openViewer(viewing - 1));
  $("#viewerNext").addEventListener("click", () => openViewer(viewing + 1));
  $("#viewerClose").addEventListener("click", closeViewer);
  $("#viewerDownload").addEventListener("click", async () => {
    const name = hannahPhotos[viewing];
    try {
      const blob = await (await fetch(hannahUrl(name), { credentials: "same-origin" })).blob();
      const a = el("a", { href: URL.createObjectURL(blob), download: name.replace("/", "-") });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } catch { toast("The download didn't work. Try again."); }
  });
  // ---------- all of Hannah's photos as one .zip ----------
  // A tiny zip writer: the photos are already compressed (WebP), so they're stored as they are.
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function makeZip(files) {   // [{ name, bytes: Uint8Array }]
    const enc = new TextEncoder(), parts = [], central = [];
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    let offset = 0;
    for (const f of files) {
      const name = enc.encode(f.name), crc = crc32(f.bytes), size = f.bytes.length;
      const loc = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20], [6, 0x0800], [8, 0], [10, time], [12, date], [14, crc, 4], [18, size, 4], [22, size, 4], [26, name.length], [28, 0]]
        .forEach(([at, v, w]) => (w === 4 ? loc.setUint32(at, v, true) : loc.setUint16(at, v, true)));
      parts.push(loc, name, f.bytes);
      const cen = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20], [6, 20], [8, 0x0800], [10, 0], [12, time], [14, date], [16, crc, 4], [20, size, 4], [24, size, 4],
        [28, name.length], [30, 0], [32, 0], [34, 0], [36, 0], [38, 0, 4], [42, offset, 4]]
        .forEach(([at, v, w]) => (w === 4 ? cen.setUint32(at, v, true) : cen.setUint16(at, v, true)));
      central.push(cen, name);
      offset += 30 + name.length + size;
    }
    const cenSize = central.reduce((n, p) => n + p.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [8, files.length], [10, files.length], [12, cenSize, 4], [16, offset, 4]]
      .forEach(([at, v, w]) => (w === 4 ? end.setUint32(at, v, true) : end.setUint16(at, v, true)));
    return new Blob([...parts, ...central, end], { type: "application/zip" });
  }
  $("#hannahZip").addEventListener("click", async () => {
    const b = $("#hannahZip");
    b.disabled = true;
    try {
      const files = [];
      for (const [i, name] of hannahPhotos.entries()) {
        b.textContent = `Packing ${i + 1} / ${hannahPhotos.length}…`;
        const r = await fetch(hannahUrl(name), { credentials: "same-origin" });
        if (!r.ok) throw new Error("fetch");
        files.push({ name, bytes: new Uint8Array(await r.arrayBuffer()) });   // "batch-<n>/<file>": folders inside the zip
      }
      const a = el("a", { href: URL.createObjectURL(makeZip(files)), download: `hannah-photos-${new Date().toISOString().slice(0, 10)}.zip` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      toast(`Zipped ${files.length} photos.`);
    } catch { toast("The zip didn't work. Try again."); }
    b.disabled = false;
    b.textContent = "Download all (zip) ⬇";
  });

  // Swipe left / right on a phone
  let touchX = null;
  $("#viewer").addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, { passive: true });
  $("#viewer").addEventListener("touchend", e => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) openViewer(viewing + (dx < 0 ? 1 : -1));
  });

  // Approve / Reject for a waiting payment
  const REASONS = [
    "The screenshot is cut off. Please send the full receipt.",
    "The reference number doesn't match the screenshot.",
    "We didn't receive this payment in Maya.",
    "The amount is wrong. Please pay the full price."
  ];
  function decide(p) {
    const error = el("p", { className: "pd-error", role: "alert" });
    const note = el("textarea", { maxLength: 300, placeholder: "Tell them what to fix (they'll see this)" });
    const sendReject = el("button", { type: "button", className: "btn small", textContent: "Send rejection ❌" });
    const rejectBox = el("div", { className: "pd-reject", hidden: true },
      el("div", { className: "quick" }, REASONS.map(r => el("button", { type: "button", textContent: r, onclick: () => { note.value = r; note.focus(); } }))),
      note, el("div", { className: "pd-actions" }, sendReject));
    const approve = el("button", { type: "button", className: "btn approve", textContent: "Approve ✅" });
    const reject = el("button", { type: "button", className: "btn ghost", textContent: "Reject ❌" });

    async function act(path, body, done) {
      [approve, reject, sendReject].forEach(b => { b.disabled = true; });
      error.textContent = "";
      const res = await Api.call("POST", `/api/admin/payments/${p.id}/${path}`, body);
      [approve, reject, sendReject].forEach(b => { b.disabled = false; });
      if (!guard(res)) return;
      if (!res.ok) { error.textContent = res.data.error; return; }
      toast(done);
      showList();
    }
    approve.addEventListener("click", () => act("approve", null, `Approved "${p.title || "Untitled"}" ✅ Their link works now.`));
    reject.addEventListener("click", () => { rejectBox.hidden = false; note.focus(); });
    sendReject.addEventListener("click", () => {
      if (!note.value.trim()) { error.textContent = "Write a short note so they know what to fix."; note.focus(); return; }
      act("reject", { note: note.value }, `Rejected "${p.title || "Untitled"}". They'll see your note.`);
    });
    return el("div", { className: "card pd-box" },
      el("b", { textContent: "Did this payment arrive in your Maya?" }),
      el("div", { className: "pd-actions" }, approve, reject),
      rejectBox, error);
  }

  // ---------- preview: the invitation in a phone frame ----------
  const tester = $("#tester"), frame = $("#testFrame");
  async function preview(inv) {
    const code = await LinkData.encode({ ...inv.page, lock: inv.lock });
    const u = new URL("../booking/index.html", location.href);
    u.search = `?reset=1&preview=1&t=${Date.now()}`;
    u.hash = `c=${code}`;
    frame.src = u.href;
    tester.hidden = false;
    document.documentElement.classList.add("testing");
    $("#testClose").focus();
  }
  function closePreview() {
    tester.hidden = true;
    frame.src = "about:blank";
    document.documentElement.classList.remove("testing");
  }
  $("#testClose").addEventListener("click", closePreview);
  $("#testRoom").addEventListener("click", () => { if (frame.contentWindow) frame.contentWindow.postMessage("dwmp:room", "*"); });
  tester.addEventListener("click", e => { if (e.target === tester) closePreview(); });
  $("#zoom").addEventListener("click", () => { $("#zoom").hidden = true; });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!$("#zoom").hidden) $("#zoom").hidden = true;
    else if (!$("#viewer").hidden) closeViewer();
    else if (!tester.hidden) closePreview();
  });
  document.addEventListener("keydown", e => {
    if ($("#viewer").hidden) return;
    if (e.key === "ArrowLeft") openViewer(viewing - 1);
    if (e.key === "ArrowRight") openViewer(viewing + 1);
  });

  // New payments while the page is open: the tab number updates every minute
  setInterval(() => { if (!document.hidden && !$("#admin").hidden) refreshSummary(); }, 60000);

  $("#logoutBtn").addEventListener("click", async () => {
    await Api.logout();
    showLogin("You're logged out. See you soon 💗");
  });

  if (!(await Api.live())) return showGate("#offline");
  const user = await Api.me();
  if (user && user.role === "admin") showAdmin(user);
  else showLogin(user ? "You're logged in as a creator. Log in with the admin account to continue." : "");
})();
