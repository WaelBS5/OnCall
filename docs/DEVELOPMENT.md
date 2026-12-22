# OnCall

Production is down. You're on call. A browser-based deduction game with thirty daily incidents, nine dedicated training cases and an optional four-step tutorial. All the services, customers and traces are fictional.

## Run locally

Use Node.js 24 and npm 11. From the repository root run

```sh
npm ci
npm run dev
```

Open the address printed by Vite. No credentials, account, backend or external gameplay APIs are needed. Fonts and illustrations are served locally. The first screen renders immediately and the remaining screens load in the background. This is a static site, with no offline reload guarantee.

## How to play

- **Daily** starts with six credits and eight deterministic queries. Inspect a service to find its related queries. Each reveal costs one. Use the timeline, journal and pins to compare clues for free.
- Choose one cause and one fix, optionally citing up to two opened clues. Review and submit once. **Scoring v2** awards 60 for the correct cause, 20 independently for the fix and 10 per distinct key clue cited with the correct cause. A blind solve earns at most 80. Resolving both parts counts as a win regardless of score. The postmortem shows the causal chain and missed clues.
- **Practice** uses its own repeatable scenarios. **Archive** offers published days before today, with separate replay saves. A challenge link like `/?challenge=2026-12-22` opens the same day's regular attempt if current, or a replay if past. Future and invalid dates return to the landing page. Only the date is shared in the link.
- **Shift** draws three distinct cases from training and previously published challenges, excluding today's case. Ten credits are shared with a six-credit ceiling per case. Return to the shift board to switch cases. Each response is final for the shift. Download a spoiler-free scorecard at the end. Completing all three updates your personal best out of 300. Restarting replaces the active run.
- **10-minute drill** is under Practice. It draws one training case. The timer continues across reloads, and expired attempts close without submission. Choose a new drill or return to unrestricted practice.
- **Profile** summarizes completed daily submissions in this browser. The calendar uses UTC. Current and best streaks count consecutive resolved days. Yesterday's streak carries forward until today is submitted or missed. Training, archive, tutorial and shift play never grant daily progress.
- Press J for the journal, D to diagnose and Escape to dismiss dialogs. Turn on optional sound in How to Play. Copy a spoiler-free score, download a PNG or copy a daily challenge link.

## Schedule and saves

Day #001 is 2026-12-22 UTC. The original seven dates through December 28 are frozen under schedule v1. Earlier preview days keep their seven-case rotation and P prefix. From day #008, v2 uses the absolute UTC day offset modulo its explicit 30-ID list. Case order in the library does not affect dates. The list repeats, so returning players may recognize cases. An open attempt remains bound to its starting date across midnight.

The original `oncall.v1.daily.*` and `oncall.v1.practice.*` storage keys remain. Completed v1 scores retain the original 70/20 plus up to 10 efficiency points. Open saves upgrade in memory to v2 and persist on the next change. Historical replays use `oncall.v1.archive.*`, Shift uses `oncall.shift.v1` and timed drills use `oncall.drill.v1`. Old practice data for daily cases stays local and is excluded from the new training list. Corrupt records are ignored. If storage is unavailable, progress lasts until reload. Clearing site data removes local history. There is no cross-device sync, trusted clock or anti-cheat. The client bundle contains future content and answers.

## Verify

```sh
npm test
npm run build
npx playwright install chromium
npm run test:ui
npm run preview
```

With a local Chromium executable, skip the browser download and run e.g. `CHROMIUM_PATH=/usr/bin/chromium npm run test:ui`. Browser tests serve the latest **dist** on port 4180, so rebuild after source changes. The suites cover the schedule, scoring, saves, migration, multiple tabs, shift, profile, sharing, practice, mobile layouts and a full rotation. GitHub Actions runs checks for pull requests targeting main or develop and supports manual dispatch. The workflow never publishes.

## Static deployment

Serve the contents of `dist/` at the root of an HTTPS origin. Keep query strings intact. No routing rewrite, runtime configuration or database is required. Revalidate index.html and use long immutable caching for hashed assets. Keep previous hashed chunks available for open tabs during updates. HTTPS or localhost enables browser clipboard access. Text selection is available if permission is denied. Vite preview is only for local testing.

The social preview in `public/social.png` is 1200 × 630. At deployment, use the final absolute HTTPS image URL for crawlers that require it, and add canonical and og:url tags for the chosen domain. Keep THIRD_PARTY_NOTICES.txt with distributed assets.

## Development

See [Incident authoring](INCIDENTS.md) for the content model, validation rules and safe schedule changes. The original brief in [ONCALL_PRD.md](../ONCALL_PRD.md) contains spoilers.
