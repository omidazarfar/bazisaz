# M3.F.3 — Ranked improvement backlog

"Measured" = backed by a number in AUDIT.md. "Theoretical" = hypothesis. Benefits are **not** promises; every item needs the proposed benchmark to confirm.

## Top 5 for cost
| # | Improvement | Evidence | Kind | Expected benefit | Complexity / risk | Acceptance test |
|---|---|---|---|---|---|---|
| C1 | Compact, selective default Lab `observe` (no unrequested diagnostics around screenshots; entities ordered by relevance; delta since last observe) | 89% of Last Lamp playtest bytes (99 KB of 111 KB) were observe; ~19 KB screenshot observes carried debug/rules/audio blocks; entities list led with `bg` | measured (bytes), token effect unmeasured | large cut in stored/delivered bytes per playtest | low–medium; risk: hiding a diagnostic an agent needs → keep opt-in fields | default observe ≤ 2 KB on Last Lamp; all existing selected-field outputs unchanged |
| C2 | Cheap `shots`: settle by frame count (manual stepping), not real time | 1 s → 40 s, 6 s → 229 s for 8 shots | measured | minutes saved per authoring session | medium (use Lab stepping) | 8 shots < 20 s regardless of seconds argument |
| C3 | Tool-schema diet for MCP (short descriptions, lazy detail via `read_guide`) | 70 tools, 96 KB; `add_objects` 15.6 KB | measured size, token effect unmeasured | lower fixed context | medium; risk: agents lose discoverability | schema total < 40 KB with unchanged tool success on the calibration brief |
| C4 | Prevent avoidable failed calls (no-arg usage spam, clearer batch/part/art/design errors with the corrected call) | 8/62 failed (13%), 2 produced 5.4 KB usage each | measured | fewer retries | low | failed-call share < 5% on the same workflow |
| C5 | One-shot "create from brief skeleton → check → first playtest → export" higher-level operation | Last Lamp: 62 calls; Petal 38-op batch worked | theoretical | fewer calls and turns | medium | calls per game ↓ without lower acceptance |

## Top 5 for game quality
| # | Improvement | Evidence | Kind |
|---|---|---|---|
| Q1 | Design review that is *blocking-by-default advice* before first playtest (decisions, variety, pacing) | Petal original enjoyment 1/5, decisions 1/5; redesigned 2/5 | measured (owner ratings, incompatible questionnaires across games) |
| Q2 | Human-feedback loop reuse: recording + replay handed to the author for every playtest build | Last Lamp "ghost taps" could not be reproduced without recording (M3.C) | measured need |
| Q3 | Cohesive art-pack + feedback presets applied by default (hit confirm, blocked-action feedback) | Last Lamp refused attacks felt unresponsive | measured (owner feedback) |
| Q4 | Difficulty-curve check using M3.D exploration with plausible imperfect strategies | Last Lamp late-wave spike; scripted bot won but humans did not | measured |
| Q5 | Audio A3 (deferred): profile-level sound identity | graphics/UI/VFX rated 3 in Pulse Harbor | theoretical |

## Caveats
Nothing here is shown to improve the primary metric (cost per accepted game): that cannot be computed yet (no billing data, n=1 calibration). Ranking by evidence strength, not by expected size.
