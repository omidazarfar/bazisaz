# M3.B — Agent Authoring Intelligence, Game Design Intelligence & Verified Learning

**Why.** The owner judged Petal Afterglow (M3.A's independent trial) "too simple and boring" although it worked, used
original art and passed its Lab checks; Pulse Harbor's visual edition scored enjoyment 3/5 with graphics 4/5. An agent
can use Bazisaz correctly and still design an uninteresting game. Correctness, visual quality, design quality, human
enjoyment and authoring efficiency are separate dimensions; M3.B works on design quality and efficient authoring.
It does not claim enjoyment: only the owner's ratings can.

**Checkpoints** (M3.B's, not Milestone 2's B/B2): B0 friction audit → B1 design planning, guides and genre skills →
B2 mechanic composition and starting structures → B3 verified repair knowledge → B4 tool choice and progressive
context → B5 redesigned Petal Afterglow and one clean-context agent → B6 integration, CI, review.
Durable state: [evidence/m3b/STATUS.md](evidence/m3b/STATUS.md); audit: [evidence/m3b/AUDIT.md](evidence/m3b/AUDIT.md).

**What exists (implemented, focused-tested; not yet independently reviewed, human-validated or merged).**

| Capability | Where | Interfaces |
|---|---|---|
| Optional design plan `meta.design` (bounded, validated, never executed) | src/format/design.ts | check, batch, export |
| Advisory design review (facts / intent / concerns with confidence and `explained` / Lab checks / human questions; no score, never blocks) | src/editor/designReview.ts | MCP `design_review`, CLI `design`, AgentApi `designReview` |
| Design guide, compose guide, five genre skills (arena, platformer, one-touch, puzzle, survival) | docs/agents/game-design.md, compose.md, genres/ | read_guide topics |
| Starting structures (template intelligence) | docs/agents/structures.json, server/learning.mjs | MCP `suggest_structure`, CLI `structure` |
| Composition recipes: risk-reward-bonus, scarce-ability-recharge, escalating-threat | docs/agents/recipes.json | read_guide, learning.smoke |
| Verified repair knowledge (6 verified + 1 deprecated), specific-failure policy, proposals | docs/agents/repairs.json, server/repairs.mjs | MCP `known_repairs`, check_game hints, CLI `repairs`, read_guide repairs |
| Tool-choice guide and context layers; measured bytes | docs/agents/workflow.md, evidence/m3b/context-bytes.json | read_guide workflow |
| CLI fixes from the audit: switch order, batch envelope, op list, `op` vs `type` | scripts/game.mjs, src/editor/batch.ts | CLI, batch |

**Validation (B5).** Experiment 1 redesigns Petal Afterglow at `m3b-petal-afterglow-designed/` in the playtests
repository with the official tools, keeping its art. Experiment 2 is one clean-context agent with a different brief.
Results, measurements and limits: STATUS.md and REPORT-FOR-CODEX-M3B.md. Human evaluation (A original, B redesign,
C independent game) is in QUESTIONS-FOR-OWNER.md; the acceptance decision is the owner's and the reviewer's.

**Boundaries kept.** Declarative format, PixiJS, Planck, flat sandbox, restricted asset authoring, single-file
offline export, existing projects. No scripts, self-modifying source, unreviewed persistent instructions, unbounded
stores, paid services, solver/fuzzer, replay, snapshot/restore, automated visual review, economic benchmark, Audio A3,
model training or merge. Debts kept: B2 navigation budget, D saturated VFX cost, profiler overhead target, E
shipping-diagnostic overhead.
