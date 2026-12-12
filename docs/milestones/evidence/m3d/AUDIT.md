# D0 audit

Accepted main already supplies seeded gameplay RNG, deterministic navigation, fixed manual stepping, isolated storage, versioned pointer dispatcher, bounded observations, projected hashes, exact/compatible replay and reviewed regression proposals. No supported general restoration exists. Do not copy a display snapshot back into a game.

Missing capabilities: finite declarative exploration objective/action/budget contracts, model-free candidate generation, separately verified witnesses, seeded policy families, local timing variations, bounded recovery investigation and compact strategy/economy evidence. Extend shared Node tooling, preserve player/runtime behavior.

Human recording: missing original `game-recording-df273625a059a7d7.json`; only owner/reviewer metadata available. No input replay, eleven-checkpoint/final comparison or matching-player claim. Existing published Last Lamp source/build may be recovered separately; this cannot replace the original session. Owner feedback remains verbatim in PROJECT-STATE; no ratings inferred.

Safety choices: whitelist assertion paths/operations; explicit action schedules normalized by official Lab code; actual runtime only; no projected-hash pruning; beam retention is explicitly heuristic. Bounds must include prefix replays, verification, reproductions/minimization and context lifetimes. Result summaries separate successful witness, exhausted budget, suspicious behavior and reproduced assertion violation. No universal impossibility/fairness/fun claims.

## Reproduction/fixture corrections (not production defects)
- Initial4/12-frame tap action fixtures could not pass accepted scene-start TAP_GRACE0.35s. Kept policy wait24,
  never disabled the gate. First cold run exhausted wall budget; warm preflight~0.76–1.43s/context.
- Keeping validation's headless editor renderer active substantially increased context costs in early probes.
  Exploration now releases only that private validation page before its sequential players; live user editor untouched.
- An early ambiguity fixture duplicated a declared id / used unsupported trigger `enter`; corrected to legal prefab
  count2 on `start`. No production validation weakened.
- Initial resource test regenerated faster than the supposed rapid attack and never underflowed; corrected the
  deterministic defective fixture to slower regen plus explicit rapid actions. Guarded production-style fixture
  refuses shortage, counts rejected actions, and recovers after regeneration.
- Two-tap policy without a start wait only scored1. Added normal24-frame wait; did not force a successful result.
- Last Lamp world target coordinates were not view coordinates at the filled phone viewport. Preflight captured
  actual projection (world360,758 → screen360,864); published game and input transforms unchanged. Missed-title
  probe is preserved and excluded from gameplay/resource conclusions.
