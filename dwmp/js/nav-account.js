/* =========================================================
   Date With Me, Please! · the "Log in" link in the header
   Turns into "My invitations" when someone is logged in, and "Admin" for the admin
   (same login for both). Needs Api (js/api.js).
   ========================================================= */
(async () => {
  const links = document.querySelectorAll("[data-account-link]");
  if (!links.length || !/^https?:$/.test(location.protocol)) return;
  const user = await Api.me();
  if (!user) return;
  const admin = user.role === "admin";
  links.forEach(a => {
    a.textContent = admin ? "Admin" : "My invitations";
    if (admin) a.href = Api.url("/admin/index.html");
    a.classList.add("is-in");
    a.title = `Logged in as ${user.username}`;
  });
})();
