# Plan: accounts, paid invitations + admin page (Date With Me, Please!)

> **Status (2026-12-01):** P0.1–P0.7 built and tested end to end on the local MySQL (sign up → save → pay → approve → the real link works; unpaid links show PREVIEW). P1 and P2 built and tested too. What's left: going live (P0.8: a MySQL on the internet, Cloudflare setup, `npm run upload-hannah -- --remote`, a test on a real phone), and P3 later. Sorted by priority: **P0** has to work before anyone can pay, **P1** comes right after launch, **P2** is nice to have, **P3** is for later.
>
> **Changed (2026-12-03): one login, creating needs an account.** The home page is the "how it works" page: anyone can try the demo, but **Create yours** needs an account (the creator sends logged-out visitors to sign up and brings them back to the same address afterwards; `js/create-gate.js`). There is **one login page** (`account/`) for creators and the admin: an admin who logs in goes straight to the admin page, a creator to My invitations. The admin page has no login of its own any more; logged out it sends you to `account/?next=admin` and back. The header link reads "Admin" for the admin.
> Legend: [x] built · [ ] not built · [?] your choice

## The idea in one minute

1. **Try for free.** Anyone can open The Booking demo and fill in the creator form, and "Test it here" shows a preview. Previews carry a "PREVIEW" ribbon, so they aren't worth sending.
2. **Sign up to make a real one.** The creator makes an account (username + password) and gets a personal page, **My invitations**. Their work is saved there as a **draft**, and they can come back and keep editing it as often as they like before paying.
3. **Pay with Maya.** When it's ready, the creator scans the Maya QR (`images/QR/QR-CODE.webp`), pays in pesos (₱), and sends the Maya reference number + a screenshot.
4. **The admin approves.** The admin logs in, checks the payment on the dashboard, and taps **Approve**. The creator sees "Approved ✅" with a short link (`…/booking/#i=<id>`). They can still edit and double-check everything before (and after) sending the link.
5. **Hannah 🔒.** A private admin tab that shows all of Hannah's photos.

The original page (Temporary Date Reservation System™) is not touched by any of this.

### Why invitations have to live on the server

Today the whole invitation is packed into the link (`#c=…`), so anyone can make a working one without paying. From now on a real invitation is stored in the database, and the link only carries its id. The booking page asks the server for that id and only gets the content once the payment is approved.

---

## Design choices (improvements over the first draft)

- **One login system for everyone.** Creators and the admin use the same `users` table, password hashing, sessions and lockout. The admin is a user with `role = 'admin'`. Sign up can never create an admin: the admin account is made only by a script on your computer (`tools/make-admin.mjs`). This means one login code path to get right instead of two, and no extra Cloudflare secrets.
- **Payments are their own table.** An invitation can have more than one payment try (rejected, then sent again). Keeping each try means the admin sees the history, and nothing gets overwritten.
- **Duplicate reference check.** If a reference number was already used on another payment, the admin sees a red "This reference was used before" warning. This catches the easiest cheat: reusing someone else's screenshot.
- **Editing is never locked.** A draft, a waiting invitation and an approved one can all be edited. The admin approves the *payment*, not the texts, so edits never need a new approval or a new payment. Only a **disabled** invitation is locked.
- **Owners can preview their own invitation before approval.** When logged in, the creator can open their own `#i=<id>` link while it's still waiting, with the PREVIEW ribbon. Everyone else sees "This invitation isn't active yet 💌".
- **Photos and screenshots stay in R2**, not MySQL. The database only keeps their names.

---

## P0: must work before anyone can pay

### P0.1 Database + server foundation

- [x] **MySQL** database `webloverdb`, reached from Cloudflare through **Hyperdrive** (binding `HYPERDRIVE`, `mysql2` driver, `nodejs_compat` on).
- [x] `dwmp/schema.sql` (MySQL 8, `utf8mb4`, so emoji survive). Create the tables with `npm run db:setup` (safe to run again). Times are UTC with no defaults: every query writes them with `UTC_TIMESTAMP()`, because the local MySQL clock is on +8.

  | Table | Columns |
  |---|---|
  | `users` | `id` · `username` (unique, 3–20 letters/numbers/_, not case-sensitive) · `pass_hash` (PBKDF2) · `display_name` · `contact` (optional email/phone) · `role` (`creator`/`admin`) · `disabled` · `created_at` |
  | `sessions` | `token_hash` · `user_id` · `expires_at` (30 days for creators, 12 h for the admin) |
  | `invitations` | `id` (random, 12 chars) · `user_id` · `title` (who it's for, shown on the card) · `data` (JSON, same shape as the link data today) · `secret_lock` (secret-word hashes; `lock` is a reserved word in MySQL) · `status` · `created_at` · `updated_at` · `approved_at` |
  | `payments` | `id` · `invitation_id` · `amount` (₱, whole pesos) · `reference` (Maya reference number) · `receipt_key` (R2) · `status` (`waiting`/`approved`/`rejected`) · `admin_note` · `created_at` · `reviewed_at` |
  | `settings` | `name` · `value` (for now only `price_php`, set from the admin page) |
  | `login_tries` | `ip` · `kind` (`login`/`signup`) · `tried_at` (for the lockout and the sign-up limit) |

- [x] Invitation status (✏️ = the creator can edit):

  ```
  draft ✏️ ──send payment──▶ waiting ✏️ ──admin: Approve──▶ active ✏️ ──admin: Disable──▶ disabled 🔒
                                 │
                                 └──admin: Reject (note)──▶ rejected ✏️ ──send payment again──▶ waiting ✏️
  ```

- [x] `dwmp/server/db.js`: one small helper that runs a query through `env.HYPERDRIVE` (`query`, `one`, `transaction`; one connection per request, closed after the answer). Every query uses `?` placeholders; text is never glued into SQL.
- [x] `dwmp/worker.js`: a route list at the top; helpers in `dwmp/server/` (`http.js`, `photos.js`, `db.js`). Every POST/PUT/DELETE checks the `Origin` header; unknown `/api/` paths answer 404, wrong methods 405, crashes a friendly 500. `GET /api/health` says whether the database is reachable. Every later route must also check on the server who is asking; the page hiding a button isn't enough.
- [x] `wrangler.toml` + `package.json` (`mysql2`, `wrangler`) for the dwmp site only. The build writes `dist-dwmp/_worker.js` as one line pointing at `dwmp/worker.js`, so the server code is never a public file. Deploy with `npm run deploy` (wrangler bundles the worker); dashboard drag-and-drop won't work any more.
- [x] **Local:** your PC's MySQL, `webloverdb`, run with `npm run dev` (http://127.0.0.1:8788). The connection string goes in `.env` (`CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE=…`, template in `.env.example`); wrangler reads it by itself, and `.env` is in `.gitignore`. No database login is ever written in the repo.
- [ ] **Live (later, not needed to build and test):** a MySQL reachable from the internet, with its own user (e.g. `weblover`) with a long random password and rights only on `webloverdb`. Never `root` online.

### P0.2 Logging in (creators and admin)

- [x] `dwmp/account/index.html` (+ `js/account.js`, `js/login-card.js`, `js/api.js`, `css/auth.css`): the login and sign-up page in the demo's style (pink dotted paper, white card, the bear, Bagel Fat One). The title "Date With Me, Please!" with **"Welcome 💗"** (sign up) or **"Welcome back 💗"** (log in). The bear covers its eyes while the password is typed, thinks while the server checks, and gets angry on a wrong login. Logged in, it shows "Hi, <name> 💗" with an empty My invitations card (filled in P0.5). `?next=create` sends them back to the creator.
- [x] **Sign up:** username, password (8+ characters, typed twice), display name, optional contact.
- [x] **Log in:** username + password. A wrong login makes the bear angry for a moment: "That's not it. Try again." 5 wrong tries from one IP → wait 15 minutes. Sign up is limited too (5 accounts per IP per hour). A right login clears the count; with 2 or fewer tries left the message says how many.
- [x] Session cookie (`dwmp_session`): `HttpOnly`, `Secure`, `SameSite=Strict`. Only a hash of the token is stored in the database. Log out deletes the session.
- [x] Routes (`dwmp/server/auth.js`): `POST /api/account/signup | login | logout`, `GET /api/account/me`. Later routes use `requireUser` / `requireAdmin` from the same file. Passwords: PBKDF2-SHA256, 100,000 rounds (`dwmp/server/password.js`).
- [x] `npm run make-admin` (`tools/make-admin.mjs`): asks for a username, display name and password (12+ characters, hidden) in the terminal and saves the admin straight into MySQL using `.env`. Running it again with the same username resets that password and logs it out everywhere.
- [x] `dwmp/admin/index.html` (+ `js/admin.js`) uses the same login card (admin users only, `noindex`, not linked from public pages). A creator account that logs in here gets "This page is for the admin only." After login: the header with an Admin badge and Log out, and the four tabs (Dashboard · Requests · Users · Hannah 🔒) as empty shells.
- [x] The home page and creator headers have a **Log in** link (it stays on phones) that turns into **My invitations** when logged in (`js/nav-account.js`).

### P0.3 Drafts: save and keep editing

- [x] Creator form, logged out: works as today (the draft lives only in this browser) with a save bar at the bottom: "Log in to save your work and get a real link." + **Log in to save**.
- [x] Creator form, logged in: a **Save 💾** button plus auto-save a few seconds after each change ("Saved ✓ 2:41 PM"). The first save creates a `draft` invitation (`POST /api/invitations`); later saves update it (`PUT /api/invitations/<id>`). Server: `dwmp/server/invitations.js`; each invitation stores `{ form, page }`: the form as left (to keep editing) and the finished page content (for P0.7). The secret word itself is never sent, only its hashes. A new **"Who is it for?"** field (only the creator sees it) names the card. Limit: 30 invitations per account.
- [x] Logging in with an unsaved browser draft asks: "Save this draft to your account?" so nothing typed before signing up is lost.
- [x] The creator form opens a saved invitation from `create/#edit=<id>` (from the **Continue editing** / **Edit** buttons on My invitations). `create/#new` starts an empty one. Reopening the creator in the same browser carries on with the last invitation, and sends any change that didn't save. "Start from scratch" and loading a `#c=` link start a *new* invitation instead of wiping the saved one.
- [x] Two tabs editing the same invitation: the save sends `updated_at`. If it's older than the one in the database, the page says "This invitation was changed somewhere else (another tab or phone)." with **Load the newer one** / **Keep mine**, instead of overwriting.

### P0.4 Paying with Maya

- [x] On a draft: **"Pay & activate 💳"** in the creator form ("Your link" card, with the status: Draft / Waiting / Approved / Rejected with the admin's note / Turned off). On its My invitations card: P0.5. It checks the required parts and saves first.
- [x] **Payment screen:** the price in ₱ (from `settings`; starts at **₱100**, because the Maya QR has ₱100.00 built in, so the price and the QR must change together), the Maya QR (the build copies it to `dist-dwmp/assets/qr.webp`), and three steps. **Save QR to my phone** saves the QR as a PNG, because you can't scan your own screen: in Maya, *Upload QR* picks it from the gallery. Then the **Maya reference number** + the screenshot upload (shrunk on the phone, max 3 MB, into R2 `receipts/`, never served publicly).
- [x] `POST /api/invitations/<id>/payments` (`dwmp/server/payments.js`) saves the payment as `waiting` and moves the invitation to `waiting`, then shows "Payment sent! 💌" with **My invitations** / **Keep editing**. The amount is always the server's price; only drafts and rejected ones can pay; a waiting payment blocks a second one. `GET /api/price` gives the price.
- [x] The invitation stays editable while the payment is being checked.

### P0.5 My invitations (the creator's page)

- [x] On `account/index.html` after login (`js/account.js`). `GET /api/invitations/mine` returns only that user's invitations, each with its latest payment. A **+ New invitation** button at the top (opens `create/#new`).
- [x] One card per invitation: who it's for, last edited, and a status badge with its buttons (**Pay & activate** and **Send payment again** open the creator with the payment window: `create/?pay=1#edit=<id>`; **Delete** needs a second tap and only works on drafts with no payment, `DELETE /api/invitations/<id>`):
  - **Draft ✏️**: "Not paid yet. Keep editing until it's perfect." → **Continue editing**, **Preview**, **Pay & activate 💳**, **Delete**.
  - **Waiting for approval ⏳**: "We're checking your Maya payment." → **Edit**, **Preview**.
  - **Approved ✅**: "Double-check it, then send it!" → **Preview** first, then the link with **Copy** and **Share**, and **Edit**.
  - **Rejected ❌**: the admin's note → **Edit**, **Send payment again**.
  - **Disabled 🔒**: "This invitation was turned off. Contact the admin."
- [x] While the page is open, it checks again every 30 seconds (and when the tab comes back into view). When one turns Approved, a note says so and the card pops.
- [x] Preview opens the creator's "Test it here" for that invitation (`create/?test=1#edit=<id>`), so it never uses up the invitee's saved progress. (The approved card's link is `booking/#i=<id>`; it starts working in P0.7.)

### P0.6 Admin: price, approve or reject

- [x] **Requests** tab (`js/admin.js`, server `dwmp/server/admin.js`): payments waiting for approval, oldest first, with a red count on the tab. Chips for Waiting / Approved / Rejected (reviewed ones newest first). Drafts don't show here (nothing to check yet). `#requests/<paymentId>` opens one directly.
- [x] **Detail:** the screenshot (tap to zoom; served only to the admin, never cached), Maya reference, amount vs. the current price (red if it's less), the creator's username + contact, a summary of the invitation (signed by, the question, counts), earlier payment tries, a **Preview** button (a phone frame; the bear wants the secret word, so **Secret room 🔐** jumps past it), and the red warning listing every other payment with the same reference.
- [x] Buttons: **Approve ✅** and **Reject ❌** (asks for a short note that the creator will see, with 4 ready-made reasons to tap). Both change the payment and the invitation together, and only while the payment is still waiting.
- [x] **Price:** a small field on the Dashboard tab (with the number of waiting payments), "Price per invitation: ₱___", saved in `settings`. No deploy needed to change it. The note under it reminds that the Maya QR has its own amount.
- [x] Phone friendly; you'll probably approve from your phone.

### P0.7 The booking page reads from the server

- [x] `custom-config.js` learns `#i=<id>`: it fetches `GET /api/invite/<id>`. If the invitation is `active`, it gets the content. If it's waiting and the owner is asking, it gets the content with a preview flag. Anyone else gets "not active" → a cute "Almost ready… 💌 This invitation isn't active yet" card with a sad bear, and the booking never starts behind it. Turned off → "This invitation is closed 🔒"; unknown id → "Hmm, nothing here". Server: `GET /api/invite/<id>` (only the page content goes out, never the title, account or payment). The admin also gets the preview.
- [x] Saved progress: one key per invitation id (as today per link).
- [x] `#c=` links: still work, but always with the **PREVIEW · not activated** mark (a faint repeated PREVIEW over the page, clicks go through, plus a label at the bottom). The creator's "Your link" shows the real `#i=` link once approved (it always shows the latest saved changes) and the preview link before that, saying so. "Test it here" always uses the preview link, so it includes unsaved edits.

### P0.8 Ship it

- [x] `tools/build-dwmp.mjs` also builds `account/` and `admin/`, and copies `qr.webp`.
- [x] Opened from disk or on claude.ai (no server): the admin and account pages say "This only works on the live site", and the pay button is hidden.
- [ ] Test the whole loop on your local MySQL first (done, in headless Edge at phone size), then on a real phone after going live: sign up → save a draft → log out and back in → keep editing → pay → edit while waiting → admin approves → "Approved" shows → edit once more → open the link → say yes.
- [x] Check the original page is untouched (`git diff` on `index.html`, `css/`, `js/`, `images/`, `BMusic/`, `tools/build.mjs` is empty).

---

## P1: right after launch

- [x] **Hannah tab 🔒** (admin only; can be built any time after P0.2, since it depends on nothing else). A photo gallery only:
  - All 17 photos from `images/hannah/`, grouped by batch (1–4), as a grid. Tap one to open it big, swipe or use arrows for the next, with a download button.
  - The original page and its files are **not touched**: `tools/upload-hannah.mjs` only *reads* `images/hannah/` and uploads copies to R2 `private/hannah/` (`npm run upload-hannah` for the local test storage, `npm run upload-hannah -- --remote` for the live one). The photos are **never** copied into `dist-dwmp/`, where every file would be public.
  - Served only through `GET /api/admin/hannah/photos` (the list) and `GET /api/admin/hannah/photo/<name>`, both after checking the admin session (`cache-control: private, no-store`). Server: `dwmp/server/hannah.js`. The viewer has arrows (keyboard too), swipe on phones, wrap-around and Esc to close.
  - The tab says "Hannah" only. Her second name never appears, and `checkClean` still fails the build if it leaks.
  - [x] The Hannah tab is the default tab after login, with a card "Her invitation 💌" (Open in a new tab + Copy link). The address is the `HANNAH_URL` setting (`.env` locally; live: `npx wrangler pages secret put HANNAH_URL`), sent only by `GET /api/admin/hannah/link` after the admin check, so it is in no public file (PLAN-HANNAH.md step 9).
- [x] **Dashboard** tab: count cards (Waiting · Active · Rejected · Users · Total paid, plus drafts and turned off) and "Needs you now" (the 5 oldest waiting payments, so nobody waits too long). The price and the screenshot cleanup sit under Settings.
- [x] **Requests**: chips (Waiting / Approved / Rejected), search (username, name, contact, Maya reference, title), **Turn off 🔒 / Turn back on** and **Delete** (two taps; removes its payments and screenshots too) on each payment's page, payment history per invitation.
- [x] **Users** tab (search too; tap someone to see their invitations, each linking to its payment): the list of accounts with how many invitations each has. **Reset password** shows a temporary password once for you to send them, and **Turn account off** blocks them and logs them out everywhere. Admin accounts are only changed with `npm run make-admin`.
- [x] **Forgot password** on the login page: "Forgot your password? Ask the admin to reset it." [?] Add your contact (e.g. a Facebook page or email) to that line?
- [x] **Account settings** (on My invitations, fold-out): change display name, contact, password (other devices get logged out); log out on all devices.
- [x] **Clean up screenshots:** delete payment screenshots 30 days after review (they can contain names and bank details). This is run from the admin page with a "Clean up old screenshots" button, since Pages has no timer.

## P2: nice to have

- [x] **"Said yes 💗" tracking:** when the invitee taps Yes, the booking page (`app.sayYes` → `dwmp:yes` → `custom-config.js`) sends `POST /api/invite/<id>/yes`. Counted once, only for approved invitations, and not when the owner or the admin is testing. My invitations shows "They said YES 💗 <time>" (and a note + confetti when it happens while the page is open); the dashboard counts them. Column `invitations.answered_yes_at`.
- [x] **Confetti** on My invitations when a card turns Approved (more when they say yes), reusing the booking layout's `confetti.js`.
- [x] **Version history:** **Undo ↺** in the creator's save bar lists earlier versions (a copy at most every 10 minutes while editing, the newest 15; table `invitation_versions`). **Bring this back** restores one and keeps what was there as a version too, so it can be switched back.
- [x] **Clean up old drafts:** drafts untouched for 5+ months show a warning on their card; on the dashboard, **Delete old drafts** (two taps) removes drafts untouched for 6 months that never had a payment.
- [x] **Admin activity log:** approvals, rejections (with the note), turning off/on, deletes, password resets, account on/off, price changes and cleanups (`admin_log` table); the dashboard shows the newest 15 under **Recent activity**.
- [x] **Export:** **Download payments (CSV)** on the dashboard (`GET /api/admin/export.csv`, admin only). Opens in Excel/Google Sheets with ₱ and emoji intact; cells starting with = + - @ are neutralised so a title can't become a formula.
- [x] **Download Hannah's photos as one zip:** **Download all (zip)** on the Hannah tab, made in the browser (a small zip writer, photos stored as they are) with `batch-<n>/` folders.

## P3: later

- [ ] Email password reset and "you've been approved" emails (needs an email service such as Resend, and an email on every account).
- [ ] A ping to you when a new payment comes in (Telegram bot or email), so you don't have to keep the dashboard open.
- [ ] Automatic payment checking through Maya's business API (Maya Checkout), so approval happens without you. Needs a Maya Business account.
- [ ] More layouts besides The Booking.

---

## Safety notes

- Passwords (creators and admin) are stored only as hashes. Database logins live only in `.env` (local) and Hyperdrive (live), never in git.
- Each user can only see and change their own invitations, and the server checks it on every route.
- Payment screenshots and Hannah's photos are never public files: they come only through routes that check the admin session.
- Anyone with the admin password can see Hannah's photos: use a long password, and log out on shared devices.
- Anyone can sign up and upload screenshots. Keep the 3 MB limit and the sign-up limit, and add Cloudflare rate limiting if spam shows up.

## Questions for you

Answered: Maya QR, pesos (₱) · local MySQL `webloverdb` for testing · Hannah tab = her photos only, original page untouched · editing is allowed before and after paying.

1. **Price:** how many pesos per invitation? (You can also set it later from the admin page.)
2. **Live MySQL:** only needed when you go live. Decide then: a web host with MySQL, or a hosted one.
