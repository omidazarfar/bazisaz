# M3.C status — deterministic replay, human recording, regression intelligence

Branch `claude/friendly-rubin-qnwfip` from main `829fdc6`. Brief: owner's M3.C brief (2026-12-11).
Not merged. No M3.D solver/fuzzer, M3.E review, M3.F benchmark, Audio A3 or new independent agent.

## C0 — Determinism and recording audit — done

- Revision: this commit (docs only).
- Work: `DETERMINISM-AUDIT.md` (classified table, contract decision, Ludra 37eabcbe references).
- Gameplay-relevant nondeterminism found: unseeded `Math.random` in 17 gameplay sites; navigation
  wall-clock build budget; reduced-motion changes hitstop; native async input/blur/resize; gamepads,
  tilt, text fields; initial localStorage.
- Tests: none (audit).
- Next: C1 — seeded gameplay RNG (`game.random()`), deterministic nav mode, canonical gameplay state
  hash, Lab `seed`/`viewport`/`storage`/`deterministic` start options.
