/* =========================================================
   Date With Me, Please! · the "Log in" link in the header
   Turns into "My invitations" when someone is logged in. Needs Api (js/api.js).
   ========================================================= */
(async () => {
  const links = document.querySelectorAll("[data-account-link]");
  if (!links.length || !/^https?:$/.test(location.protocol)) return;
  const user = await Api.me();
  if (!user) return;
  links.forEach(a => {
    a.textContent = "My invitations";
    a.classList.add("is-in");
    a.title = `Logged in as ${user.username}`;
  });
})();
