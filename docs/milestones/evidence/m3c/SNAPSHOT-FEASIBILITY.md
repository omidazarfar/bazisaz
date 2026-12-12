# M3.C C6 — Snapshot/Restore feasibility

Status: **investigation only. No restore API is exposed.** M3.C replays always start from frame 0.

## Why it matters

M3.D (solver, fuzzer) would explore branches from mid-game states. That needs either fast restore or
replay-from-start. A restore that is subtly wrong would produce false "witnessed" strategies and false
softlocks, which is worse than having no restore at all.

## State a faithful snapshot would have to capture

The owners below are in `src/runtime/Game.ts` unless another file is named.

| State | Owner | Capture? | Notes |
|---|---|---|---|
| Entities (position, motion, size, health, values, visibility) | `entities[]`, `Entity` | yes | Mostly plain data. Each entity also holds a PixiJS `view`, textures, `fx` and filters, which are renderer resources and must be rebuilt, not copied. |
| Entity identity | `uids` WeakMap, `uidCounter` | yes | Rule clocks, navigation agents and swept/overlap trackers key on entity objects or uids. |
| Gameplay RNG | `rng` (`GameplayRandom`, one 32-bit state plus a draw count) | yes | Easy. Added in M3.C. |
| Cosmetic RNGs | particles, weather, `vfx.random` | no | Except screen shake, which moves the world↔screen mapping, so a restored tap could land differently. This needs the VFX shake state, or a rule that shake is ignored during exploration. |
| Planck world | `physics.ts` | **hard** | Bodies, fixtures, joints, contact list, warm-starting impulses and island order. planck.js has no serializer. Rebuilding bodies loses contact caches and warm starts, so results differ within a few steps. |
| Overlap / contact trackers | `overlaps`, `contacts`, `swept`, `touching` | yes | Enter/stay/exit phases depend on the previous frame's sets. |
| Rule memory | `ruleClock`, `ruleDone`, `ruleTruth`, `ruleHeld`, `ownRules` | yes | WeakMaps keyed by Rule and Entity objects need remapping to restored entities. |
| Delayed actions / waits | `wait` continuations inside rule execution | **hard** | Pending action lists hold closures and context objects that reference entities. Serializing them needs a data form of the action cursor. |
| Sequences, tutorials | `SequenceDirector`, `TutorialRunner` (`sequence.ts`, `tutorial.ts`) | medium | Their own state machines, with ownership links to entities, and tutorial persistence in localStorage. |
| Attack slots, telegraphs, encounter | `encounter.ts` and the attack state on entities | medium | Slot ownership references entities. |
| Navigation | `NavSystem` grids, fields, agents (`navigation.ts`) | reconstruct | Caches. They can be rebuilt, but only in deterministic mode, because build deferral otherwise depends on time. Agents hold path progress, which must be captured. |
| Input | `pointers`, `pressed`, gesture state, tap queue, gates | yes | Held pointers and partial gestures (hold timers use `inputNow`). |
| Hitstop / slow motion | `slowScale`, `slowLeft` | yes | |
| Camera, view, layout | `camera`, `view`, HUD offsets | yes | |
| Scene and run | `scene`, `time`, `nextScene`, transition state | yes | A transition mid-fade is a separate state. |
| Saved values | localStorage `save:<appId>:*` | yes | Outside the Game object. |
| Audio, VFX, particles, renderer | `sound.ts`, `vfx.ts`, PixiJS | no | Cosmetic. They must be reset, not restored, and must not feed back into gameplay (shake is the exception above). |

## Options

| Option | Correctness | Cost per branch | Verdict |
|---|---|---|---|
| **A. Replay from the initial state** | Exact under the M3.C contract, and verified by checkpoint hashes | O(frames to the branch point). About 1–3 s per minute of gameplay headless in our measurements (see PERFORMANCE.md) | **Implemented and recommended for M3.D v1.** Bounded by replay-work limits. |
| **B. Replay from a validated checkpoint** | Needs a restorable checkpoint, which is option C | — | Not possible without C. M3.C checkpoints are hashes plus bounded states for comparison, not restore points. |
| **C. Full simulation snapshot/restore** | Blocked mainly by Planck internals and delayed-action closures | Fast | **Not feasible in M3.C.** It would need a planck serializer (contacts, warm starts) and a data form for pending waits. |
| **D. Restricted snapshot for a declared subset** | Feasible for games with no Planck bodies, no pending waits, no tutorials or sequences mid-run, and no navigation agents mid-path | Fast | **Candidate for M3.D.** Before any use, a guard must refuse snapshot when any unsupported owner is active, and a check must compare a restored continuation with a continuous run by hashing every frame. |
| **E. A separate logical exploration state** | Accurate only for an abstract model; it can disagree with the real engine | Very fast | Useful for puzzle and grid games only, and results must be confirmed by option A replay. |

## Verification required before any restore is trusted (for M3.D)

1. Continuous run vs. snapshot at frame F then restore, with the same inputs afterwards. The per-frame gameplay-state hashes must be equal for at least 600 frames.
2. Cover RNG draws, spawns and destroys after the restore, uid continuity, contact enter/exit across the restore boundary, a pending `wait`, a scene change and a held pointer.
3. Restoring the same snapshot twice must give identical continuations, and there must be no resource growth over 1000 restores (renderer objects released).
4. Every unsupported owner must cause a refusal with a reason, never a best-effort restore.

## Recommendation

M3.D starts with option A, replay-from-start with a work budget, using the M3.C replay runner. If profiling shows replay cost dominates, add option D with the guard and the verification above. Option C remains future work, gated on a planck serialization study.
