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

## Optional modes

A timed drill uses one practice attempt and an absolute UTC deadline in `oncall.drill.v1`. Every action checks the deadline. The display is derived from the deadline so a suspended tab or reload does not pause the clock. Timeout ends the drill without submitting a guess. This is a local challenge and depends on the device clock.

The editor loads through a development-only dynamic import when the editor query parameter is present. It validates a full Incident, renders the normal play surface with in-memory state, and exports a JSON download only on request. The editor has no storage or repository write path. The production build eliminates the editor module.

## Future competition design

This section is a design proposal. Nothing here is provisioned or required to play.

### Trust and release boundaries

Keep the static client and existing single-player modes available. Put competitive challenges behind a separate, opt-in service. A published challenge manifest would identify a UTC slot, immutable content revision, rule version, start and close times, mode and public presentation fields. Keep solutions, unrevealed clues and future competitive cases on the server. Use fresh competition content, since the current static catalog is inspectable. Do not import browser scores into ranked results.

### State and requests

| Record | Identity | Atomic rule |
| --- | --- | --- |
| Competition | season, challenge, revision | Freeze content and rules when registration opens |
| Entry | competition, player | At most one ranked attempt per player and challenge |
| Event | entry, sequence | Append once with a client operation ID and expected revision |
| Result | entry | One immutable server-computed score and completion timestamp |
| Match | room, round | One roster, readiness cutoff, deadline and rule set |

A participant joins with an opt-in account identity or a temporary unranked guest session. A start request returns public context, an opaque entry ID, remaining credits, server time and current revision. On reveal, check ownership, phase and budget in the same transaction that records the clue. A repeated operation returns the recorded response. A repeated clue cannot cost a second credit. Stale revisions trigger a state refresh. On submission, verify that cited clues are unlocked, compute points with the pinned scoring version and finalize once. Rebuild public standings from immutable results so a failed leaderboard update can be retried safely.

### Multiplayer and fairness

For a race, match players by rules and content revision, wait for readiness and broadcast a future start timestamp. Use server deadlines and a resumable event stream with sequence numbers. Reconnects fetch a snapshot and missing events. A disconnect does not pause the shared clock. Hide other players’ evidence, answers and postmortems until the round closes. For a cooperative Shift, give the room one transactional credit ledger, attribute reveals to participants and require an explicit finalizer for each case.

Rank by score, then by a declared secondary criterion such as credits spent, and share ranks for equal outcomes. Avoid using network latency for ties. Rate-limit joins and submissions, use private profiles by default, collect only necessary identifiers, provide deletion controls and define a retention policy before release. Never infer a population or ranking from local play. Test concurrent last-credit reveals, replayed submits, mismatched versions, deadline races, reconnects and partial service failure before opening a ranked season.
