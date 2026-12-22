# How OnCall works

OnCall is a static React application. Vite bundles the game and TypeScript checks the contracts. Local artwork, fonts and authored telemetry keep play independent of third-party APIs.

## From calendar to report

1. **Selection.** The UTC day determines the daily incident through explicit schedule versions in `src/engine.ts`. Published challenge URLs are validated as calendar dates before any attempt is loaded. A valid date selects today's daily or a separately keyed historical replay. Future and malformed links fall back to the landing page.
2. **Content.** `src/incidents.ts` combines seven original scenarios with the compact cases from `src/catalog.ts`. Stable IDs connect queries, answer options, citations and postmortems. `src/Telemetry.tsx` contains authored comparison groups and time series. Only unlocked queries mount their details during play. See [authoring](INCIDENTS.md).
3. **Investigation.** `src/main.tsx` connects storage with screens loaded on demand. The investigation screen owns temporary UI state such as the active service and filter. The engine's move function validates operations and returns the previous attempt for invalid moves. The ordered reveal list doubles as the timeline. Budget is derived from its length. Neither pins nor the citation list can reference unopened queries.
4. **Submission.** Both options must exist in the current incident. At most two citations may be selected. A final submission freezes the choices, timestamps completion and computes the result. Stored completions are verified against the scoring formula for their version. The report reconstructs the chain in authored order. Exports draw only public fields, independently of the visible postmortem.
5. **History.** `src/profile.ts` derives daily statistics from records by UTC date. `src/shift.ts` operates on a separate collection of three attempts and enforces a global cap in addition to the per-case cap. Only a completed shift can update its personal best.

## Persistence boundaries

| Mode | localStorage key | Daily statistics |
| --- | --- | --- |
| Daily | oncall.v1.daily.YYYY-MM-DD | Yes |
| Training | oncall.v1.practice.ID | No |
| Archive | oncall.v1.archive.YYYY-MM-DD | No |
| Shift | oncall.shift.v1 | No |
| Tutorial | None | No |

Key namespaces are independent of scoring versions. Reloading a completed v1 attempt preserves the original 70/20 efficiency formula. Unfinished attempts gain empty pins and citations under v2. Decode checks dates, incident IDs, choice IDs, duplicate reveals, limits, citation membership and result consistency. If persistent storage fails, an in-memory copy supports the current tab. The browser storage event updates other tabs. This is best-effort synchronization without transactions across simultaneous writers.

## Delivery and trust

The shell loads first. Secondary screens are requested after the first paint or on navigation. A date link has no secret or privileged meaning. The bundle includes all solutions, the client's clock is authoritative locally and records can be edited. Scores are appropriate for personal play and friendly comparisons. There is no remote leaderboard, tracking, authentication or external submission mechanism.

For reproducible verification and deployment see [development](DEVELOPMENT.md).
