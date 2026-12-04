# Milestone: Good by Default — plan and progress record

Owner approval: 2026-12-04, after the independent review (`BAZISAZ-TECHNICAL-REVIEW.md`, kept outside the repository).
Branch: `claude/friendly-rubin-qnwfip`. It starts from PR #2's head (`220d441`), which already contains PR #1's
two transport commits; Paper Alibi (PR #1's third commit) is **not** brought in. Nothing is merged without the owner.

Goal: the defaults an autonomous agent gets through MCP/CLI produce responsive, readable, juicy play, and the good
capabilities that already exist are discoverable by intent. Evidence comes from gameplay, not from feature counts.

## Compatibility strategy (decided first, applies to every increment)

- **Runtime fallbacks do not change.** An old project that omits an optional field behaves exactly as before.
- **Professional defaults are applied at authoring time**, by one shared function (`withAuthoringDefaults`, in
  `src/format/authoring.ts` and its Node mirror `server/authoring.mjs`, both reading `src/format/authoring.json`), used by the editor's new-block `make()`, MCP and CLI authoring of *new* objects/behaviors,
  and recipes/parts. The values are written explicitly into the project, so a game says what it does, an agent can
  read and override every value, and no hidden version switch exists.
- New fields are optional and additive: no `formatVersion` change, so no migration step is required.
- Profiles (controller, feedback) are **authoring presets that write explicit values**, not runtime modes, except the
  game-wide feedback profile, which is a single optional `meta.feedback` field whose absence means "as before".

## Increments (each: build, relevant tests, commit; a separate draft PR for infrastructure vs gameplay)

| # | Increment | Status |
|---|---|---|
| A | PR #2 corrections: transport change documented, unknown observation ids rejected, preflight listener timing, lab `layout: phone`, `frameTime`, `adaptiveGraphics`, scripted regression renamed, wording corrected, CI on head | done (614cf6f) |
| B | Controller: configurable accel/decel/air control/turn, coyote, buffer, jump cut; authoring defaults across editor/MCP/CLI/recipes; controller profiles; before/after tests | done |
| C | Feedback profiles: `meta.feedback` for engine events (jump, land, dash, hurt, death) + one `feedback` action for rule events (collect, interact, hit, destroy, victory); reduced motion | done |
| D | Contextual interaction (`interact` behavior + trigger, proximity prompt, key and touch); keyboard keys for on-screen buttons; declared inputs/orientation | done (declared inputs deferred) |
| E | Asset library: Kenney packs and interactive props (state pairs) exposed with intent search; restricted authoring provenance check | done (editor panel and minimal-style readability deferred) |
| F | Quality diagnostics separate from validity, with confidence levels | done |
| G | Agent guidance: recipes rewritten (experience, why, customise, mistakes, playtest), level-design principles | partly done (3 recipes, level-design guide) |
| H | Comparative demonstrations (old vs improved) and generic publication in `bazisaz-playtests` | done (Pages switch proposed, not made) |
| I | HANDOFF and final report | done |

## Deferred on purpose

Deterministic replay, full snapshots, renderer or loop rewrites, a general animation state machine, a first-class
FSM, new enemy archetypes, procedural level grammar, seeded randomness, multi-agent workflows, the independent
game-making experiment (to be run by a separate agent).

## Progress log

(newest first; filled as increments land)

### Authoring effort, before and after (counted on the JSON an agent must write)

| Task | Before | After |
|---|---|---|
| A pickup that answers (sound, burst, text, vibration, punch) | 5 blocks, 257 bytes, tuned by hand | 1 `feedback` block, 57 bytes |
| A player with professional feel | 267 bytes to write the equivalent; separate decel/turn/air/jump-cut not expressible | 152 bytes (defaults filled by MCP), or `set_controller` |
| Use a thing where it stands (door, lever) | 2 objects + 3 rules, 789 bytes (the Needle Run way), no prompt, no key | 1 behavior + 1 rule, 210 bytes, with prompt, key and touch |
| Find a gate picture with an open state | not possible (pack not in the library) | `library` search "gate" → `kenney:door_closed`, states open/closed |

### G — guidance (2026-12-04)

`docs/agents/level-design.md` (read_guide topic `level-design`): ten principles, each with a lab check. Recipes may
now say `experience`, `why`, `customize`, `mistakes`, `playtest` (rendered into recipes.md); filled for
platform-player, key-and-door and collectible-score. Start-here and AGENTS-GAMES name the new capabilities.
Not done: the other 14 recipes keep their earlier form.

### H — demonstration and publication (2026-12-04)

`benchmarks/needle-run-improved/` (README with a comparison table and two screenshots), built by
`scripts/benchmarks/needle-run-improved.mjs`, checked by `scripts/demos.smoke.mjs`. `scripts/benchmarks/export-game.mjs`
is the generic verified export. In bazisaz-playtests (branch `claude/friendly-rubin-qnwfip`): `publish-game.yml`,
`games.json`, `scripts/index.mjs`, the improved export. The original Needle Run files and workflow are unchanged.

### E — Kenney pack in the library, intent search, state pairs, restricted provenance (2026-12-04)

Problem: the CC0 Kenney pack was reachable only through the Sky Quest genre game, so agents drew gates as rectangles
or their own SVG ("a gate which does not look like a gate"). Change: `src/editor/packs/library.ts` derives 131
pictures from the sheets' frame names (families: door, lock, key, lever, switch, hazard, collectible, flag, sign,
spring, ladder, torch, block, structure, liquid, decoration, character, enemy), with search words, synonyms and state
pairs; `library`/`use_picture` (MCP) and `game.mjs library --search`/`picture` serve them. `src/editor/provenance.ts`
regenerates library and pack assets and compares them; MCP `check_game` (restricted by default,
`BAZISAZ_RESTRICTED=0` to turn off) and `game.mjs check --restricted` refuse anything else. Human import unchanged.
Evidence: `scripts/assets.smoke.mjs`. Limits: trimmed Kenney frames are checked by name and PNG type, not bytes
(they are cut together with their animation's frames); the editor's own Library panel does not list the pack yet;
the minimal style's readability problems are not addressed in this increment.

### D — contextual interaction and keyboard keys for buttons (2026-12-04)

Problem: Needle Run made the player tap a distant "activate" button to open a gate; there was no "use the thing
you stand next to" concept, and on-screen buttons could not be pressed from a keyboard.
Change: `interactable` behavior (prompt, distance, user group, key, once) and `interact` trigger; the core picks the
nearest one in reach (only one prompt shows), draws a bobbing prompt ("E  Open" / "Tap  Open"), and fires on its key
(E/Enter by default), a tap on the prompt or a tap on the object. `tapObject` gains an optional `key`. States
(open/closed) stay in rules, so any game can define them. Evidence: `scripts/interaction.smoke.mjs`.
Deferred: declared platforms/inputs in `meta` (diagnostics will read orientation and controls instead).

### C — feedback profiles (2026-12-04)

Problem: juice existed only as nine separate effect blocks that an agent had to know, pick and tune; generated games
were silent and flat. Change: `meta.feedback` (minimal, subtle, responsive, arcade, heavy; new games get
"responsive", absent = old behavior) answers jump, landing (by fall height), dash, damage and death; the `feedback`
action answers rule moments (collect, interact, hit, destroy, attack, victory…) with one block. Same moment on the
same object within 0.1 s is answered once; a shake never weakens a stronger one already running; `meta.reducedMotion`
or the device setting drops shake/punch/flash/hit-stop. Observations report `feedback.recent`. Evidence:
`scripts/authoring.smoke.mjs` part 4. Risk: the strengths are first values, to be judged by a person playing.

### B — controller and authoring defaults (2026-12-04)

Problem: an agent-authored player started and stopped instantly, had no jump control (a short tap = full jump) and
fixed coyote/buffer windows, because the good values only existed in the editor's Feel panel presets.
Change: new optional fields `walker.accel/decel/turn/air`, `jumper.coyote/buffer/cut` (absent = exactly the old
behavior); `authoring.json` holds the defaults and five controller profiles; applied by the editor (Inspector "add
behavior", the controls part), MCP (`add_object`, `add_prefab`, `add_objects`, and `change_*` for behaviors new to the
object) and the new `set_controller` tool / `game.mjs controller` command. Hand-written JSON is not rewritten.
Evidence (`scripts/authoring.smoke.mjs`, lab at 60 fps, speed 320, jumpSpeed 1100):

| controller | frames to full | to turn | to stop | short-tap jump px | held jump px |
|---|---|---|---|---|---|
| legacy (no new fields) | 1 | 1 | 1 | 247 | 247 |
| precise | 2 | 2 | 2 | 86 | 252 |
| action (default) | 4 | 6 | 3 | 94 | 252 |
| adventure | 8 | 11 | 9 | 114 | 252 |
| heavy | 17 | 27 | 16 | 252 | 252 |
| topdown | 4 | 5 | 4 | 94 | 252 |

Legacy equivalence: a walker with only `ease: 0.2` matches the old formula frame by frame (checked). Editor and MCP
sides produce identical JSON for every sample and profile (checked). Risk: the numbers are a measured starting point,
not a verified "feel"; they need a human play.
