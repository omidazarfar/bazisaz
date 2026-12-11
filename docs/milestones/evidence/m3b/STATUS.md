# M3.B durable checkpoint — Agent Authoring Intelligence, Game Design Intelligence & Verified Learning

Branch `claude/friendly-rubin-qnwfip` from main 90b4cd71426fb29a099b4c29150f05000e2d841c (M3.A engine merge 25f5b14,
playtests 148df9f). Checkpoints B0–B6 here are M3.B's, not Milestone 2's B/B2. No M3.C–F, solver/fuzzer/snapshot,
Audio A3, model training or merge. Resume from the latest row; do not repeat valid experiments.

| Checkpoint | Status |
|---|---|
| B0 | Audit complete: [AUDIT.md](AUDIT.md). Reproduced on 90b4cd7: `sky:null` (A1), feedback target (A2), CLI batch envelope (A5), `check --restricted <file>` (A6), unknown batch op message (A11). A5/A6/A11 fixed as tools on this branch (scripts/game.mjs, src/editor/batch.ts). Upstream pinned clones: Ludra 37eabcb (DESIGN.md be8e6578…, SKILL.md b6d42863…), OpenGame c9bea37 (template-skill/README 63b3aa32…, debug-skill protocol.json 088da922…, debug-loop.ts 87840396…; verified = success OR fewer errors at lines 266–267, **not adopted**). |
| B1–B2 | Implemented and focused-tested (revision: the commit "m3b(b1-b2)…"). **Plan:** optional `meta.design` (src/format/design.ts; bounded: 240-char lines, loop 2–6, ≤6 decisions, ≤8 variety, 8 KiB; validated by check/export; never executed). **Review:** `design_review` (MCP) / `game.mjs design` / AgentApi `designReview` (src/editor/designReview.ts): facts, intent, concerns (confidence + `explained`), Lab checks, human questions; no score, never blocks; save is one undo step. **Guides (progressive):** read_guide `game-design` (5.4 KB), `compose` (2.9 KB), `genre-arena/-platformer/-one-touch/-puzzle/-survival` (1.5–2.1 KB each). **Template intelligence:** `suggest_structure` / `game.mjs structure` over docs/agents/structures.json (5 structures, ≤2 matches, deterministic, copies nothing). **Composition recipes (gaps from Petal/Firefly):** `risk-reward-bonus`, `scarce-ability-recharge`, `escalating-threat` — each built by learning.smoke through MCP and passing on first run. Review fix found while testing: a stage counter (`every` → value → `variable` rule that spawns/setBehavior) now counts as a timed change; `setBehavior`/`shoot`/`setDarkness` count as changes. Batch: an operation with `type` instead of `op` now says so (found by writing the test). **Tests:** `scripts/m3b-design.smoke.mjs` 13/13; `learning.smoke` (RECIPES=the 3) 16/16; mcp.smoke expected tool list updated (+2 tools). **Limitations:** the review's hazard detection is tag/behaviour heuristic; concerns are questions, not proof; no claim the guides make games more fun until B5/human evaluation. |

## Next action

B3: verified repair knowledge (docs/agents/repairs.json, validator, `known_repairs` retrieval + bounded proposals,
a verification test that reproduces each verified record's failing fixture and passes it after the official repair).
B4: workflow/tool-selection guide and measured response bytes per layer.
