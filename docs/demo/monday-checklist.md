# Monday checklist (14 Dec)

## The night before
- [ ] `git fetch --tags && git switch --detach demo-final` on the presenter laptop.
- [ ] `npm ci`, then `npm run demo` once while online, so the build and the model are on disk.
- [ ] Backup video (about 2:30) on the laptop and on two USB sticks.
- [ ] Print: `architecture.md` (one A4 page), `script-cards.md`, the Q&A cards (`docs/qa/`).
- [ ] Laptop and phone charged; charger and HDMI or USB-C adapter in the bag.
- [ ] **Live tracing kit** (steps 7 and 8, see `script-cards.md`): two public Telegram channels the team controls
      (A and B). Post `tgbv/demo-samples/post-this-on-telegram.png` (the S1 screenshot: a fictional landscape mock-up)
      on A, forward that post to B, and post it a second time on B. Note the three post links. Keep a fourth post on B
      ready to delete during the demo.
- [ ] `apps/api/.env` holds the team's Anthropic key (for "Also ask the AI model"); never commit it.
- [ ] Copy `tgbv/demo-samples/ai-made-face-1.jpg` (a StyleGAN face: nobody real) to the laptop's Pictures folder.

## At the venue, before the sprint (0:00 to 0:20)
- [ ] Stop other projects that use Docker or ports 5173 and 8000 (they caused the test flakes).
- [ ] `npm run setup:check` prints OK.
- [ ] `npm run demo` with Wi-Fi **on** (steps 7 and 8, and the AI model option, use the internet; everything else
      runs on the laptop). Open `http://localhost:8000/demo`; it loads.
- [ ] Check the venue Wi-Fi or a phone hotspot opens `https://t.me/s/<channel A>` in Chrome. If neither works, skip
      steps 7 and 8 and show them in the backup video.
- [ ] Click "Load" on all six scenarios: each opens without an error.
- [ ] Run the seven beats once from `/demo`, in order, and the eight selected steps.
- [ ] Exit from any screen: the page leaves in under 2 s (offline: a blank page).
- [ ] Chrome at 1440 px, zoom 110%, bookmarks bar hidden, notifications off, other tabs closed.
- [ ] DevTools network panel ready to show only localhost, if a juror asks (true for every step except 7 and 8 and the
      AI model option, which send only fingerprints, links or the question, never the picture).

## Sprint (0:20 to 1:30), only from `demo-final`
- [ ] One extra from the agreed menu (spec 10.5), on its own branch, or none.
- [ ] Merged only if the six scenarios and seven beats still pass.

## Freeze and pitch (1:30 to 3:00)
- [ ] `npx playwright test e2e/demo.spec.ts --workers=1` passes.
- [ ] Re-record the backup video only if a change was merged after `demo-final`.
- [ ] One full spoken run with the stopwatch: demo inside 1:15 to 3:15.
- [ ] Q&A practice with the cards.

## During the pitch
- [ ] Say "fictional data" once at the start of the demo.
- [ ] If a screen breaks: Back to `/demo`, reload the beat; if the laptop fails, play the video.
