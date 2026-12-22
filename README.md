# OnCall

A browser-based daily deduction game. Investigate a fictional outage, choose a root cause and a mitigation, then read the postmortem. No account, backend, paid service or runtime API keys.

## Run locally

Use Node.js 24 and npm 11. Run from the repository root.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. All gameplay, graphics and fonts run locally once loaded.

## Verify and build

```sh
npm test                  # Node test runner, rules and content
npm run build             # strict TypeScript check and Vite production build
npx playwright install chromium
npm run test:ui           # runs against dist on port 4180
npm run preview           # optional local production preview
```

If Chromium is already installed, skip the browser download and use e.g. `CHROMIUM_PATH=/usr/bin/chromium npm run test:ui`. Rebuild before browser tests after source changes. The tests use isolated contexts and a fixed UTC clock. They cover successful and unsuccessful submissions, depleted credits, saves, midnight rollover, practice, mobile overflow and clipboard behavior.

For static deployment, serve the contents of `dist/` at the root of an HTTPS origin. No server routes, environment variables or database are needed. Serve index.html with revalidation and allow long caching of hashed assets. HTTPS or localhost enables browser clipboard access. Players can also select the share text manually. The preview server is for local checks only.

## Rules and persistence

- Eight deterministic queries, six credits. Opening a new query costs one. Rereading, filtering and changing choices are free. There is no timer.
- Press J for the journal, D to diagnose and Escape to dismiss dialogs. Optional synthesized sound cues are off by default. Enable them for this tab in How to Play. Results can be copied or downloaded as spoiler-free PNGs.
- A correct diagnosis earns 70 plus floor(10 × unused credits / 6). A correct fix independently earns 20. Both are required for a resolved day. A lucky blind submission can earn 100.
- Day #001 is 2026-12-22 UTC. The day offset modulo the **seven** authored cases selects the incident. Earlier dates use positive modulo and a P prefix. Incidents repeat after one cycle. The open attempt stays tied to its starting date across midnight. Returning home picks up the current date.
- Daily submissions are final in this browser. Consecutive resolved dates build a streak. Yesterday’s streak carries forward until today is submitted or missed. Practice excludes today's case, can be reset after submission, and never counts toward a streak. Practice can spoil future repeats.
- Versioned localStorage entries are keyed by UTC date for daily play and by incident ID for practice. Reload and choose Resume or View result. Disabled storage falls back to memory. Clearing site data loses progress. No sync, anti-cheat or trusted clock is provided. Answers ship in the client.

## Code map and authoring

- `src/incidents.ts` defines the typed cases. Copy a case, give it a stable unique ID and write a short symptom-only brief with three metrics. Use a four-node chain or a five-node chain branching from the third service to the last two. Edges reference zero-based node positions.
- Supply eight unique queries in presentation order. Each tuple contains ID, category, target, label and revealed text. Include concrete evidence that distinguishes the correct diagnosis from plausible alternatives.
- Add five causes and four fixes. Each tuple contains ID, label and the explanation for a wrong selection. Leave that explanation empty for the correct option and reference its ID in `cause` or `fix`. Vary answer positions. Write the causal chain, recovery rationale and follow-up. Never reuse IDs for different meanings in a published case.
- `src/engine.ts` validates content and handles UTC scheduling, moves, scoring, save decoding, streaks and spoiler-free sharing. `src/storage.ts` stores each attempt. `src/main.tsx` manages navigation, `src/Workspace.tsx` handles investigation and diagnosis, and `src/Results.tsx` presents the report. `src/shared.tsx` provides native dialogs and shared controls. `src/Sky.tsx` draws a deterministic pixel skyline and `src/styles.css` handles layout.
- Run both suites and play the case before release. Changing pool length or order remaps dates and can invalidate prior saves. Version the schedule or migrate existing saves before changing an already published rotation.

The original product brief is in ONCALL_PRD.md and contains spoilers.
