# PLAN-HANNAH: Hannah's place

> **Status (2026-12-02):** steps 1–6 built and tested in headless Edge (home screen and routing, my ticket, photos, replay, all 5 existing games standalone, memory match, scratch to reveal, feed the bear). Step 7: `node tools/build.mjs` passes and the dwmp build is byte-for-byte unchanged; published to the claude.ai artifact for testing (still private), Cloudflare Pages not deployed yet. Step 7 (covers) built with the recommended defaults: song covers as sound on a cassette player, piano covers as video cards, placeholder titles, no download, recording order. Added since: step 9 (Date With Me, Please! as the starting page + Hannah's link in the admin), to do last. Used the recommended choices for the open ones: the name gate does not replay, the ticket image is shown as it is, Photos = the 4 batches + the ticket.
> Changed on the way: the ticket image was renamed to `images/hannah/ticket/ticket.webp` (its old name contained her second name; the build check missed it because of the `_1` after it, and now also checks file names). The image itself still shows her full name, and it is only 245 px wide.

## Goal

A space only for Hannah, opened after the invitation was accepted (she said yes and has a ticket). From one home screen Hannah can:

1. **See the ticket** (the image now in `images/hannah/ticket/`), open it big and download it.
2. **Try the invitation again**, from the envelope to the final question, **without losing** the real yes, ticket or secret room.
3. **View the photos directly**, without walking through the secret room's letter and doors.
4. **Play the minigames** on their own, any time, with a best score kept.
5. Still open the **secret room** as before.

## What is not touched

- **`dwmp/` (Date With Me, Please!, the site for other users) is not changed by steps 1–7**: no files, routes, database or build. Only step 9, at the very end, touches it (the admin's Hannah tab and which page opens first). `tools/build-dwmp.mjs` already refuses any output that mentions `images/hannah`, so nothing of Hannah's can leak there.
- The other people's booking layout (`dwmp/layouts/booking`) stays a sample-text copy, as PLAN-DWMP.md says.
- Hannah's second name stays only in `CONFIG.SECOND_NAME`; the build check (`checkClean`) keeps guarding it. (Checked: the ticket file name does not contain it.)

## Where it lives (recommendation)

**Inside Hannah's original page, as a new home screen** ("Hannah's place") that replaces the current "after yes, a reload opens the secret room directly". It is reached only after the name gate and the yes, so it is private in the same way the secret room is today, and it uses the same files, music and bear.

Other options, and why not:

| Option | Why not (for now) |
|---|---|
| A separate `/hannah/` page on the same Cloudflare site | Needs its own name lock and its own copy of the progress check; easy to open by guessing the URL; two pages to keep in step. |
| A Hannah area inside `dwmp/` with a login | Breaks "don't touch the page for other users": new routes, database rows, and Hannah would need an account and a password. |

## The home screen

One screen with the happy bear, a short greeting ("Welcome back, Hannah"), and five big tiles (two columns on a phone):

| Tile | Opens | Built from |
|---|---|---|
| 🎟️ My ticket | the ticket image big, with **Download** and the date/time/activity she chose | the new `images/hannah/ticket/…webp` (shown as is); the live `TicketRenderer` image as a fallback if the file is missing |
| 💌 Try the invitation again | the whole invitation from the envelope, in **replay mode** | the existing `Wizard`, steps and `Intro` |
| 📷 Photos | all photos by batch, tap to view big, swipe, download | the existing `Gallery` + `Lightbox` (the room's photo sections), on their own screen |
| 🎮 Minigames | the games list (below) | the existing step classes, run outside the wizard |
| 🚪 Secret room | the room exactly as today | `SecretRoom`, unchanged |

Each screen has a "Back home" button. The corner bear (`Buddy`) can greet her on the home screen.

## Try the invitation again (replay mode)

- Starts the wizard from the envelope with **its own saved progress** (`Progress.KEY + "-replay"`), so the real yes, ticket and room stay as they are.
- The name gate is skipped in a replay (she has already passed it), or plays once for fun; see Decisions.
- At the end (the yes and a new ticket), a banner says "That was a replay, your real ticket is still safe" with **Back home**. The replay ticket can still be downloaded.
- The existing "Start over" (`CONFIG.restart`, clears everything) stays where it is, behind its two taps.

## Photos without the secret room

- A **Photos** screen with the 4 batches as sections (the same captions as in the room), plus the ticket at the top.
- Tap → the existing `Lightbox` (big view, swipe or arrows, download).
- The secret room keeps its own photo sections; both screens read the same `CONFIG.room.gallery`, so a new photo appears in both.

## Minigames

The games already exist inside the invitation steps. Each becomes playable on its own, with a "Play again" button and the best score saved in this browser:

| Game | From | Best score kept |
|---|---|---|
| Catch the hearts | step 10, `HeartGame` | hearts caught |
| The quiz | step 5, `Quiz` | right answers |
| Catch the "No" button | step 12, `RunawayButton` | tries until it gives up |
| Pickup lines | step 8, `PickupLines` | favourite line |
| Photo booth | step 4, `PhotoBooth` | the last Polaroid (download) |

New games (suggestions, pick any or none):
- **Memory match** with her own photos (pairs of cards, flip two at a time).
- **Scratch to reveal** a random photo or message (reuses the room's scratch card).
- **Feed the bear**: tap hearts falling into the bear's paws; the bear's mood changes with the score.

## Files

| Change | Files |
|---|---|
| New | `js/steps/hannah-home.js` (home screen + tiles), `js/steps/minigames.js` (runs a step's game on its own), `css/home.css` |
| Change | `index.html` (a `<section id="home">` and the new `<script>`/CSS tags in load order), `js/app.js` (after yes → home instead of room; replay mode), `js/core/progress.js` (a key per mode), `js/config.js` (`CONFIG.home`: greeting, tile texts, game list, ticket image path), the game step classes (a small "standalone" entry point each, behaviour unchanged inside the wizard) |
| Build | `tools/build.mjs`: copy `images/hannah/ticket/` to `dist/` like the other photos; the artifact publish sends the ticket image too |
| Not changed | everything in `dwmp/`, `tools/build-dwmp.mjs`, `wrangler.toml`, the database |

## Steps (each ends with a check)

1. **Home screen + routing.** After a saved yes, a reload opens Home (not the room); tiles open the room and come back. Check: fresh visit still starts at the envelope; a "yes" visit opens Home; `?reset=1` still resets.
2. **My ticket.** Tile shows the image, opens big, downloads. Check: works on a phone; missing file falls back to the rendered ticket.
3. **Photos screen.** All batches, lightbox, download. Check: same photos and captions as the room; the room still works.
4. **Replay mode.** Separate progress; banner at the end; back home. Check: after a full replay the real ticket number, date and room are unchanged.
5. **Minigames.** Each game standalone with play again and best score. Check: each game still behaves the same inside the wizard.
6. **New games** (only the ones chosen).
7. **Covers 🎵** (song covers + piano covers, see the section below). Check: every cover plays on a phone; the background song pauses while one plays and comes back after; nothing loads until she taps; the build still passes the second-name check.
8. **Build and publish.** `node tools/build.mjs`, second-name check passes, ticket and covers copied; then the artifact and Cloudflare Pages. Check: `npm run build` (dwmp) output is byte-for-byte unchanged.
9. **Last: Date With Me, Please! opens first, Hannah's invitation from the admin.** See the section below. Check: the main link opens the Date With Me, Please! home page; Hannah's page is not linked from any public page; in the admin, the Hannah tab has a link that opens her invitation; logged out, the link can't be seen.

## Step 7: Covers 🎵 (song covers and piano covers)

**What's in `Video/`** (checked in a browser):

| Batch | What it is | Clips | Length | Size |
|---|---|---|---|---|
| Batch1 | **Song covers**: screen recordings of a voice/audio app, only a waveform on a dark screen, so the picture adds nothing | 4 | 42–61 s | ~3 MB total |
| Batch2 | **Piano covers**: real video, hands on the keys in a dim room with a lamp | 4 | 35–41 s | ~46 MB total (10–14 MB each) |

All are portrait phone videos (480×848 to 720×1280).

**On the home screen:** a sixth tile, **🎵 Covers** ("Songs and piano, just for you"), which opens one screen with two parts. (Six tiles fill the 2-column grid evenly, so the Secret room tile is no longer full width.)

**1. Song covers 🎤: a little cassette player** (recommended, because the video is only a waveform)
- Shown as a playlist, not as videos: each row has a big round ▶ button, the song title, its length, a progress bar you can drag, and the bear with headphones (`happy` mood) that bobs while it plays.
- At the top, a cassette tape drawn in CSS: its two reels turn while a song plays, and its label shows the song title.
- It plays the sound of the mp4 through one hidden `<video>` element (no conversion needed). "Next" starts the next song by itself; tap again to pause.
- Optional: show the waveform video small inside the cassette window instead of hiding it.

**2. Piano covers 🎹: a recital (built; it replaced the first idea, a grid of video cards)**
- A small stage with red velvet curtains and a gold lamp bar, and a drawn piano keyboard below it. Each white key is one cover (#1–#4 with its length). The black keys are only decoration.
- Pressing a key plays its note (C, E, G…), the curtains open and the cover plays on the stage, inline (`playsinline`). Pressing the same key pauses or resumes it. "Now playing: …" shows under the stage.
- When a cover ends, the next key plays. After the last one, the curtains close, a line says "That's the whole recital. Encore?", confetti falls and the background song comes back.
- "Watch it big ⛶" opens the same cover, at the same moment, in the dark viewer: swipe or arrows for the next one, Esc or × to close.

**Music:** while any cover plays, the background song (`MusicPlayer`) pauses, and it starts again when the cover ends or she leaves the screen (unless she had muted it). Only one cover plays at a time.

**Data use and speed:** nothing downloads until she taps (`preload="none"`); the stage only loads the small poster of the cover being played. The posters are made once from the videos (a frame each, saved as small `.webp` files) with a script that uses Edge like the tests did, because there is no ffmpeg on this PC.

**Files**
- Move and rename (the current names have spaces, `~` and brackets): `media/covers/song-1.mp4`…`song-4.mp4`, `media/covers/piano-1.mp4`…`piano-4.mp4`, `media/covers/piano-1.webp`… (posters). The original `Video/` folder is left as it is.
- `CONFIG.home.covers`: titles, lines and file paths for each cover (`{ src, poster, title, note }`), screen texts, tile text.
- New `js/steps/covers.js` (the player and the viewer), styles in `css/home.css`, a `<section id="homeCovers">` in `index.html`, one tile in `CONFIG.home.tiles`.
- `tools/build.mjs`: copy `media/` into `dist/` too (and check its file names for her second name like the others). The artifact publish sends the 8 videos and 4 posters (~50 MB in all: under the 32 MB per file and 64 MB per publish limits).
- Not changed: `dwmp/`.

**To decide before step 7**
1. Whose voice and piano are they (yours or hers)? That decides the texts: "Songs I sang for you" or "Your voice, on repeat".
2. The song titles for all 8 (or "Cover #1…" until you send them).
3. Song covers: sound only with the cassette (recommended), or show the waveform video too?
4. Should she be able to download the covers (a ⬇ button), or only play them here?
5. Order: as recorded (by date in the file name), or your own order?
6. Optional: the piano videos are 10–14 MB each. If phone data matters, they can be made smaller (needs ffmpeg installed once).

## Step 9 (last): Date With Me, Please! as the starting page, Hannah's link in the admin

**Status: built (admin side).** The Hannah 🔒 tab now opens first after an admin logs in (a `#dashboard` etc. in the address still opens that tab). At its top is a card "Her invitation 💌" with **Open Hannah's invitation 💌** (new tab) and **Copy link**. The address comes from `GET /api/admin/hannah/link` (admin only, `private, no-store`), which reads the `HANNAH_URL` setting: in `.env` on the PC (set to the claude.ai artifact link), and live it must be added once with `npx wrangler pages secret put HANNAH_URL`. Without it the card says no link is set. Decided: her address is the claude.ai artifact link; the main domain stays Date With Me, Please!; both Open and Copy.

**Goal.** The main link opens **Date With Me, Please!** (the `dwmp/` home page), not Hannah's invitation. Her invitation keeps its own address, and the admin can open it from the **Hannah 🔒** tab, next to her photos.

**How (recommended).**
- **Starting page:** the main Cloudflare address serves `dist-dwmp/` (its home page `/` is already Date With Me, Please!). Hannah's page stays a separate deploy of `dist/` on its own address (its own Cloudflare Pages project, or the claude.ai artifact link). The two builds stay apart, so `checkClean` still keeps everything of hers out of `dist-dwmp/`.
- **The link in the admin:** a button "Open Hannah's invitation 💌" at the top of the Hannah tab (`dwmp/admin/index.html`, `dwmp/js/admin.js`), opening in a new tab. Optional: a second "Copy link" button.
- **Keep the address private:** the admin page is a public file (only `noindex`), so the URL is **not** written into it. It comes from a setting on the server (`HANNAH_URL`: in `.dev.vars` locally, as a Cloudflare secret live) and is sent only after the admin login is checked: one more field in `GET /api/admin/hannah/photos`, or a small `GET /api/admin/hannah/link` (`dwmp/server/hannah.js`, `cache-control: private, no-store`).
- **Still clean:** the link text says "Hannah" only. The URL must not contain `images/hannah` or her second name (both still fail the dwmp build), and it isn't in any built file anyway.

**Files.** `dwmp/admin/index.html`, `dwmp/js/admin.js`, `dwmp/server/hannah.js`, `.dev.vars` / `.env.example` (`HANNAH_URL=`), the deploy notes in CLAUDE.md / PLAN-ADMIN.md. If the starting address changes: the Cloudflare Pages project settings (which project the main domain points to).

**To decide before step 9.**
1. Hannah's address: a separate Cloudflare Pages project (e.g. its own `*.pages.dev`), or the claude.ai artifact link?
2. "Starting page": the main domain opens Date With Me, Please! (recommended), or should something inside Hannah's page lead there too?
3. Only "Open", or also "Copy link" on the Hannah tab?

## Decisions to make

1. **Where**: inside the original page as the new home screen (recommended), or a separate `/hannah/` URL?
2. **After yes**: should a reload open the new Home (recommended) or still the secret room?
3. **Replay**: keep the real yes and ticket safe in a separate replay (recommended), or should "try again" really restart everything? Should the name gate play again in a replay?
4. **Ticket**: show the image you added as it is (recommended), or the live-rendered ticket?
5. **Minigames**: which of the existing five, and which new ones (memory match, scratch to reveal, feed the bear)?
6. **Photos**: only the 4 batches + the ticket, or also the Polaroid selfie and signature from her invitation?

## Step 10: extras (built 2026-12-03)

Chosen from the idea list: 1 "Open when…" letters, 2 a note for every day, 4 coupons, 6 lilies that grow, 10 she can write back, 11 visit streak.

- **Keepsake** (`js/core/keepsake.js`, `Progress.EXTRAS`) keeps her visit days, coupons used, notes and letters opened, in the browser and, on claude.ai, in the artifact's db (`visitors/<her user id>`), merged both ways so nothing is lost.
- **Home screen:** visit chips (🔥 days in a row, 💗 visit day, 🌸 lilies), a "Today's note" card (31 lines, a different one each day), and the bouquet now has 7 lilies: one opens per day she visits.
- **New tiles:** ✉️ Open when… (6 letters), 🎫 Coupons (8, some usable more than once; two taps, then a stamp and a "Tell {me} on WhatsApp" link), 📝 Write to {me} (saved for him with the db, otherwise WhatsApp with the note ready; she keeps a copy), and 📬 Inbox for him only.
- **All texts are samples** in `CONFIG.home.daily`, `.letters`, `.coupons`, `.write`: change them to your own words.

**For the db to work** (notes and visits reaching him): she opens the claude.ai link signed in to claude.ai, and he invites her by email as an **Editor** in the share menu (claude.ai only lets the owner and Editors save data on a personal plan). Otherwise everything stays on her phone and WhatsApp carries notes and coupons. Set `CONFIG.share.whatsapp` to his number so WhatsApp opens his chat directly.

Tested in headless Edge at phone size (29 checks: chips, streak, lilies by day, letters, coupons with multi-use, write without db, reload on the same day). Not testable here: the db path and the Inbox, which need claude.ai.
