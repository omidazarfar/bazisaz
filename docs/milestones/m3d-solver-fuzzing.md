# M3.D — bounded solver, fuzzing and autonomous playtesting

Authorized main f1cbb326d9cb8625dd3c3236580477f57abec551 after M3.C merge3eeb2f8/playtests24b8d68.
Only M3.D is authorized. M3.E/F, Audio A3, full restore, model training and another game/agent are excluded.

## Implementation

Shared Node contract/execution in `scripts/exploration-contract.mjs` and `scripts/exploration.mjs`, exposed through
Engine Agent API, `explore_game` / `inspect_exploration`, `game.mjs explore`. Actual official player and M3.C
input dispatcher/assertions/replay. No runtime/gameplay changes, second engine or inference dependency.

- Finite explicit action schedules normalized by existing Lab code; keys/tap/hold/drag/swipe/multiple pointers,
  cancellation and waits. View coordinates only. No hidden health/position/variable mutation.
- Deterministic heuristic beam ranking and seeded random/cycle/inactive/defined/guided policy exploration.
  Guided lookahead runs actual prefixes and can use generic resource/health priorities. Every lookahead is charged.
- Explicit terminal/failure/invariant assertions; progress ranking never substitutes for objective success.
- Independent frame-zero witness replay: project/build/seed/storage/viewport/inputs/checkpoints/final hash and
  full live objective assertion. No matching projected-hash branch dedup or state equivalence claim.
- Seeded reproduction of declared invariant violations, bounded action-deletion minimization, original preserved;
  proposed M3.C regression only, no automatic repair knowledge.
- Sparse timing/coordinate/duration/omission variants; successful variants independently replayed. Bounded recovery
  investigations only suspected/recovered, never universal softlock proof. Constant progress produces a heuristic
  note requiring recovery investigation, not a bug verdict.
- Selected values and finite samples/telemetry show resource consequences, rejected actions, damage/density and
  declared phase/pressure counters. No universal economy/fairness score, no hardcoded Last Lamp concepts.

## Contracts and boundaries

The concise configuration/result/security reference is [agent exploration guide](../agents/exploration.md).
Initial conditions are explicit. Objective conjunction is instantaneous; temporal milestones should be represented
by declared counters. Dynamic object-relative targets, automatic gamepad/tilt/text entry and unrestricted custom
policies are unsupported in v1. All strategies are labelled diagnostic/informed even when an author declares a
player-observable boundary; visibility enforcement/discoverability is not proven. No hidden future RNG is read.

Total work bounds include fresh prefixes, lookahead, verification, reproductions/minimization and context lifetimes.
Conservative charged frames are separate from observed committed frames. Cancellation/wall budget is cooperative
between candidate chunks or M3.C replay chunks, not a hard OS deadline. Browser startup/IPC can exceed it.

## Snapshot decision

Retain replay from frame0. Small measured prefixes/context startups already give usable witnesses; no evidence
justifies opening Planck/contact/delayed-closure restoration work here. M3.C hashes remain projections. Do not copy
stored display states into games, or merge equal-hash branches. Restricted/general restoration remains unverified.

## Evidence and gate

Authoritative [STATUS](evidence/m3d/STATUS.md) records exact revisions/tests/CI/commands and interruptions.
Original owner recording is absent: published project/player identity preparation is complete, human replay blocked.
Owner's exact feedback remains unchanged in PROJECT-STATE; no ratings inferred. Existing-game policies are authored
separately, never reconstructed from owner metadata. No new published game/export/playtests PR is necessary.

Stop at independent technical review. No merge or M3.E implementation. Carry B2 navigation, D saturated VFX,
unproven profiler overhead, isolated E diagnostic overhead, monitored M3.C transition uncertainty, incomplete hash,
unverified restore, partial human engagement and unproven economic advantage.
