# OnCall — Product Requirements Document

**Version:** 0.1 · Browser MVP · December 2026  
**Build brief:** One autonomous Codex session, approximately three hours.  
**Tagline:** Production is down. You're on call.

## 1. Product vision

OnCall is a free, browser-based daily deduction game for software engineers. Every day, players receive the same fictional production incident and must find its root cause within a limited investigation budget. They inspect evidence, form a hypothesis, choose a mitigation, and compare shareable results with friends. It should feel like a compact strategy/puzzle game inside a fictional operations center, not a generic technical quiz, dashboard template, or certification exam.

The first release is intentionally small. A polished, coherent gameplay loop matters more than a large content library, fancy infrastructure, or a full social network.

### Target players

- Software engineers, SREs, DevOps engineers and engineering students.
- Curious people who understand basic web applications but do not necessarily know distributed systems deeply.
- People looking for a satisfying 3–8 minute break and a challenge to share with colleagues.

### Product principles

1. Same daily incident, same initial state and evidence for everybody.
2. Investigating is gameplay: scarce actions force players to think before clicking.
3. Evidence is concrete and internally consistent. Players solve the incident, not guess the author's favorite answer.
4. Losing is instructive, not punishing. An explanation is always available when a round ends.
5. Instant access: no signup, AI calls, downloads, training screens, or paid server needed for the MVP.
6. No forced countdown or engagement manipulation. Players can stop or resume; replay comes from fair puzzles, discovery, and mastery.

## 2. Scope for the three-hour MVP

### P0 — Must ship

- Landing screen with the current daily incident number, short pitch, Play Daily, and How to Play.
- Full-screen playable incident view with fictional company context, system topology, incident symptoms, and an evidence inspector.
- Six investigation actions per attempt. Evidence is unlocked one action at a time; rereading it is free.
- Five actual diagnosis options per incident, one root cause; after choosing a diagnosis, select one of four possible mitigations and lock in both. No retry on the daily submission.
- Results screen with victory/partial success/failure, actions spent, points, explanation, correct mitigation, spoiler-free share card and copyable text.
- At least three complete, distinct, authored incidents; one is available as today's puzzle, the others as practice puzzles where their history is separate from daily mode. Daily rotation is deterministic and does not require a server.
- Save ongoing daily state and completed result in localStorage. Reload resumes without losing actions. Keep an accurate local streak of consecutive solved distinct daily dates; practice never affects streaks.
- Mobile and desktop layouts; keyboard-accessible buttons; readable logs, focus states, useful feedback; resilient empty/error states.
- Static deployment-ready app, README, testable simulation logic, a clean production build.

### P1 — Only after all P0 passes

- Four more authored incidents to expand the pool to seven; optional sound (off by default); subtle animation; visual result export; practice archive; dark/light theme; keyboard shortcuts.

### Explicitly out of scope

- Production/backend services, live observability APIs, authentication, payment, real cloud infrastructure, LLM inference or AI-generated runtime incidents, CUDA/GPU features, multiplayer, public leaderboards, real-company cases, and arbitrary terminal commands. Do not invent fake rankings, global counts, or user analytics.
- Do not spend the three-hour session setting up a domain, publishing without user permission, or buying dependencies or services. Prepare for deployment instead.

## 3. Core gameplay

### Start

The landing page shows the current incident, high-level severity and a short challenge. The player clicks **Investigate**. No account or onboarding modal blocks play. A first-time hint explains: investigate up to six clues, diagnose the cause, choose a fix. An optional How to Play panel explains tool costs, scoring, and practice mode.

### Investigate

The scene contains a small, readable architecture (4–7 components) with service health, request paths and two or three symptom metrics. Initial information is free and does not uniquely expose the answer. Health status reflects symptoms, not root-cause certainty.

Each incident offers eight evidence actions: named investigative queries across logs, metrics, traces, and deployments. An action reveals a realistic snippet/metric/timeline and spends one of six credits. Each revealed action becomes an entry in the Evidence Journal; players may reread it at no cost. Selecting a different service or tab, inspecting topology labels, and reading already unlocked evidence do not spend a credit. The UI always labels the cost before reveal, identifies depleted budget, and disables spent/unavailable actions appropriately. Evidence is deterministic, not randomly generated.

### Diagnose & mitigate

The player can lock a diagnosis at any time, even at zero credits. Selecting a root cause and mitigation is free; changing selections before submission is allowed. Confirm both once. For the daily puzzle, confirmation is final and persists even on page reload; do not reveal correct answers before submission. Practice allows a reset with a spoiler warning if already solved.

Use a natural problem-solving loop: observe → choose a targeted query → connect evidence → decide and submit.

### Results

Show an explicit outcome: **Resolved** if both choices are correct; **Root cause found** if diagnosis is correct but mitigation is wrong; **Mitigation only** if mitigation is correct but diagnosis is wrong; **Incident unresolved** otherwise.

Score out of 100: 70 points for the correct root cause + 20 for correct mitigation + up to 10 for query efficiency (only if diagnosis is correct; floor(10 × remaining actions / 6)). No time penalty; elapsed active session time can be displayed as context, not part of ranking. This rewards accurate reasoning first; lucky blind guesses remain possible in a lightweight client-only game and must not be marketed as fraud-proof. A perfect solution with no evidence is theoretically possible; do not hide that tradeoff.

Show a concise causal chain (what changed → internal failure → user impact), why the correct mitigation works, and optionally what a durable follow-up would be. Explain why the player's selected alternatives do not solve the incident. Share result text must not contain diagnosis, mitigation, evidence, or company spoilers.

Example share result:

```text
OnCall · Daily #001
RESOLVED — 95/100
Investigation: 3/6
Diagnosis ✓ | Mitigation ✓
Can you beat my score?
```

The actual score must follow the formula. If deployed, append the app origin to share text; never hardcode a domain before it exists. Clipboard failure must show selectable text and a useful message. Share means user-triggered copy, not automatic external posting.

## 4. Screen design / visual direction

Build an original identity: an after-hours incident response console combined with a tactical puzzle. The tone is calm, focused and slightly dramatic. Fictional infrastructure, not an imitation of any particular observability product or existing game UI.

- Dark charcoal canvas (#101316), warm off-white text (#E9EADE), restrained amber (#EABF6D), mint (#6CC9A5), red (#EC746A); color is never the only status cue.
- Strong, clearly legible typography; monospace only for logs, timestamps, IDs and data. A small original ONCALL wordmark with a signal/status motif.
- Crisp panels, fine borders, a network map and animated request flow if affordable. Avoid gradients, excessive glow, unnecessary badges, oversized empty hero copy, gratuitous decoration, and generic SaaS dashboard clutter.
- Use actual DOM for controls, CSS (and optionally SVG for topology connections) for UI. No external images, font CDN, proprietary icons/assets, or dependency on network connectivity for gameplay.

### Landing

Compact header (OnCall, Daily, Practice, How to Play). Main hero: **Production is down. You're on call.** One daily incident card and clear primary start button. A small rule summary: 6 investigations, 1 diagnosis, 1 mitigation. Returning player sees Resume or View Result instead of a duplicate daily attempt. Practice provides spoiler-free access to the non-current incidents.

### Incident workspace — desktop

- Top strip: incident number, title, time/status, remaining credits prominently visible, exit/back action.
- Left/central region: architecture map, service nodes, high-level symptoms, incident context, and action category filters.
- Right/main actionable region: evidence query list with target service/category and clear Reveal (1 credit) controls, unlocked evidence detail and evidence journal. Keep the final diagnosis action visible and reachable.
- Diagnosis drawer or in-place panel with labeled root-cause and mitigation choices, submit confirmation, and option to return to investigating before submission.
- Optional subtle incident feedback (change service pulses/status when evidence unlocks; don't change the actual canonical incident data or imply the player fixed the service before submitting).

### Mobile

Stack context, metrics and topology above evidence tabs, with a persistent action budget and easy-to-reach diagnosis button. Allow horizontal scrolling only within code/log areas when needed; avoid page-wide overflow. Dialogs must fit small screens and support keyboard dismissal.

### Results

Big outcome and score, compact visual indicator for investigation actions, daily streak if available, human-readable causal explanation, share action, practice link, and next daily puzzle timing in UTC. Never reveal unplayed daily answers outside the results flow (client bundle still inherently contains puzzle source data).

## 5. Initial incident content (implement all three)

These are fictional canonical scenarios with complete, internally coherent clues. Expand the writing naturally, without introducing contradictory facts or extra correct answers. Timestamp data can be relative to the incident, not the real world clock. In all three cases, the first free overview is distinct from the paid clues. Present evidence queries by category and target, not in the order below; use a fixed order in each puzzle. Diagnosis and mitigation choice order should be deterministic per incident, with correct indices varied.

### A. The Phantom Timeout — SEV-1

**Context:** Atlas Commerce, an online retailer. At 14:06, checkout requests suddenly time out while browsing remains available. Topology: Client → API gateway → Checkout → PostgreSQL; Checkout also reads Redis. Initial signals: checkout 34% errors, p99 8.4s, product browsing healthy. Checkout degraded; gateway and database reachable. Incident starts right after a routine configuration release, but the release details are not public yet.

**Eight evidence actions** (each costs one):

| Category / target | Revealed evidence |
|---|---|
| Logs / gateway | Upstream timeout while calling checkout; other routes return 2xx. Gateway retry setting unchanged. |
| Logs / checkout | `PoolAcquireTimeout: no available DB connection after 5000ms`; repeated across all replicas. No payment authentication errors. |
| Metrics / PostgreSQL | Database CPU 28%, 42% global connection utilization, query p95 17ms, no lock growth. DB itself has headroom. |
| Metrics / checkout | Per-replica connection pool active=10/max=10, pending 120, acquire latency p95 5s. Demand comparable to the prior healthy window. |
| Traces / checkout | Checkout trace: 5.0s waiting for pool, 16ms query execution, 35ms business logic. |
| Deployments / checkout | Config rolled at 14:05: `DB_POOL_MAX: 60 → 10`; no other deploy changes. First timeout at 14:06. |
| Metrics / Redis | Hit rate 96%, p95 2ms, no evictions; stable before/after. |
| Logs / payment dependency | Requests that reach payment service succeed; no provider-side throttling. |

**Root-cause options:** A. Redis eviction storm; B. exhausted application DB connection pool caused by a reduced pool limit (correct); C. PostgreSQL CPU saturation; D. payment provider outage; E. gateway TLS validation failure.

**Mitigation options:** A. Add gateway retries; B. Flush Redis; C. Roll back checkout pool limit to the last known safe value and monitor connection headroom (correct); D. Restart all PostgreSQL instances.

**Explanation:** Pool size fell from 60 to 10 per replica, leaving requests queued despite fast queries and a healthy database. Reverting the configuration restores acquisition capacity. The durable follow-up is safe pool-limit validation, total DB connection budgeting, and pool wait-time alerts. Retries worsen queue pressure; Redis and database restarts do not repair the pool limit.

### B. The Echo Chamber — SEV-2

**Context:** RelayDesk, a B2B notifications platform. Delivery delays jump to 22 minutes while incoming events stay stable. Topology: API → queue → delivery workers → webhook destination; workers also use an attempt ledger. Initial signals: queue backlog rising, end-to-end delay 22m, API 99.9% successful. Workers busy; outbound destination partially degraded after a brief latency event.

| Category / target | Revealed evidence |
|---|---|
| Logs / API | Stable ingestion at ~200 events/s; no duplicate event IDs at ingress. |
| Metrics / queue | Retry messages comprise 87% of queued messages; original event rate unchanged. |
| Logs / workers | Same event IDs repeat milliseconds apart: `retry scheduled delay=0ms attempt=1` repeatedly, even after prior failures. |
| Metrics / destination | Destination latency spiked briefly, then returned to normal; some events still receive transient 503s, no current system-wide outage. |
| Traces / delivery | A failed attempt republishes a message and resets its attempt count to 1; immediate redelivery follows. |
| Deployments / workers | New retry configuration changed delay from exponential backoff to zero and stopped preserving attempt metadata during republish. |
| Metrics / ledger | Storage latency stable, no write failures or saturation; repeated attempts correspond to the same event identifiers. |
| Metrics / workers | Worker CPU high; adding capacity briefly increases attempted deliveries but retry share remains high. |

**Root-cause options:** A. retry storm caused by immediate retries and reset attempt counters (correct); B. ingress traffic surge; C. queue storage failure; D. permanent destination outage; E. attempt ledger database bottleneck.

**Mitigation options:** A. Double worker count only; B. Increase API retry rates; C. Discard all queued events; D. Roll back retry policy and restore bounded backoff/attempt counters; manage backlog under rate limits (correct).

**Explanation:** A brief dependency hiccup triggered an unbounded retry feedback loop. Zero delay and reset counters keep failed events cycling ahead of useful work. Restoring bounded exponential backoff, preserving counters and controlling drain recovers capacity without discarding legitimate events. Follow up with dead-letter handling, retry budgets and duplicate-safe delivery.

### C. The Expiry Wave — SEV-1

**Context:** Beacon Travel, a booking search platform. Thousands of search requests become slow every hour on the hour. Topology: Client → search API → shared cache → availability database. Initial signals: spikes at exactly 10:00 and 11:00, database CPU 96% during spikes, p99 12s, stable ingress.

| Category / target | Revealed evidence |
|---|---|
| Metrics / API | Arrival rate steady around 500 req/s during the incident and healthy periods. |
| Metrics / cache | Cache misses jump 4% → 93% at :00; thousands of hot keys expire within seconds; cache server CPU and memory normal. |
| Logs / search API | Concurrent identical cache misses independently initiate DB queries for the same key. |
| Metrics / database | Query volume jumps 18× at :00, CPU 96%; high CPU clears as cache refills. |
| Traces / search | Healthy request cached: 12ms. Spike request: cache miss, wait behind SQL query congestion. |
| Deployments / cache config | Recent config switched hot-key refresh jobs to identical 3600s TTLs synchronized on the hour; no TTL jitter or refresh coalescing. |
| Logs / database | Connections succeed; statements are identical to healthy search queries rather than a new expensive SQL shape. |
| Logs / gateway | No abnormal bot traffic, authentication loop or gateway timeout changes. |

**Root-cause options:** A. external demand spike; B. cache hardware failure; C. newly inefficient SQL query; D. synchronized cache expiry causing a cache stampede (correct); E. gateway retry loop.

**Mitigation options:** A. Roll back synchronized TTLs, stagger refreshes and coalesce concurrent misses to relieve database load (correct); B. Flush all cache keys again; C. Permanently disable the cache; D. Increase gateway retries.

**Explanation:** Simultaneous expiry sends many duplicate requests to the database; its high CPU is a downstream symptom, not the initiating cause. Staggered expirations and single-flight rebuilds prevent the thundering herd. Follow up with TTL jitter, stale-while-revalidate and cache hit-rate alerts.

## 6. Technical approach

Suggested stack: Vite + React + TypeScript, CSS, localStorage, simple inline charts and topology; a small icon package only if readily available. Prefer an npm-based setup and no unnecessary frameworks or a backend. If the repository already contains an appropriate stack, adapt rather than rewrite. Use existing installed dependencies where possible. Do not copy Wordle's exact visual assets, UI or grid design.

### Suggested structure

```text
src/
  components/       # landing, incident canvas, evidence, diagnosis, results
  game/
    types.ts
    incidents.ts    # authored content
    engine.ts       # pure transitions + scoring + invariants
    daily.ts        # UTC date key, incident lookup, streak calculation
    storage.ts      # versioned safe local persistence
  styles/
  App.tsx
  main.tsx
  tests/            # pure game rules and content validation
README.md
```

Define typed data separating free incident context, topology nodes/edges, starting metrics, evidence actions (stable IDs, category, target, label, content), diagnosis choices, mitigation choices, correct IDs, explanation, and follow-up. Keep root cause/fix separated from the clues. Validate all IDs, choices, graph references, and evidence counts.

Use explicit game states (landing → investigating → submitted/results). Persist a versioned state including date key, incident ID, revealed action IDs, selected diagnosis/mitigation choices, result, and completion time. Derive remaining actions from revealed unique IDs instead of duplicating counters. Handle malformed storage gracefully. Daily result is immutable after submission; prevent duplicate actions or double submission. Avoid relying on globally unique user identity or claiming tamper resistance; static source and local state are inspectable.

Daily selection: use fixed UTC epoch 2026-12-22 and a deterministic day index modulo the authored pool length; show a stable daily number and UTC rollover. Store each UTC date independently, keep an already-open attempt bound to the date it started, and select the new day when returning to the landing page. Clearly state that the prototype rotates a small set of incidents and repeats when the pool is exhausted; new content can be added later. Keep practice state separate. An unsolved or missed day breaks the solved streak; count consecutive resolved dates ending at today, or yesterday if today is not yet resolved. Do not use practice outcomes for streaks. For users playing before the epoch, guard against negative indexing.

## 7. Quality and acceptance criteria

A release candidate is done when all of the following hold:

- [ ] A first-time user can start an incident from a cold load with no login or network requests to paid services.
- [ ] All three complete incidents are playable, all evidence matches the stated root cause, and choices have exactly one correct diagnosis/mitigation each.
- [ ] Initial credits equal six; unique reveals cost exactly one; repeated reveals cost zero; seventh unique reveal is blocked. Budget never becomes negative.
- [ ] Diagnosis is possible before or after spending all six credits; confirmation needs both selections; one final submission persists and cannot be changed in the app.
- [ ] All four result states score correctly; 3 reveals + correct diagnosis/fix produces 95; wrong diagnosis earns no efficiency bonus.
- [ ] Reload resumes daily progress and submitted results; practice does not overwrite daily results. Date change advances rotation and historical attempts remain keyed by their original UTC date.
- [ ] Streak calculation is correct for same-day replays, missed days, unresolved days and practice.
- [ ] Share result is spoiler-free and accurate; copy works or shows fallback.
- [ ] Responsive desktop and 375px mobile layouts do not clip controls; keyboard tabs, confirmation and readable contrast work. No dead controls, placeholder links, console errors or misleading live stats.
- [ ] Run unit/smoke tests and static production build (e.g. `npm run test`, `npm run build`, adapt to available tools). Manually play at least one full incident through both a success and failure path; smoke-test the other two. If browser automation is available, inspect desktop and mobile, and fix issues before handoff.
- [ ] README explains setup, commands, architecture, how to author a puzzle, daily rotation and its limitations, and static deployment instructions. Report actual tests/build results and any unfinished P0 items honestly.

### Minimal tests to add

Pure unit tests for action spending/deduplication and exhausted budget, invalid/duplicate submission, all outcome scores, daily selection and UTC boundary, streaks and invalid storage/data validation; a build/smoke test for the UI if tools allow. Avoid elaborate test infrastructure if time is short; deterministic tests for game rules are the priority.

## 8. Implementation timebox — ~180 minutes

| Time | Deliverable |
|---|---|
| 0–20 min | Inspect repo, scaffold/adapt stack, define engine types and game state, plan UI. |
| 20–65 min | Implement the three canonical scenarios, pure game rules, daily selection and persistence; basic playable flow. |
| 65–115 min | Build the original visual interface: landing, architecture, evidence journal, diagnosis/results, mobile layout. |
| 115–150 min | Finish share/streak/practice, polish usability and feedback, strengthen tests. |
| 150–180 min | Playtest, fix defects, run production build, write README and handoff. |

Timeboxes are priorities, not literal guarantees of agent runtime. If time/environment limits arise, finish the working core before expanding the incident pool or animation. Do not leave a broken app for the sake of optional features. Make sensible implementation decisions without asking the user routine questions; stop only for true blockers or irreversible external actions.

## 9. Future roadmap (do not build now)

- More authored and reviewed engineering puzzles; optional puzzle submission/editor.
- Daily challenges by topic (systems, database, applied AI, security-defensive investigations, networking), difficulty levels and accessible hints.
- An optional public leaderboard with server-side validation, identity/abuse controls and clear privacy rules; global rankings only after real infrastructure exists.
- Team competitions, shareable private incident packs and richer observability simulations.

## 10. Definition of the first release

OnCall is successful if a visitor can open a URL, understand the challenge in seconds, solve a satisfying fictional incident using actual diagnostic reasoning, learn something, and share their genuine score — all without needing any account or dedicated compute. The MVP's content repetition, local-only history and lack of anti-cheat are deliberate tradeoffs for a small, deployable prototype.

## Codex execution instruction

Treat this PRD as the implementation brief. Build the application, not just a plan or static mockup. Work autonomously through the timebox and prioritize the P0 acceptance criteria. Inspect the repository first, create/edit source files, run the app/tests/build as feasible, fix bugs and visual issues, and leave the repository in a runnable state. Do not incur charges or publish externally. Conclude with a concise handoff: what works, exact commands to run locally, tests/build evidence, known limitations, and next steps. Do not claim features or validation you did not complete.
