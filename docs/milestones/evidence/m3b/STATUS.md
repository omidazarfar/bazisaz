# M3.B durable checkpoint — Agent Authoring Intelligence, Game Design Intelligence & Verified Learning

Branch `claude/friendly-rubin-qnwfip` from main 90b4cd71426fb29a099b4c29150f05000e2d841c (M3.A engine merge 25f5b14,
playtests 148df9f). Checkpoints B0–B6 here are M3.B's, not Milestone 2's B/B2. No M3.C–F, solver/fuzzer/snapshot,
Audio A3, model training or merge. Resume from the latest row; do not repeat valid experiments.

| Checkpoint | Status |
|---|---|
| B0 | Audit complete: [AUDIT.md](AUDIT.md). Reproduced on 90b4cd7: `sky:null` (A1), feedback target (A2), CLI batch envelope (A5), `check --restricted <file>` (A6), unknown batch op message (A11). A5/A6/A11 fixed as tools on this branch (scripts/game.mjs, src/editor/batch.ts). Upstream pinned clones: Ludra 37eabcb (DESIGN.md be8e6578…, SKILL.md b6d42863…), OpenGame c9bea37 (template-skill/README 63b3aa32…, debug-skill protocol.json 088da922…, debug-loop.ts 87840396…; verified = success OR fewer errors at lines 266–267, **not adopted**). |

## Next action

B1: compact design plan (format + validator), advisory design review, design guide and five genre skills through
read_guide/MCP/CLI/AgentApi.
