# M3.B — reviewer handoff (Agent Authoring Intelligence, Game Design Intelligence & Verified Learning)

Branch `claude/friendly-rubin-qnwfip` from main 90b4cd7 (M3.A merge 25f5b14; playtests 148df9f). Durable checkpoint and
exact revisions: [STATUS](docs/milestones/evidence/m3b/STATUS.md). Increment doc:
[m3b-agent-game-design-intelligence](docs/milestones/m3b-agent-game-design-intelligence.md). Status of every claim:
**implemented and focused-tested**; full CI green on source eeeb535 ([run 48851165813](https://github.com/omidazarfar/bazisaz/actions/runs/48851165813): 57 succeeded, 2 dispatch-only skips, 0 failed; an earlier run failed only because the catalogue was not regenerated); **not** independently reviewed, human-validated or
merged.


## M3.B-Final addendum (2026-12-11)

Read [M3B-FINAL-REVIEW](docs/milestones/evidence/m3b/M3B-FINAL-REVIEW.md) first. Review findings: (1) repair
compatibility now one filter for every path, `history` for labelled inspection, version-aware hints (94ac46c);
(2) one `signatureMatch` for retrieval and verification, batch-op-key narrowed to the type-vs-op diagnostic,
verified records scoped to validation (94ac46c); (3) retry per ending, restart of an ending is not a retry (c047364).
Last Lamp: Lab diagnosis on the published project (no input defect; refused taps at 0 oil answered far from the
finger; tide-4 demand about twice supply), targeted `m3b-last-lamp-final/` (playtests 9936e49), design concern
`blocked-tap-unexplained`, arena/game-design guidance. Please review especially: `server/repairs.mjs`
(`signatureMatch`, `findRepairs`, `repairVerified`), `src/editor/designReview.ts` (`endingRetry`, `blockedAnswer`),
the Final batch (`evidence/final-ops.json` in playtests) and whether the surge change is proportionate.

## Why

Owner: Pulse Harbor's visual edition scored graphics 4/5 but enjoyment 3/5; Petal Afterglow (M3.A trial, original art,
38-op batch, Lab-verified) was "too simple and boring". Functional and visual success did not produce an interesting
game. M3.B targets design quality and authoring efficiency; it does not claim enjoyment.

## What was built (all declarative, bounded, no runtime change to games)

1. **B0 audit** ([AUDIT.md](docs/milestones/evidence/m3b/AUDIT.md)): 7 design and 11 tool findings from the
   independent games' own reports, with reproductions on 90b4cd7. Three tool defects fixed (CLI switch order, CLI batch
   envelope, unknown-op message).
2. **B1 design intelligence:** optional `meta.design` plan (src/format/design.ts, size-bounded, validated, never
   executed); advisory `design_review` (src/editor/designReview.ts; facts / intent / concerns with confidence and
   `explained` / Lab checks / human questions; no score; never blocks); read_guide `game-design`, five genre skills.
3. **B2 composition and templates:** read_guide `compose`; `suggest_structure` over 5 small structures (≤2 matches,
   deterministic, copies nothing); recipes `risk-reward-bonus`, `scarce-ability-recharge`, `escalating-threat`, each
   built through MCP by learning.smoke.
4. **B3 verified repair knowledge:** docs/agents/repairs.json (6 verified, 1 deprecated), server/repairs.mjs. A record
   is verified only if the failure reproduced, the specific signature no longer matches **and** no problem is left;
   OpenGame's "fewer errors" rule (debug-loop.ts:266-267) is rejected and tested against. Bounded retrieval
   (`known_repairs`, check_game hints, CLI `repairs`), false-match rejection, placeholders, reviewable proposals only.
5. **B4 workflow:** read_guide `workflow` (tool choice, five context layers), measured bytes
   (evidence/m3b/context-bytes.json; layer 1 6,218 B, design start 14,484 B; bytes ≠ tokens ≠ cost).
6. **Fixes from the independent trial:** design review now recognises tap games without an avatar; batch
   `addVariable` lets the CLI declare a number value.

Interfaces: MCP (`design_review`, `suggest_structure`, `known_repairs`, read_guide topics), CLI (`design`,
`structure`, `repairs`, batch `addVariable`), AgentApi `designReview`. Tests: `scripts/m3b-design.smoke.mjs` (15),
`scripts/m3b-repairs.smoke.mjs` (16), learning/mcp smoke updates; both new suites are in `npm test` and the CI matrix.

## Validation

- **Experiment 1 — Petal Afterglow designed edition** (playtests `m3b-petal-afterglow-designed/`), by the implementing
  agent with the official MCP tools, same art. Bank-at-lantern carry limit, gold bloom in the threat's path, 3 petals,
  regrowing beds, three escalating watches. Review: 4 concerns → none (advisory). Lab with realistic drag input and
  four scripted strategies: deliberate wins (31.3 s, 0 hits), careless/rim-only/idle lose; retry works. The Lab found
  an unfair moment in the author's own design (an unannounced threat hit at 15.8 s); repaired by a 2 s harmless
  appearance. Not representative of a new author's cost (the author built the tools).
- **Experiment 2 — one clean-context agent, run once** (playtests `m3b-last-lamp/`): a new brief in a different genre.
  It found and used the design guide, the arena genre skill, `structure`, `design --plan --save`, and two of the new
  recipes, which it says directly shaped its oil and tides. 62 CLI calls, ≈22 min, verified export, Lab: idle and
  beam-only lose, beam + flare wins. It exposed one real defect in the new review (fixed) and the missing CLI value
  declaration (fixed); remaining CLI gaps recorded.

Both have valid M3.0 v1 manifests; tokens/cost are null (the platform gave only an unsplit total for experiment 2).
No game's score is inferred. The two experiments use different briefs and authors and are not a controlled comparison.

## Limits

- Design review is heuristics over declarations; a game without concerns is not a good game.
- Repair knowledge covers authoring/validation mistakes only (no gameplay-defect records yet); retrieval is
  pattern/keyword, not semantic.
- Experiment 2's Lab decisions were scheduled, not live, because the parent's logging wrapper read stdin first.
- CLI still lacks add scene, rename game and delete (MCP has them); spawning at a tag spawns at every member and is
  undocumented.
- Debts unchanged: B2 navigation budget, D saturated VFX cost, profiler overhead target, E shipping-diagnostic overhead.

## Gates

Owner evaluation of A (original Petal), B (designed Petal), C (Last Lamp): [checklist](docs/milestones/evidence/m3b/HUMAN-CHECKLIST.md),
summarised in QUESTIONS-FOR-OWNER.md. Independent technical review. Owner merge approval. Nothing is merged.

## Recommendation for M3.C

Do M3.C (deterministic replay) as planned, and use it first to make Lab strategy scripts like experiment 1's bots
replayable fixtures, so a design change can be re-checked against the same inputs. Before that, if the owner's ratings
show B is more enjoyable than A, add gameplay-defect repair records (the unannounced-threat fairness repair is the
first candidate) and close the remaining CLI gaps (add scene, rename, delete) found by experiment 2.
