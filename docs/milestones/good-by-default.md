# Milestone: Good by Default — plan and progress record

Owner approval: 2026-12-04, after the independent review (`BAZISAZ-TECHNICAL-REVIEW.md`, kept outside the repository).
Branch: `claude/friendly-rubin-qnwfip`. It starts from PR #2's head (`220d441`), which already contains PR #1's
two transport commits; Paper Alibi (PR #1's third commit) is **not** brought in. Nothing is merged without the owner.

Goal: the defaults an autonomous agent gets through MCP/CLI produce responsive, readable, juicy play, and the good
capabilities that already exist are discoverable by intent. Evidence comes from gameplay, not from feature counts.

## Compatibility strategy (decided first, applies to every increment)

- **Runtime fallbacks do not change.** An old project that omits an optional field behaves exactly as before.
- **Professional defaults are applied at authoring time**, by one shared function (`src/format/defaults.ts`,
  `withAuthoringDefaults`), used by the editor's new-block `make()`, MCP and CLI authoring of *new* objects/behaviors,
  and recipes/parts. The values are written explicitly into the project, so a game says what it does, an agent can
  read and override every value, and no hidden version switch exists.
- New fields are optional and additive: no `formatVersion` change, so no migration step is required.
- Profiles (controller, feedback) are **authoring presets that write explicit values**, not runtime modes, except the
  game-wide feedback profile, which is a single optional `meta.feedback` field whose absence means "as before".

## Increments (each: build, relevant tests, commit; a separate draft PR for infrastructure vs gameplay)

| # | Increment | Status |
|---|---|---|
| A | PR #2 corrections: transport change documented, unknown observation ids rejected, preflight listener timing, lab `layout: phone`, `frameTime`, `adaptiveGraphics`, scripted regression renamed, wording corrected, CI on head | in progress |
| B | Controller: configurable accel/decel/air control/turn, coyote, buffer, jump cut; authoring defaults across editor/MCP/CLI/recipes; controller profiles; before/after tests | planned |
| C | Feedback profiles: `meta.feedback` for engine events (jump, land, dash, hurt, death) + one `feedback` action for rule events (collect, interact, hit, destroy, victory); reduced motion | planned |
| D | Contextual interaction (`interact` behavior + trigger, proximity prompt, key and touch); keyboard keys for on-screen buttons; declared inputs/orientation | planned |
| E | Asset library: Kenney packs and interactive props (state pairs) exposed with intent search; restricted authoring provenance check | planned |
| F | Quality diagnostics separate from validity, with confidence levels | planned |
| G | Agent guidance: recipes rewritten (experience, why, customise, mistakes, playtest), level-design principles | planned |
| H | Comparative demonstrations (old vs improved) and generic publication in `bazisaz-playtests` | planned |
| I | HANDOFF and final report | planned |

## Deferred on purpose

Deterministic replay, full snapshots, renderer or loop rewrites, a general animation state machine, a first-class
FSM, new enemy archetypes, procedural level grammar, seeded randomness, multi-agent workflows, the independent
game-making experiment (to be run by a separate agent).

## Progress log

(newest first; filled as increments land)
