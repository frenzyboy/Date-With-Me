/* =========================================================
   Date With Me, Please! · the creator needs an account
   Logged in: the form opens. Logged out: off to the login page (account/), which brings
   them back here, to the same address. No server (opened from disk or on claude.ai):
   a short note instead, since there is no account to save to.
   Runs before create.js, which fills the form while it is still hidden.
   ========================================================= */
(async () => {
  const gate = document.getElementById("createGate");
  if (!(await Api.live())) {
    document.getElementById("gateLoading").hidden = true;
    document.getElementById("gateOffline").hidden = false;
    return;
  }
  if (!(await Api.me())) return Api.goLogin("create", "#signup");
  gate.hidden = true;
  document.getElementById("creator").hidden = false;
})();
