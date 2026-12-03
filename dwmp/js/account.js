/* =========================================================
   Date With Me, Please! · account page
   Logged out: the login / sign-up card (#signup in the address opens sign up).
   Logged in: "My invitations", one card per invitation with its status and buttons.
   This is the only login on the site, for creators and the admin alike:
   ?next=create (the creator needs an account) and ?next=admin (the admin page) send them back
   to where they came from after logging in; with no next, an admin goes to the admin page.
   The list checks again every 30 seconds while the page is open, so "Approved ✅" shows up
   without reloading.
   ========================================================= */
// Confetti (layouts/booking/js/core/confetti.js) looks for this global; the booking page sets it in helpers.js
window.reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

(async () => {
  const $ = s => document.querySelector(s);
  const confetti = typeof Confetti === "function" ? new Confetti(document.getElementById("confetti")) : null;
  const DRAFT_DAYS = 180;   // the admin can delete drafts nobody touched for this long (dwmp/server/admin.js)
  const show = id => ["#loading", "#offline", "#auth", "#mine"].forEach(s => { $(s).hidden = s !== id; });
  const next = new URLSearchParams(location.search).get("next");
  const NEXT = ["create", "admin"];   // only known pages, so the link can't send people elsewhere
  const CREATE = "../create/index.html";
  let user = null, poll = 0, known = {};   // known: id → status, to notice changes between checks

  // ---------- small helpers ----------
  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    kids.flat().forEach(k => k != null && e.append(k));
    return e;
  };
  const btn = (text, cls, onClick) => el("button", { type: "button", className: `btn small ${cls}`, textContent: text, onclick: onClick });
  const link = (text, cls, href) => el("a", { className: `btn small ${cls}`, textContent: text, href });
  function ago(iso) {
    const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
    return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  }
  // The real link they send (works once the invitation is approved; see P0.7)
  const realLink = id => { const u = new URL("../booking/index.html", location.href); u.hash = `i=${id}`; return u.href; };
  function note(text) {
    $("#mineNote").textContent = text;
    $("#mineNote").hidden = !text;
  }

  // ---------- one card ----------
  const STATES = {
    draft: { badge: "Draft ✏️", text: () => "Not paid yet. Keep editing until it's perfect." },
    waiting: { badge: "Waiting for approval ⏳", text: i => `We're checking your Maya payment${i.lastPayment ? ` (ref ${i.lastPayment.reference})` : ""}. You can still edit it.` },
    active: { badge: "Approved ✅", text: () => "Double-check it, then send it!" },
    rejected: { badge: "Payment not accepted ❌", text: i => (i.lastPayment && i.lastPayment.adminNote ? `Note from us: "${i.lastPayment.adminNote}"` : "Something was wrong with the payment. Fix it and send it again.") },
    disabled: { badge: "Turned off 🔒", text: () => "This invitation was turned off. Contact the admin." }
  };

  function card(inv) {
    const st = STATES[inv.status] || STATES.draft;
    const edit = `${CREATE}#edit=${inv.id}`;
    const preview = `${CREATE}?test=1#edit=${inv.id}`;
    const actions = el("div", { className: "inv-actions" });
    const extra = [];

    if (inv.status === "draft") {
      actions.append(link("Continue editing", "", edit), link("Preview 👀", "ghost", preview), link("Pay & activate 💳", "ghost", `${CREATE}?pay=1#edit=${inv.id}`));
      let armed = false;
      const del = btn("Delete", "ghost danger", async () => {
        if (!armed) { armed = true; del.textContent = "Tap again to delete"; setTimeout(() => { armed = false; del.textContent = "Delete"; }, 4000); return; }
        del.disabled = true;
        const res = await Api.call("DELETE", `/api/invitations/${inv.id}`);
        if (!res.ok) { del.disabled = false; note(res.data.error); return; }
        note(`Deleted "${inv.title || "Untitled invitation"}".`);
        load();
      });
      actions.append(del);
    } else if (inv.status === "waiting") {
      actions.append(link("Edit", "ghost", edit), link("Preview 👀", "ghost", preview));
    } else if (inv.status === "active") {
      const url = realLink(inv.id);
      const out = el("input", { type: "text", className: "inv-link", value: url, readOnly: true, onfocus: e => e.target.select() });
      out.setAttribute("aria-label", "Your link");
      const copied = el("span", { className: "small inv-copied", role: "status" });
      const copy = btn("Copy link 📋", "", async () => {
        try { await navigator.clipboard.writeText(url); } catch { out.select(); document.execCommand("copy"); }
        copied.textContent = "Copied! Now send it… when you're brave enough. 😳";
      });
      const share = navigator.share ? btn("Share 📤", "ghost", () => navigator.share({ title: "You have 1 new letter 💌", url }).catch(() => {})) : null;
      extra.push(el("div", { className: "inv-linkbox" }, out, el("div", { className: "inv-actions" }, copy, share), copied));
      actions.append(link("Preview first 👀", "ghost", preview), link("Edit", "ghost", edit));
    } else if (inv.status === "rejected") {
      actions.append(link("Edit", "ghost", edit), link("Send payment again 💳", "", `${CREATE}?pay=1#edit=${inv.id}`));
    }

    // Drafts nobody touches for DRAFT_DAYS may be cleaned up: say so a month before
    const idleDays = (Date.now() - new Date(inv.updatedAt)) / 86400000;
    const oldDraft = inv.status === "draft" && idleDays > DRAFT_DAYS - 30
      ? el("p", { className: "small inv-old", textContent: `Untouched for ${Math.floor(idleDays / 30)} months. Drafts that stay untouched for 6 months may be deleted; open it once to keep it.` })
      : null;
    const yes = inv.saidYesAt
      ? el("p", { className: "inv-yes", textContent: `They said YES 💗 ${new Date(inv.saidYesAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` })
      : null;
    const c = el("article", { className: "card inv" },
      el("div", { className: "inv-head" },
        el("h2", { className: "inv-title", textContent: inv.title || "Untitled invitation" }),
        el("span", { className: "inv-badge", textContent: st.badge })),
      el("p", { className: "small inv-meta", textContent: `Edited ${ago(inv.updatedAt)}${inv.approvedAt ? ` · approved ${ago(inv.approvedAt)}` : ""}` }),
      yes,
      el("p", { className: "inv-text", textContent: st.text(inv) }),
      oldDraft,
      extra,
      inv.status === "disabled" ? null : actions);
    c.dataset.status = inv.status;
    return c;
  }

  // ---------- the list ----------
  async function load() {
    const res = await Api.call("GET", "/api/invitations/mine");
    if (res.status === 401) return showLogin();
    if (!res.ok) { note(res.data.error); return; }
    const list = res.data.invitations;
    // Tell them when something changed since the last check (the admin approved it, or they said yes)
    const stateOf = i => `${i.status}${i.saidYesAt ? "+yes" : ""}`;
    const changed = list.filter(i => known[i.id] && known[i.id] !== stateOf(i));
    known = Object.fromEntries(list.map(i => [i.id, stateOf(i)]));
    const saidYes = changed.find(i => i.saidYesAt);
    const approved = changed.find(i => i.status === "active" && !i.saidYesAt);
    if (saidYes) note(`They said YES to "${saidYes.title || "your invitation"}"! 💗💗💗`);
    else if (approved) note(`"${approved.title || "Your invitation"}" was approved! 🎉 Your link is ready.`);
    if ((saidYes || approved) && confetti) confetti.burst(saidYes ? 220 : 120);

    $("#mineList").replaceChildren(...list.map(card));
    changed.forEach(i => { const c = $(`#mineList .inv:nth-child(${list.indexOf(i) + 1})`); if (c) c.classList.add("just-changed"); });
    $("#mineEmpty").hidden = list.length > 0;
  }

  // ---------- account settings ----------
  const setNote = (form, text, bad = false) => { const n = form.querySelector(".set-note"); n.textContent = text; n.classList.toggle("bad", bad); };
  $("#profileForm").addEventListener("submit", async e => {
    e.preventDefault();
    const res = await Api.call("PUT", "/api/account/me", { displayName: $("#setName").value, contact: $("#setContact").value });
    if (res.status === 401) return showLogin();
    if (!res.ok) return setNote(e.target, res.data.error, true);
    user = res.data.user;
    $("#mineName").textContent = user.displayName || user.username;
    setNote(e.target, "Saved ✓");
  });
  $("#passwordForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    if ($("#setNew").value.length < 8) return setNote(f, "Your new password needs at least 8 characters.", true);
    if ($("#setNew").value !== $("#setNew2").value) return setNote(f, "The two new passwords don't match.", true);
    const res = await Api.call("POST", "/api/account/password", { current: $("#setCurrent").value, password: $("#setNew").value });
    if (res.status === 401) return showLogin();
    if (!res.ok) return setNote(f, res.data.error, true);
    f.reset();
    setNote(f, "Password changed ✓ Your other devices are logged out.");
  });
  let allArmed = false;
  $("#logoutAllBtn").addEventListener("click", async () => {
    const b = $("#logoutAllBtn");
    if (!allArmed) { allArmed = true; b.textContent = "Tap again to log out everywhere"; setTimeout(() => { allArmed = false; b.textContent = "Log out on all devices"; }, 4000); return; }
    allArmed = false;
    b.textContent = "Log out on all devices";
    await Api.call("POST", "/api/account/logout-all");
    known = {};
    $("#mineList").replaceChildren();
    note("");
    showLogin();
  });

  function showMine(u) {
    user = u;
    $("#setName").value = user.displayName || "";
    $("#setContact").value = user.contact || "";
    $("#mineName").textContent = user.displayName || user.username;
    $("#mineAdmin").hidden = user.role !== "admin";
    if (!showMine.bear) showMine.bear = new Mascot($("#mineBear"), "happy");
    show("#mine");
    load();
    clearInterval(poll);
    poll = setInterval(() => { if (!document.hidden) load(); }, 30000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && user && !$("#mine").hidden) load(); });

  function showLogin() {
    user = null;
    clearInterval(poll);
    const notes = {
      create: "Make a free account (or log in) to create your invitation. Your work saves there.",
      admin: "Log in with the admin account."
    };
    new LoginCard($("#auth"), {
      start: location.hash === "#signup" && next !== "admin" ? "signup" : "login",
      allowSignup: next !== "admin",
      note: notes[next] || "",
      onDone: afterLogin
    });
    show("#auth");
  }

  // Logged in: back to the page that asked (admin page only for admins), else admins to the admin page
  function afterLogin(u) {
    if (next === "create") return location.replace(Api.backTo("create"));
    if (u.role === "admin" && (next === "admin" || !NEXT.includes(next))) return location.replace(Api.backTo("admin"));
    history.replaceState(null, "", location.pathname);
    showMine(u);
    if (next === "admin") note("The admin page is for the admin account only. Here are your invitations.");
  }

  $("#logoutBtn").addEventListener("click", async () => {
    await Api.logout();
    known = {};
    $("#mineList").replaceChildren();
    note("");
    showLogin();
  });

  if (!(await Api.live())) return show("#offline");
  const me = await Api.me();
  if (!me) return showLogin();
  // Already logged in: a page that sent them here gets them straight back
  if (NEXT.includes(next)) return afterLogin(me);
  showMine(me);
})();
