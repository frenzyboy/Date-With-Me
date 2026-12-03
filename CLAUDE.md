# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A single shareable web page, the "Temporary Date Reservation System™". It's a playful step-by-step booking wizard that ends by asking someone out on a date. There's no login or backend. See [PLAN.md](PLAN.md) for the original concept, [PLAN-V2.md](PLAN-V2.md) for the checkpoint/pacing redesign and extras, [PLAN-V3.md](PLAN-V3.md) for the 10-step booking, and [PLAN-HANNAH.md](PLAN-HANNAH.md) for her home screen after the yes.

## Layout

```
index.html            head tags + page markup only; links the CSS and JS below
css/
  base.css            theme tokens, reset, card, typography, buttons, fields, pacing helpers, music button
  steps.css           step-specific styles: checkpoint, tiles, terms, final question, ticket, secret room
  bear.css            the bear's mood toggles, extras (rain, plead) and animations
  extras.css          envelope, intro, corner bear, easter egg, pickup stars, share button, room letter/countdown/flip cards/door
  gallery.css         secret room photo sections (wall, instant photos, outfit fan, scratch card) and the big photo viewer
  home.css            her home screen: tiles, my ticket, photos, minigames, replay bar, viewer download button,
                      visit chips, note of the day, open-when letters, coupons, write back, inbox
  responsive.css      phone tweaks and reduced motion
js/                   plain scripts (not modules), loaded in the order index.html lists them
  config.js           CONFIG: all names, texts, activities, dates, terms, speed — edit content here
  lyrics.js           lyrics used by the selfie portrait
  core/               name-lock (hashed name check), helpers, Pacer, Mascot (bear SVG), Wizard, MusicPlayer,
                      Downloads, Confetti, Sfx, Progress, Keepsake (her visits/coupons/notes, + db), Buddy (corner bear), EasterEgg, Share
  steps/              Intro (envelope), NameGate (1), BearName (2), ApplicantForm (3), PhotoBooth (4), Quiz (5),
                      ChoiceTiles (6, 9), MoodSliders (7), PickupLines (8), HeartGame (10), SignaturePad (11),
                      FinalQuestion + RunawayButton (12), Gallery + Lightbox + ScratchCard (room photos), SecretRoom (after the ticket),
                      extra-games (MemoryMatch, ScratchGame, FeedBear), Minigames, LilyBouquet, Covers,
                      home-extras (OpenWhen, Coupons, WriteBack, Inbox), HannahHome (her home screen)
  render/             PortraitRenderer, TicketRenderer (canvas images)
  app.js              App: creates everything, connects the pieces, saves/restores progress; `const app` is global for testing
tools/build.mjs       joins everything into dist/index.html and hides her second name
BMusic/               background song
images/hannah/        her photos in 4 batch folders (CONFIG.room.gallery) and ticket/ticket.webp (CONFIG.home.ticket.image)
media/covers/         song-N.mp4 and piano-N.mp4 (+ piano-N.webp posters) for the Covers screen, copied from Video/
```

## Working on it

- Open `index.html` directly in a browser to test; no server needed. Add `?speed=0.3` to the URL to click through faster.
- Progress is saved in the browser (localStorage), so a reload continues where you left off. Add `?reset=1` to start fresh.
- The JS files share one global scope, so a file can only use classes/consts from files loaded before it. When adding a file, add its `<script>` tag in `index.html` in the right order.
- Keep `index.html` free of `<html>`/`<head>`/`<body>` tags: the artifact publish step wraps the page.
- Don't write her second name anywhere except `CONFIG.SECOND_NAME`: the build fails if it appears elsewhere in the output as a whole word, spelled exactly as in the config, or anywhere in a file name under `images/` or `BMusic/` (those paths are public).
- Progress keys live in `Progress` (`KEY`, `REPLAY`, `MODE`, `GAMES`, `EXTRAS`); `?reset=1` and "Start over" clear all five.

## Publishing

Artifact pages must have CSS and JS inline, so publish the built file, not `index.html`:

1. `node tools/build.mjs` → `dist/index.html` (gitignored). It replaces `SECOND_NAME` with `NAME_LOCK` hashes.
2. Publish `dist/index.html` to the existing artifact URL, with `BMusic/…mp3`, every photo in `CONFIG.room.gallery`, `CONFIG.home.ticket.image` and every file in `CONFIG.home.covers` in `files` (same paths; already stored on the artifact, so only new or changed photos need sending). Capabilities (already declared, keep them): `downloads`, `user` (scopes `profile`) and `db` with rules root and `visitors` read/write `admin`, `visitors/{self}` read/write `interact` (Keepsake).

### Cloudflare Pages (the public link)

`node tools/build.mjs` also copies `BMusic/`, `images/` and `media/` into `dist/` and writes `dist/_headers` (asks search engines not to list the page). Deploy the whole `dist/` folder: direct upload in the Cloudflare dashboard, or `npx wrangler pages deploy dist`. If Pages builds from the GitHub repo instead, set the build command to `node tools/build.mjs` and the output directory to `dist`. Never serve the repo root: `js/config.js` has her second name in plain text.

## How it works

- Each step is a `<section data-step="N" data-key="…">`: gate, bearname, applicant, photo, quiz, activity, mood, pickup, schedule, game, terms, final, then ticket. Every section except the last (the ticket) counts toward progress (`Wizard.total`, currently 12). Code refers to steps by `data-key`, so adding or reordering steps only means renumbering `data-step`. On first visit a step's children fade in one by one and headings type out (`Pacer.reveal`). `CONFIG.speed` scales every wait.
- Texts go through `fill()`: `{me}`, `{name}` (her second name, known only after the gate), `{letter}`, `{bear}`/`{Bear}` (the name she gives the bear, from `RUNTIME`).
- Bear moods are CSS-driven: every face part has class `f` plus `on-<mood>`, and `Mascot.set(mood, extra)` swaps the class on the `<svg>`. Moods: nervous, sad, happy, angry, think, suspicious, shocked, bouncer, camera, covered. Extras: `rain` (cloud), `plead` ("please" sign).
- Every visit opens with a sealed envelope (`Intro`) until she has passed the gate; the gate starts after she taps it. Tapping the title at the top ("Temporary Date Reservation System™") 5 times quickly replays the envelope without touching her progress.
- Step 1: the bouncer bear checks her second name with `NameLock` (hashes of the name and of it with up to 2 letters removed): thinking scan → angry on wrong, "almost" when close, hint after 3 misses → two "are you sure?" checks → happy, then the welcome notice.
- The corner bear (`Buddy`, `CONFIG.buddy`) shows on steps without their own bear and reacts to her picks.
- Step 12 (final) runs fake processing, a "needs a moment to be brave" pause, then types the question in two parts. The No button dodges (`position: fixed` at random spots), the bear gets sadder (rain at 3 tries, sign at 5), and No turns into a second Yes after enough tries.
- The ticket image (`TicketRenderer`) grows with its rows and includes her Polaroid selfie and signature when present. A "Send it to {me}" button (`Share`, `CONFIG.share`, currently turned off with `enabled: false`) shares the ticket image or opens WhatsApp.
- Her home screen (`#home`, `HannahHome`, `CONFIG.home`): after a saved yes, a reload opens it (not the room). Tiles: My ticket (`CONFIG.home.ticket.image` as is; the drawn ticket if the file is missing), Try the invitation again (replay), Photos (all room batches + the ticket, `Lightbox` with download), Minigames, Secret room. Its screens (`#home`, `#homeTicket`, `#homePhotos`, `#homeGames`, `#homeGame`) are not `data-step` sections. Once she is home, `App.collect()` returns the frozen snapshot (`app.frozen`), so nothing on the home screen can change her booking.
- Replay: the tile sets `Progress.MODE` to "replay" and reloads; the page then uses `Progress.REPLAY` for progress, skips the name gate (`gate.pass()` with her saved second name) and ends on a replay ticket with "Back home" (`#replayEnd`, `#replayBar`), which clears the replay and reloads.
- Minigames (`Minigames`): the step games run on their own by moving their elements into `#gmMount` and back (`borrow`); each step class has small hooks for it (`HeartGame.onEnd/stop`, `Quiz.reset/onDone`, `RunawayButton.reset/onYes/onGiveUp`, `PickupLines.reset/onDone`). The photo booth game has its own file input so her real selfie is untouched. New games are in `extra-games.js`. Best scores are in `Progress.GAMES`, with the scoreboard data (plays, top 5 with dates) in its `_stats`: the 🏆 Scoreboard table on the games list and a Top 5 under each scored game (`score` in `CONFIG.home.games.list`; Catch the hearts also lists `CONFIG.game.myBest`).
- Covers (`#homeCovers`, `Covers`, `CONFIG.home.covers`): song covers play as sound only on a cassette player (`<audio>`), piano covers are a recital: a stage with curtains (`#cvStage`) above a drawn keyboard (`#cvKeys`). Each white key is one cover: pressing it plays a note, opens the curtains and plays the cover on the stage, then the next one plays. After the last cover the curtains close. "Watch it big" opens the cover in `#vbox`. The background song pauses while one plays. Publish `media/covers/*` with the page.
- Lilies (her favourite flower) on the home screen: `LilyBouquet` (`js/steps/lily.js`, `CONFIG.home.lily`), a bouquet of 7 lilies where one more opens on every day she visits; taps show notes. Plus petals drifting behind `#home`.
- Keepsake (`js/core/keepsake.js`, `Progress.EXTRAS`): her visit days, coupons used, notes and letters opened. Always in the browser; on claude.ai also in the artifact's `db` (doc `visitors/<user id>`) when she can write there, which needs her signed in and invited as an Editor. Without it everything still works and notes/coupons go to WhatsApp (`CONFIG.share.whatsapp`).
- Home extras (`js/steps/home-extras.js`, `CONFIG.home`): visit chips (`streak`) and the note of the day (`daily`, picked by date) on `#home`; screens `#homeLetters` ("Open when…", `letters`), `#homeCoupons` (`coupons`, two taps to use, stamped), `#homeWrite` (`write`: saved for him with db, else WhatsApp), and `#homeInbox` (`inbox`: only the artifact's owner gets the tile; `#inbox` in the link opens it).
- The secret room (`#room`, `SecretRoom`) opens from a button under the ticket or the home tile. It is not a `data-step` section, so it does not count in `Wizard.total`. It has the sealed love letter, a countdown + .ics calendar file, the photo carousel, "reasons I like you" flip cards, notes, a prank door that only opens after 5 taps (a frog saying sorry, `CONFIG.room.prank`), and a door marked "you don't need to open this one" that opens to a more personal message (`CONFIG.room.door`), and "the last door" at the very end with another message (`CONFIG.room.lastDoor`); texts in `CONFIG.room`. Its back button goes to her home screen once she has said yes ("Back to registration", to the ticket, only before that).
- A "Start over" button (`.js-restart`, `CONFIG.restart`) under the ticket and in the secret room needs a second tap, then clears saved progress and reloads from the envelope.
- In the secret room the letter and doors open one at a time (`SecretRoom.oneAtATime`); the two message doors play a knock-knock joke first (`knock` in `CONFIG.room.door` / `lastDoor`), with her answers as buttons.
- Tapping any bear 10 times quickly opens the `EasterEgg` message.
- `Progress` saves a snapshot from `App.collect()` after every interaction; `App.restore()` puts it back and goes to the saved step.
