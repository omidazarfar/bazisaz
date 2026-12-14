# M3.F.0 — Baseline audit

Source of every number is named. Labels: **verified** (checked against raw files this milestone), **measured** (run this milestone), **claimed** (published by someone else or an earlier report, not re-checked), **hypothesis**, **unavailable**.

## 1. Historical numbers re-checked

| Claim | Status | Detail |
|---|---|---|
| Pulse Harbor pilot: Canvas 271 s, Phaser 251 s, Bazisaz 415 s | verified wording (`evidence/f/pilot/RESULTS.md`) | n=1 per method; Bazisaz author had a Lab (2402 frames, 263 events, 9 state observations, 1 PNG) while the others had no browser; Bazisaz author used an external Python JSON helper instead of `batch_edit`; no provider usage, cost or ratings. **Not a speed comparison.** |
| Last Lamp: 62 wrapped CLI calls, 8 non-zero exits | verified against `calls.jsonl` | 62 rows; failures at call 1, 2 (no args, usage text), 8, 11, 38 (`batch`), 9 (`part`), 31 (`art`), 59 (`design`) |
| 863,094 B stdout; 829,204 B from playtest | verified | playtest = 96% of stdout; 12 playtest calls, 9 of them 70–112 KB; stdin to playtest 189,673 B |
| ~22 min authoring | verified as bounded | first-to-last call span 1234 s (20.6 min); summed call time 543.8 s; STATUS records ~22 min |
| ~229 s for one `shots` | verified | 1 call, 228.8 s, 424 B stdout |
| 217,237 total tokens | claimed (platform-reported total) | no input/output/cached split, no cost; **not in `calls.jsonl`** |

## 2. Stored versus delivered

The wrapper redirected large playtest output to `lab-*.log` files (sizes equal the stdout bytes of the matching calls). Whether the author read those files back into its context is **unknown**; therefore 863 KB is a *stored/produced* figure, not a context figure, and no token count can be derived from it. Bytes are never converted to tokens in this report.

## 3. Where the playtest bytes come from (lab-full.log, 111,430 B, 33 JSON lines)

- 14 `observe` results = 99,245 B (89%); 16 `advance` results = 10,575 B. Repeated constants (settings, projectRevision, recordingPath) ≈ 7%.
- The ~19 KB observes are `mode:"screenshot"` results that also carry unrequested diagnostic blocks: `debug` 6.3 KB, `rules` 3.8 KB, `gameplay` 1.5 KB, `audio` 1.3 KB, plus feedback/vfx/encounter/collision and an `entities` list (2.6 KB) showing 12 of 32 entities with `bg` objects first (`entitiesTruncated:true`, low-value items first).
- Conclusion (measured): default observation is oversized and not selective; most of the volume is redundant diagnostics around a screenshot.

## 4. Time

- `shots`: re-run this milestone on `m3b-last-lamp` (4 scenes × 2 shapes = 8 shots): **1 s settle → 40 s total (~5 s/shot)**; the original 6 s settle → 229 s (~28.6 s/shot). Cost is a real-time wait scaling ~4× with game time in this headless container, not output size. Environment-dependent.
- Summed call time (543.8 s) is under half of the 1234 s span: ≥ 690 s was agent thinking / waiting between calls (hypothesis: model reasoning; not separable without provider timing).
- CLI startup: `game.mjs new` 0.125 s (measured). Not a cost driver.

## 5. Context overhead of the interface (measured)

- MCP: 70 tools, 96,460 B of tool schemas. Largest: `add_objects` 15,625 B, `add_prefab` 7,699, `add_object` 7,685, `add_rule` 4,481, `add_scene` 4,147, `change_settings` 4,001, `read_guide` 2,352, `run_game` 2,191; smallest `list_games` 248 B. Connect 248 ms. If an agent loads all of them up front that is a fixed cost of tens of thousands of tokens (hypothesis: bytes/≈4 ≈ 24k tokens; unmeasured). The CLI path avoids this but has its own usage text (5.4 KB per no-arg error).
- Docs: quick-start 3,712 B, workflow 2,803, game-design 5,616, replay 15,557, playtest 27,612, `AGENTS-GAMES.md` 60,364 B (a monolith an agent should not read whole).

## 6. M3.D efficiency microbenchmark relevance

The M3.D microbenchmark showed fewer tool operations and smaller responses on constructed tasks. The Last Lamp log shows the real dominant costs are (a) default playtest observation size, (b) a real-time `shots` wait, (c) 8 avoidable failures (usage text, batch/part/art/design argument errors). M3.D's compact/selective responses address (a); they do not address (b) or (c). Its relevance to actual authoring is therefore **plausible but unproven**; the calibration trial records whether authors use them.

## 7. Largest likely sources of avoidable cost and quality loss

1. Oversized default playtest observation (measured, 89% of playtest bytes).
2. Real-time `shots` wait (measured, ~5–29 s per shot).
3. MCP schema payload (measured 96 KB; token effect unmeasured).
4. Avoidable failed calls: 8/62 (13%) (measured).
5. Documentation monolith (60 KB) (measured size; read behaviour unknown).
6. Quality: owner ratings show game-design weakness (Petal original enjoyment 1/5) is a bigger risk than technical correctness (all three games 5/5 smoothness). Questionnaires differ across milestones; no trend is inferred.

## 8. Alternatives (pinned, from `evidence/f/STRATEGIC-UPSTREAM.md`)

| System | Revision / licence | Status |
|---|---|---|
| Ludra | `37eabcbe…` MIT | source inspected earlier; **needs its own model/provider runtime** — not runnable under the same model and budget here |
| OpenGame | `c9bea377…` Apache-2.0 | paper baselines assume Phaser 3; provider-backed asset synthesis tools; **not runnable under equal conditions** |
| Phaser | pinned in the protocol (offline vendored copy) | mandatory method |
| Canvas/JS | none | mandatory method |

Ludra/OpenGame are recorded as **not runnable / not compared** — a feasibility finding, not a failure of either system. No code was copied.

## 9. Unavailable

Provider receipts, per-turn token splits, context-over-time, what the Last Lamp author actually read, human-intervention counts for the pilot.
