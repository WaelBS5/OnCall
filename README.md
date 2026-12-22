<p align="center">
  <img src="docs/assets/banner.webp" width="100%" alt="OnCall — Daily incident challenge. A radio tower blinks over a pixel-art skyline at night.">
</p>

<h2 align="center">Production is down. You're on call.</h2>

<p align="center">
  <strong>One outage a day &nbsp; · &nbsp; Six investigations &nbsp; · &nbsp; One final call</strong>
</p>

Webhook deliveries are running 22 minutes late. The queue keeps growing, but traffic hasn't budged. Do you follow a single failed delivery, check what changed in the last release, or spend a credit on the overloaded workers? **OnCall** is a browser deduction game where you decide which evidence is worth chasing, commit to a diagnosis, and pick a fix you can defend.

<p align="center">
  <a href="#play-locally"><strong>Play locally ↓</strong></a> &nbsp; · &nbsp;
  <a href="#the-investigation">How to play</a> &nbsp; · &nbsp;
  <a href="#choose-your-shift">Game modes</a>
</p>

<p align="center">
  <img src="docs/assets/round.webp" width="100%" alt="Animated gameplay. Open The Echo Chamber, inspect the destination, pin a latency spike, then compare incoming events in the journal.">
  <br>
  <sub>Daily #002 &nbsp; / &nbsp; The Echo Chamber &nbsp; · &nbsp; <a href="docs/assets/landing.webp">View the start screen</a></sub>
</p>

<h2 align="center" id="the-investigation">The investigation</h2>

| 01 &nbsp; Follow the request | 02 &nbsp; Test a theory | 03 &nbsp; Make the call |
| :--- | :--- | :--- |
| Select a service to find its logs, metrics, traces and releases. Reading the map is free. | Open six of eight clues. Pin a finding, then look for the observation that could prove you wrong. | Choose a cause and a fix. Cite two clues. The postmortem shows how the failure spread. |

<p align="center">
  <img src="docs/assets/investigation.webp" width="100%" alt="Investigation workspace with the request path, service health, evidence timeline, and a webhook latency chart.">
  <br>
  <sub>The destination recovered. Why is the queue still growing?</sub>
</p>

**60 points** for the root cause. **20** for the right mitigation. **10 each** for two decisive clues supporting a correct diagnosis. You can guess your way to 80. For a perfect score, show your work.

<details>
<summary><strong>See the diagnosis panel and a solved practice case</strong> · contains a Lights Out spoiler</summary>

<p align="center">
  <img width="100%" src="docs/assets/diagnosis.webp" alt="Choosing between five hypotheses, four fixes and the clues collected during investigation.">
</p>

The incident report connects the release, logs and symptoms. It also explains why a different response would have left the incident open.

<p align="center">
  <img width="100%" src="docs/assets/postmortem.webp" alt="A 100-point practice postmortem showing cited evidence, missed signals and the corrective action.">
</p>

</details>

<h2 align="center" id="choose-your-shift">Choose your shift</h2>

**Daily** &nbsp; Everyone gets the same incident at midnight UTC. Share a [spoiler-free scorecard](docs/assets/scorecard.webp) or send the dated challenge to a friend.

**Practice &amp; Archive** &nbsp; Learn with the interactive tutorial, work through nine cases in the Releases, Capacity and Data packs, or revisit a published day without risking your streak. For a race against the clock, start a **10-minute drill**.

**OnCall Shift** &nbsp; Three independent incidents share ten credits. Spend six on the first case and you'll have just four to split between the other two. Switch desks whenever you like and try to beat your best out of 300.

<p align="center">
  <img src="docs/assets/shift.webp" width="100%" alt="The Shift board with three separate incidents, nine credits left and a partially investigated case.">
</p>

<p align="center"><strong>30 daily cases &nbsp; · &nbsp; Junior to Staff &nbsp; · &nbsp; No signup</strong></p>

| If you like… | Investigate… |
| :--- | :--- |
| Distributed systems, databases and queues | A double export, vanishing drafts or a partition that won't drain |
| Cloud, Kubernetes, networking and releases | Idle GPUs, a size-dependent upload failure or a rollout that breaks every fourth request |
| Caching, identity and data engineering | Mixed languages, a missing role or a report that loses an hour |
| AI agents, retrieval and LLMs | A tool trapped in a loop, irrelevant citations or answers that stop mid-sentence |

Your profile keeps a local calendar, streaks and performance by discipline. No account or global rankings. The 30-day rotation repeats.

<h2 align="center" id="play-locally">Play locally</h2>

<p align="center">
  <a href="package.json"><img src="docs/assets/stack.svg" alt="React and TypeScript dependencies"></a>
  <a href=".github/workflows/verify.yml"><img src="docs/assets/verify.svg" alt="CI workflow — Verify OnCall"></a>
</p>

Use Node.js 24 and npm 11. From the repository root run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Choose **Investigate** or **Play a quick tutorial**. Press **J** for your journal, **D** to diagnose, and **Esc** to close a dialog.

For development, run `npm test` and `npm run build`. The static build lands in `dist/`.

<p align="center">
  <a href="docs/DEVELOPMENT.md">Testing &amp; deployment</a> &nbsp; · &nbsp;
  <a href="docs/ARCHITECTURE.md">Architecture</a> &nbsp; · &nbsp;
  <a href="docs/INCIDENTS.md">Write an incident</a>
</p>
