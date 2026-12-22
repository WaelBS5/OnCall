# Authoring OnCall incidents

This guide contains structural spoilers. Start by writing the changed condition, internal failure, observed symptom and recovery in one paragraph. Work backwards to the clues. Players should be able to defend the answer, even when they spend two credits ruling out other explanations.

## Choose a format

Use the full Incident shape in `src/incidents.ts` for custom evidence order, targets or branching. The seven originals attach level, discipline and ordered key clues in guides. For a standard four-service case, use a typed Row in `src/catalog.ts` like the index case. The compact format expands into the same Incident model.

1. Choose a stable lowercase ID, original title and fictional company. Use Junior for a single clear fault, Mid-level for corroboration across services, Senior for interacting changes and Staff for subtle distributed or time-dependent behavior. Include a discipline and a short symptom-only brief.
2. Compact rows encode four service names separated by slashes and three overview metrics as label=value separated by pipes. Keep names short for 375px displays. The third node represents the degraded service. Set severity in the builder. The full model also supports five nodes with edges 0→1→2, 2→3 and 2→4.
3. Write exactly eight distinct queries. A compact field has the form label|body with semicolons for line breaks. The first four describe a deployment change, failure log, trace and impact metric in causal order. The others cover ingress, downstream metrics, baseline and audit evidence. The seeded shuffle is deterministic. For custom cases set key to the ordered IDs of the decisive observations. At least two must be directly probative. Give each alternative a fair clue that rules it out.
4. Add a series to `src/Telemetry.tsx` keyed by incidentID.queryID. Give units and seven one-minute observations ending at alert time, or explicit comparison group labels separated by pipes. Match the raw evidence. Use minus and plus lines in configuration diffs and arrows between spans.
5. Supply five hypotheses and four mitigations. Compact lists put the answer first, then pipe-separated alternatives of the form label~reason. The builder assigns numeric string IDs before shuffling. Never reorder the source alternatives in published rows. In full cases explicitly set cause and fix IDs. Include a concise explanation of why the fix works and a durable follow-up.
6. Verify all numbers, timestamps and health statuses together. Review a winning and a losing path, plus phone layout and keyboard access. Run npm test, npm run build and npm run test:ui. Update the rotation test and schedule expectations when adding a new schedule.

## Publish safely

Training-only IDs are assigned to practiceCases in `src/incidents.ts`. Scheduled IDs go in an explicit rotation in `src/engine.ts`. Keep released IDs, option meanings, key clues, schedule arrays and scoring rules immutable. For a future season, choose an unused UTC day boundary and switch to a new version only at that boundary. Test the final old day, first new day and wraparound. Preserve earlier date lookup for score validation, challenges, profiles and archive access. Never schedule an unpublished case as practice.

The state machine, date selection and save decoding live in engine.ts. Storage keys live in storage.ts. Workspace.tsx and Telemetry.tsx handle investigation, Results.tsx and scorecard.ts handle reporting, profile.ts calculates daily summaries and shift.ts owns shared-budget transitions. UI state belongs in React. Keep the scoring and scheduling rules testable without a browser.

## Previewing a draft

Start `npm run dev` and append `?editor` to the printed local site address. A training case is loaded as editable JSON. Give the draft its own ID, edit the full object, then use **Validate**, **Play draft** and **Download JSON**. Invalid drafts stay in the editor for correction. The preview does not save to localStorage or alter the catalog. Download before leaving or reloading. The editor is intentionally absent from production.

Practice packs are declared in the packs object in `src/incidents.ts`. Assign each training ID to exactly one pack. Additions outside those packs enter the daily candidate library, but only explicitly scheduled IDs are playable as daily cases. Keep the two sets disjoint and update tests when expanding the library.
