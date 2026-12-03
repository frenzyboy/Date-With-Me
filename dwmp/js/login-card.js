/* =========================================================
   Date With Me, Please! · the login / sign-up card (account page: the one login for creators and the admin)
   Needs Mascot (layouts/booking/js/core/mascot.js) and Api (js/api.js).

     new LoginCard(el, { allowSignup: true, start: "login", note: "", onDone: user => … })

   The bear: happy while waiting, covers its eyes while you type the password,
   thinks while the server checks, gets angry for a moment on a wrong login.
   ========================================================= */
class LoginCard {
  constructor(el, { area = "", allowSignup = true, start = "login", note = "", onDone = () => {} } = {}) {
    Object.assign(this, { el, area, allowSignup, note, onDone });
    this.render(allowSignup && start === "signup" ? "signup" : "login");
  }

  static field(name, label, type, attrs = "", help = "") {
    const id = `lc-${name}`;
    const eye = type === "password" ? `<button class="lc-eye" type="button" aria-label="Show password" data-eye="${id}">👁</button>` : "";
    return `
      <label class="lc-field" for="${id}">
        <span class="label">${label}</span>
        <span class="lc-input"><input id="${id}" name="${name}" type="${type}" ${attrs}>${eye}</span>
        ${help ? `<span class="help">${help}</span>` : ""}
      </label>`;
  }

  render(mode) {
    this.mode = mode;
    const signup = mode === "signup";
    const F = LoginCard.field;
    this.el.innerHTML = `
      <div class="card lc">
        <div class="bear-wrap lc-bear" aria-hidden="true"></div>
        <p class="lc-brand">Date With Me, <span class="hl">Please!</span></p>
        <h1 class="lc-title">${signup ? "Welcome 💗" : "Welcome back 💗"}</h1>
        <p class="lc-sub small"></p>
        <form class="lc-form" novalidate>
          ${F("username", "Username", "text", 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required', signup ? "3–20 letters, numbers or _" : "")}
          ${signup ? F("displayName", "What should we call you?", "text", 'autocomplete="nickname" maxlength="60" required') : ""}
          ${signup ? F("contact", "Email or phone (optional)", "text", 'autocomplete="email" maxlength="100"', "Only the admin sees this, in case they need to reach you about a payment.") : ""}
          ${F("password", "Password", "password", `autocomplete="${signup ? "new-password" : "current-password"}" maxlength="200" required`, signup ? "At least 8 characters" : "")}
          ${signup ? F("password2", "Password again", "password", 'autocomplete="new-password" maxlength="200" required') : ""}
          <p class="lc-error" role="alert" aria-live="assertive"></p>
          <button class="btn lc-go" type="submit">${signup ? "Make my account ✨" : "Log in"}</button>
        </form>
        ${this.allowSignup ? `<p class="lc-switch small">${signup
          ? `Already have an account? <a href="#login" data-mode="login">Log in</a>`
          : `New here? <a href="#signup" data-mode="signup">Make an account</a>`}</p>` : ""}
        ${!signup && this.allowSignup ? `<p class="lc-forgot small">Forgot your password? Ask the admin to reset it.</p>` : ""}
      </div>`;

    const $ = s => this.el.querySelector(s);
    this.bear = new Mascot($(".lc-bear"), "happy");
    this.form = $(".lc-form");
    this.error = $(".lc-error");
    this.button = $(".lc-go");
    $(".lc-sub").textContent = this.note || (signup ? "Make an account to save your invitations and get your real link." : "Log in to see your invitations.");

    // The bear covers its eyes while a password field has focus
    this.form.querySelectorAll('input[type="password"]').forEach(input => {
      input.addEventListener("focus", () => this.mood("covered"));
      input.addEventListener("blur", () => this.mood("happy"));
    });
    this.form.querySelectorAll("[data-eye]").forEach(b => b.addEventListener("click", () => {
      const input = this.el.querySelector(`#${b.dataset.eye}`);
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      b.setAttribute("aria-label", show ? "Hide password" : "Show password");
      b.classList.toggle("on", show);
    }));
    this.el.querySelectorAll("[data-mode]").forEach(a => a.addEventListener("click", e => {
      e.preventDefault();
      history.replaceState(null, "", `#${a.dataset.mode}`);
      this.render(a.dataset.mode);
      this.el.querySelector("#lc-username").focus();
    }));
    this.form.addEventListener("submit", e => { e.preventDefault(); this.submit(); });
  }

  mood(m) {
    if (this.busy && m !== "think") return;
    clearTimeout(this.moodTimer);
    this.bear.set(m);
  }

  fail(message, focusName) {
    this.error.textContent = message;
    this.bear.set("angry");
    this.el.querySelector(".lc").classList.remove("shake");
    void this.el.offsetWidth;   // restart the shake animation
    this.el.querySelector(".lc").classList.add("shake");
    clearTimeout(this.moodTimer);
    this.moodTimer = setTimeout(() => this.bear.set("nervous"), 1600);
    if (focusName) this.el.querySelector(`#lc-${focusName}`).focus();
  }

  async submit() {
    if (this.busy) return;
    const v = Object.fromEntries(new FormData(this.form).entries());
    const signup = this.mode === "signup";
    v.username = (v.username || "").trim();

    if (!v.username) return this.fail("Type your username.", "username");
    if (signup) {
      if (!/^[A-Za-z0-9_]{3,20}$/.test(v.username)) return this.fail("Usernames are 3–20 letters, numbers or _ (no spaces).", "username");
      if (!(v.displayName || "").trim()) return this.fail("Tell us what to call you.", "displayName");
      if ((v.password || "").length < 8) return this.fail("Your password needs at least 8 characters.", "password");
      if (v.password !== v.password2) return this.fail("The two passwords don't match.", "password2");
    } else if (!v.password) return this.fail("Type your password.", "password");

    this.busy = true;
    this.error.textContent = "";
    this.button.disabled = true;
    this.bear.set("think");
    const body = signup
      ? { username: v.username, password: v.password, displayName: v.displayName, contact: v.contact }
      : { username: v.username, password: v.password, area: this.area };
    const res = await Api.call("POST", `/api/account/${signup ? "signup" : "login"}`, body);
    this.busy = false;
    this.button.disabled = false;

    if (!res.ok) {
      const left = res.data.left;
      const extra = res.status === 401 && left > 0 && left <= 2 ? ` (${left} ${left === 1 ? "try" : "tries"} left)` : "";
      const focus = res.status === 409 ? "username" : res.status === 401 ? "password" : null;
      if (res.status === 401) this.form.querySelector("#lc-password").value = "";
      return this.fail(res.data.error + extra, focus);
    }
    this.bear.set("happy");
    this.button.textContent = signup ? "Welcome! 💗" : "Welcome back! 💗";
    setTimeout(() => this.onDone(res.data.user), 600);
  }
}
