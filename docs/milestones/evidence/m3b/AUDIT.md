# M3.B B0 — historical agent-friction audit

Sources: the independent or demonstration games' own reports in bazisaz-playtests main 148df9f (`blinkstrike/docs/06`,
`08`, `09`; `spark-courier/README.md`; `wispherd/README.md`; `e-independent/report.md` and `observed-errors.json`
(Firefly Post); `ember-blink/README.md`; `f-pilot-bazisaz/AUTHOR-README.md` and `author-metrics.json` (Pulse Harbor F
pilot); `m3a-petal-afterglow/report.md`), PROJECT-STATE owner records, and reproductions on main 90b4cd7 in this
container (marked **R**). Nothing below is inferred beyond those files; "not established" means the evidence does not
say why. Kind: **E** engine limit, **T** tool/interface, **D** documentation/discoverability, **M** agent's own
authoring mistake, **G** game-design decision.

## Design findings (what made games good or dull)

| # | Game | Observed | Kind | Root cause (where established) | Existing solution | Missing | Reusable prevention | Verification |
|---|---|---|---|---|---|---|---|---|
| G1 | Petal Afterglow (M3.A trial) | Owner: "too simple and boring", graphics acceptable. One scene: hold to guide a moth, collect 4 blossoms in 22 s, one thorn gliding across the centre, retry. Won at frame 290 with 18 s left. | G | Established from the project: no decision changes the outcome (all four blossoms must be taken, any order, ample time); one hazard with one pattern; no escalation, no optional risk, no second situation. Functional tests and art passed. | Variables, timers, spawn/encounter profiles, telegraphs, sequences, scene progression, original art | Agent-facing design guidance and a pre-authoring design check; nothing in the engine | Design plan with core loop + a stated decision + how the challenge changes; review question "does any choice change the outcome?" | Human rating of a redesign (B5); Lab proof that alternative routes/choices lead to different outcomes |
| G2 | BLINKSTRIKE (independent, M1) | 9 refinement cycles driven by bots: first build had no pressure ("charge resource never mattered"), wave goal could stall, Warden unreadable. Owner 48/100. | G/M | Established in 06-REFINEMENT-LOG: density and resource pressure were tuned only after bot evidence (hunter/human/spam/idle comparison). | Playtest Lab, fixtures, encounter profiles (later B), telegraphs | Guidance to measure "does skill matter" early (random vs aimed play) | Verification pattern: compare an idle/random input script with an aimed one; skill should separate outcomes | Lab scripts with labelled strategies |
| G3 | Spark Courier (demo, C) | Owner: tutorial text far from target, did not know what to do in the next level, game kept running while reading (C → C2). | G/E | Established in README: onboarding placement and pacing; engine gained anchored cards/reading pause in C/C2. | Tutorials with anchor, reading pause, objective line, lesson-per-level recipes | — | Design plan field "onboarding"; review: "is each new thing taught when it appears?" | C2 accepted; reuse recipes |
| G4 | Firefly Post (independent, E) | Owner enjoyed it (positive human response); compact route puzzle: 6 lanterns in 7 flights, walls stop the flight, several lanterns per flight possible. | G | Established: a scarce resource (flights) makes route choice meaningful; one mechanic used in several situations. | glide.sweep, values, Lab | — | Positive pattern for the design skill: limited uses + route planning | Already human-accepted (E) |
| G5 | Wispherd (independent, D) | Lantern fuel shrinks light; wisps refuel; flock bonus; three nights with new threat per night. No human rating recorded here. | G | Design used resource pressure + escalation per level; established in README. | — | — | Positive pattern: resource drain + new idea per level | — |
| G6 | Pulse Harbor (F pilot) | Owner: logic similar to Canvas/Phaser; pull-strength preview preferred; M3.A visual 42/55, enjoyment 3/5. | G | Not established why enjoyment is 3/5. | — | — | Keep pull cue; enjoyment is a separate dimension | Human only |
| G7 | Ember Blink (independent, D) | Enjoyed by owner (D-Final); visual friction was in engine VFX (fixed in D). | G/E | Engine VFX fixed in D; authoring friction details not recorded beyond the D report. | D VFX presets | — | — | Already accepted |

## Authoring and tool friction

| # | Game | Observed | Kind | Root cause | Status on 90b4cd7 | Prevention / repair | Verification |
|---|---|---|---|---|---|---|---|
| A1 | Pulse Harbor F pilot | Author wrote a Python JSON generator; one TypeError from duplicate keyword; then `sky:null` (from a guide/recipe) rejected in 3 scenes. | M/D | Self-reported; `batch_edit` existed. Why the agent chose Python is not established (time budget 720 s, large project in one go). | **R**: `sky:null` still rejected with a clear message listing choices. | Repair record `raw-null-optional-enum`; tool-selection guide (batch vs single edit vs JSON) | Repair fixture in `m3b-knowledge` |
| A2 | Firefly Post | Victory `feedback` action lacked required `target`; check named the rule, path and field. | M | Required field missed. | **R**: same message. | Repair record `feedback-needs-target` | Fixture |
| A3 | Firefly Post | Lab state request with field `position` rejected twice; `x`,`y` worked. | D | Conceptual name used. | Wording corrected in E; error unchanged in shape. | Repair record `lab-state-position-fields` (Lab request, not project) | Fixture against the Lab field validator |
| A4 | Petal Afterglow | Backdrop art canvas 1280 high exceeded the 1024 limit; rejected atomically; rescaled. | M | Limit not checked before authoring. | Limit documented and enforced. | Repair record `art-canvas-side-limit` | Fixture |
| A5 | Petal Afterglow | CLI batch with the MCP envelope `{operations:[...]}` returned `batch.limit` "Provide1–64 operations"; bare array worked. | T/D | CLI read only a bare array; docs later explained it. | **R** before this branch: still `batch.limit`, and the receipt said `dryRun:false` even with `--dry-run`. **Fixed here**: CLI accepts both shapes and echoes the requested dry run. | Tool fix + regression test (not a repair record: the mistake can no longer happen) | `m3b-workflow` test |
| A6 | Wispherd | `check --restricted <file>` printed help; flag had to follow the file. | T | Generic flag parser let a switch swallow the next argument. | **R** before this branch: still printed help. **Fixed here** (switches never take a value). | Tool fix + regression test | `m3b-workflow` test |
| A7 | BLINKSTRIKE | Damage under a nested sub-rule of an `otherwise` branch never ran. | M/D | Documented semantics. | Editor/check warning exists (`issues.ts`). | Existing warning; listed in repair knowledge as `subrules-follow-then` | Fixture: warning present, flat sub-rules fix |
| A8 | BLINKSTRIKE | 128 observations cap, taps only, no object values in Lab. | T | Lab limits at M1. | Fixed later (E: gestures, selective state, values). | Historical; not a current authoring error | Existing E tests |
| A9 | Wispherd | `chase` stopped at the target's edge, "eat on touch" failed silently; other gaps (formula-bound behaviour settings, go-to-named-scene). | E | Reported by agent. | Not re-verified in B0. | Recorded as open engine friction; out of M3.B scope unless it blocks B5 | — |
| A10 | Firefly Post, Petal | Large combined doc reads truncated; several focused follow-ups needed. | D | Context size of guides/catalogue. | F made guides compact; quick-start 2.9 KB. | Progressive layers (B4) and measured bytes | Response-byte measurement |
| A11 | Batch unknown op | `"op":"setVariable"` → "Unknown operation type." with no list (**R**). | T | Message lacked choices. | **Fixed here**: names the op and lists valid ones. | Tool message | test |

## Priorities for B1–B4

1. **B1 (highest):** G1/G2/G6 show functional success without design quality. Add an optional compact design plan, an
   advisory design review that separates deterministic facts from heuristics and human-only questions, and five
   compact genre skills. Teach positive patterns seen in G4/G5 (scarce uses, route planning, resource drain, one new
   idea per level) and BLINKSTRIKE's "skill matters" check.
2. **B2:** composition recipes for the gaps G1 exposes (optional risky route with reward; limited-use ability with
   recovery; escalating hazard pattern) built only from existing blocks, plus a small template/attribute finder over
   existing recipes.
3. **B3:** repair knowledge seeded from A1–A4, A7 (all still reproducible authoring mistakes); A5/A6/A11 fixed as tools
   instead; A8 historical.
4. **B4:** tool-selection guide (A1: why a JSON generator instead of batch) and measured progressive context.
