# Calibration provenance (B1)

"Contemporaneous" = recorded when it happened (visible in the session transcript or a file written then). "Recovered" = reconstructed later from independently checkable evidence. Anything else stays null in the trial files.

| Item | Value | Status |
|---|---|---|
| Brief as given to agents | `raw/B1-brief-as-given.txt`, sha256 `1afd3c72…8a04` | contemporaneous file; a condensed form of the frozen B1 in BRIEFS.md, **not byte-identical** to it |
| Time budget | 900 s (15 min), stated in the brief text | contemporaneous; instructed, not enforced |
| Engine baseline | `44b4133e3d9a6d4807e0f5312e23b30ca5fcd207` (commit that added the first evaluator, the HEAD when the agents launched) | recovered from git history; engine source unchanged since except M3.F tooling |
| Phaser | 3.90.0, `phaser.min.js` sha256 `e92ddef1…a7a7`, vendored offline | contemporaneous (npm pack, file hash) |
| Model | `claude-sonnet-5-5` | recovered: Agent tool default inherits the session model; the serving model of each subagent was not independently verified |
| Model settings | defaults only; no effort/temperature set | recovered from the launch calls |
| Authoring start/end timestamps | not recorded (only the Agent tool duration) | unavailable (null) |
| Tokens | platform totals 72,171 / 71,339 / 109,574 (Agent tool metadata) | contemporaneous; no split, no cost; cached/reasoning cannot be double counted because they are not recorded; infrastructure/asset cost not recorded (nothing was paid) |
| Tool calls | 3 / 5 / 19 | contemporaneous (Agent tool metadata) |
| Candidate artifacts (sha256) | canvas `index.html` `b788864b…0546`; phaser `index.html` `895cfab4…d7b9f3` (blind copy with `lib.js` rename `d0d94526…`); bazisaz export `index.html` `e737941f…12b8`, project `0b9b4a95…796b`, zip `02094544…7413` | contemporaneous |
| Evaluation artifacts (sha256) | `raw/eval2-40s/eval2-canvas.json` `a394b3db…9009`; `raw/eval2-phaser.json` `eeaa95f2…ca6a`; `raw/eval2-bazisaz.json` `31b8ab15…ce27` | evaluation run this pass |

## Agent-reported versus independently verified

| Claim | Agent said | Evaluator v2 (real taps, read-only state) |
|---|---|---|
| Start by tap | all yes | verified (all three) |
| Hop responds to a tap | all yes | **state verified** for all three (lane changed after every tap, never in no-input controls); screenshot difference **inconclusive** because every game animates |
| Loss | canvas yes, phaser yes (idle), bazisaz yes | verified for all three |
| Retry without reload | yes | verified for all three |
| Victory | canvas no, bazisaz no, phaser only by skipping the clock | **unknown** for all three: no legitimate-input run reached it; this is not evidence that it is impossible |
| Runtime errors / external requests | none | none observed |

Comparisons are therefore **partially verified**. Limits: read-only state adapters are game-specific (declared per candidate, reported apart from the method-neutral checks); the four tap-cadence strategies are not skilled players.
