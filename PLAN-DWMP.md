# Plan: "Date With Me, Please!" (the confession maker)

> **Status (2026-11-28):** Phase 1 built. Home page in `dwmp/`, The Booking copy in `dwmp/layouts/booking/` (neutral texts, secret word "Demo", demo hint on the gate, own storage key, original lyrics). Song: original loop made by `tools/dwmp-song.mjs` (free to use). Demo photos: the test model's photos copied to `assets/photos/model-NN.webp`, so they need swapping before the site goes public. Build: `node tools/build-dwmp.mjs` → `dist-dwmp/` (stops if anything from the original page leaks in; `noindex` while the test photos are in). Name chosen: Date With Me, Please!
>
> **Phase 2 (2026-11-28): creator form built.** `dwmp/create/`: a form for all the texts (basics + secret word, quiz, date ideas, days, pickup lines, letter, about-me, reasons, both doors, terms, music, photo links). The content is packed into the link (`#c=…`, compressed, `js/core/link-data.js`); no backend. The secret word is only stored as NameLock hashes. The booking layout reads it with `js/core/custom-config.js`, which cleans every text (no `<` or `>`, https photos only), gives each link its own saved progress and falls back to the demo when a link is broken. The draft saves in the browser; an existing link can be loaded back for editing. Not yet: photo uploads (needs a backend), editing the bear/mood/game texts.
> Legend: [x] built · [ ] not built · [?] your choice

## The idea

The current page (the "Temporary Date Reservation System™") is **one fixed confession for one person**. It stays exactly as it is.

The new site, **Date With Me, Please!**, is a separate page where *anyone* can make their own confession. Later it becomes dynamic: you fill in a form, get your own link, and send it. For now (phase 1) it only has:

1. A **home page** for Date With Me, Please!
2. **One layout** ("The Booking"): a copy of the current program with neutral sample content, so visitors can try it.

---

## Golden rule: the current page is not touched

- [ ] Nothing in `index.html`, `css/`, `js/`, `images/`, `BMusic/` or `tools/build.mjs` changes.
- [ ] Everything new lives in its own folder: `dwmp/`.
- [ ] The layout is a **copy** of the current code, not a shared import. If we change the copy later, the original can't break.
- [ ] Nothing personal goes into the copy: no second name, no name lock, no photos from `images/hannah/`, no personal letter, quiz, doors or reasons. Only sample texts.
- [ ] Separate saved progress: the copy uses its own localStorage key (e.g. `dwmp-booking-v1`), so trying the demo never touches progress on the real page in the same browser.
- [ ] Separate build output (`dist-dwmp/`) and a separate deploy, so the two sites never share a folder.

---

## Folder layout

```
dwmp/
  index.html                home page (Date With Me, Please!)
  css/home.css              home page styles
  js/home.js                home page behavior (small)
  layouts/
    booking/                layout 1: copy of the current program
      index.html            copy of the current index.html
      css/…                 copy of css/
      js/…                  copy of js/ (config.js with sample content)
      assets/               sample song (or none), sample photos (stock/placeholder)
tools/build-dwmp.mjs        new build script, writes dist-dwmp/
```

The home page links to `layouts/booking/`. Each future layout gets its own folder under `layouts/`.

---

## Phase 1a: the home page

Same playful feel as the current page (pink theme, bear, Bagel Fat One + Nunito fonts), but it is a landing page, not a wizard.

- [ ] **Header:** logo (heart + "Date With Me, Please!"), short nav: How it works · Layouts · Try it.
- [ ] **Hero:** big title "Date With Me, Please!", one line under it like *"Too nervous to ask? Let a cute booking system do it for you."*, the bear waving, and two buttons:
  - "Try the demo 💌" → opens the booking layout with sample content.
  - "Create yours ✨" → for now shows "Coming soon" (this is phase 2).
- [ ] **How it works** (3 cards): 1. Pick a layout → 2. Add your names, texts and photos → 3. Send the link and wait for the yes.
- [ ] **Layouts gallery:** one card for "The Booking" (preview image, short description, "Try it" button), plus 1–2 greyed "Coming soon" cards so it feels like a collection.
- [ ] **What's inside The Booking:** short list of the fun parts (bouncer bear, runaway No button, ticket, secret room).
- [ ] **Footer:** "Made with 💗" and a note that nothing is stored on a server (true for phase 1).
- [ ] Works on phones first (most links get opened on a phone).
- [?] Name on the page: **"Date With Me, Please!"** or **"Please Date With Me!"**? (Plan uses the first.)

## Phase 1b: layout 1, "The Booking" (the copy)

A straight copy of the current program, with only these changes:

- [ ] `config.js` gets **sample content**: e.g. `MY_NAME: "Alex"`, `HER_NAME: "Beautiful"`, a demo second name with a visible hint (e.g. "Try: Demo"), generic quiz questions, generic letter, reasons and door messages.
- [ ] Sample photos for the secret room (placeholders), or the gallery section hidden for the demo.
- [ ] Music: no song by default, or a free-to-use track (the current song stays only on the real page).
- [ ] `Progress.KEY` changed to the new key (see golden rule).
- [ ] Title "Temporary Date Reservation System™" stays (it is the layout's personality); a small "Made with Date With Me, Please!" link back to the home page.
- [ ] Texts that say "her"/"he" in the copy: switched to neutral wording where easy, so anyone can use it for anyone.
- [ ] No name-hiding step in its build (no real name to hide).

---

## Build and publish

- [ ] `tools/build-dwmp.mjs`: inlines CSS/JS for the home page and the layout (same idea as `tools/build.mjs`), writes:
  ```
  dist-dwmp/index.html
  dist-dwmp/booking/index.html
  dist-dwmp/booking/assets/…
  dist-dwmp/_headers
  ```
- [ ] Add `dist-dwmp/` to `.gitignore`. (That is the only change to an existing file, and you can skip it if you prefer.)
- [ ] Deploy as a **separate Cloudflare Pages project** (e.g. `datewithmeplease.pages.dev`), never in the same project as the real page.
- [?] Should search engines list this one? The real page has `noindex`; the new public site probably *should* be findable.

---

## Phase 2 (later, not part of this plan): making it dynamic

Written down now so phase 1 doesn't block it:

1. **Make every text come from one data object.** The copy already reads almost everything from `CONFIG`, which helps. Phase 2 loads `CONFIG` from data instead of a fixed file.
2. **Creator form** ("Create yours"): names, the secret word for the gate, quiz questions, activities, dates, letter, reasons, photos. Live preview next to the form.
3. **Saving and sharing**, two options:
   - **No backend:** the settings are packed into the link (`…/booking/#data=…`). Free and simple, but no photos (too big for a link) and the secret word is only lightly hidden.
   - **Small backend** (e.g. Cloudflare Workers + KV/R2): short links, photos, and the person can see when the other person said yes. Needs a bit of privacy work.
4. **More layouts** under `layouts/`, each one reading the same kind of data.

---

## Order of work (phase 1)

1. Make the `dwmp/` folder and copy the current program into `dwmp/layouts/booking/`.
2. Replace personal content in the copy with sample content; change the storage key; check that the second name and photos are gone.
3. Build the home page.
4. Write `tools/build-dwmp.mjs` and check `dist-dwmp/` works by opening it in a browser.
5. Check the real page still builds and works exactly as before (`git diff` on the old files should be empty).

## Questions for you

1. Name: "Date With Me, Please!" or "Please Date With Me!"?
2. Demo music: none, or should I look for a free-to-use song?
3. Demo photos in the secret room: placeholders, or hide that section in the demo?
4. Should the demo keep the bear names and wording as close to yours as possible, or be more neutral (anyone → anyone)?

## Photo uploads (2026-11-28)

The creator lets people pick photos from their phone's gallery. They are shrunk on the phone (longest side 1600 px, JPEG) and uploaded to the site itself:

- `dwmp/worker.js` → copied to `dist-dwmp/_worker.js` by the build (Cloudflare Pages "advanced mode"). It handles `POST /api/photo` (store), `GET /p/<random>.jpg` (serve) and passes everything else to the static site.
- **One-time setup on Cloudflare:** create an R2 bucket (e.g. `dwmp-photos`), then in the Pages project: Settings → Bindings → add an R2 bucket binding named `PHOTOS` pointing at it. Redeploy.
- Photos only come from the gallery: there is no way to paste a photo link. Pages made from a link only show photos uploaded to this site (`/p/<random>.jpg`), so a link can't pull in pictures from anywhere else.
- On claude.ai the page keeps photos itself (the artifact's `assets` capability, saved as `/_blob/<id>`), but only for people who can edit that artifact (its owner and editors). The page also has to be published with `assets` in its capabilities.
- Without either one (no binding, opened from disk, or a claude.ai viewer who can't edit) the Choose buttons are greyed out with a note, and every spot shows a sample picture.
- Photo names are random and unlisted, but anyone with a page's link can open its photos. Anyone who finds the site can also upload photos (only JPEG/PNG/WebP, up to 3 MB each); add Cloudflare rate limiting if that becomes a problem.
- Every empty photo spot shows a sample picture (`assets/samples/`, made by `tools/dwmp-photos.mjs`), never the demo's photos.
