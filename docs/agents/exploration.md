# Algorithmic playtesting (M3.D)

Use `explore_game {config}` or `node scripts/game.mjs explore game.json request.json --out evidence.json`.
The algorithm sends ordinary inputs to the official player, with no model calls in its loop. It never sets
position, health, variables or resources. It replays each branch from frame zero; there is no restore API.

Start small: one objective, 2–4 actions, a shallow search. The initial storage is explicit (empty by default),
seed is required, viewport is CSS pixels and inputs are **fitted game view pixels**. Read the Lab view first if
using a filled phone layout. Tap at frame0 may correctly be refused by the game's scene-start tap grace;
include a wait action instead of bypassing it.

```json
{
  "format":"bazisaz-exploration/1", "operation":"solve",
  "initial":{"seed":7,"viewport":{"width":360,"height":640}},
  "objective":{"all":[{"path":"variables.score","op":">=","value":2}]},
  "actions":[
    {"id":"wait","frames":24,"inputs":[]},
    {"id":"tap","frames":24,"inputs":[{"frame":0,"type":"tap","x":200,"y":200}]}
  ],
  "progress":[{"path":"variables.score","target":2,"scale":2}],
  "probes":["variables.score"],
  "budget":{"candidates":20,"frames":500,"depth":3,"beam":2,"pathFrames":120,"wallSeconds":60,"runs":1}
}
```

A successful terminal objective is the conjunction of explicit assertions. Scene names never imply victory.
For staged objectives declare stage counters in the game and assert them; v1 does not add a temporal logic
language. Approved assertion paths/operations are exactly those in [replay](replay.md). Full live state is
used in-page; ambiguous object identities or unsupported/truncated observations never prove success.
`failure` is a list of terminal conditions (any passed condition stops a run); `invariants` must all remain
true at each step. An invariant violation is only a declared requirement failure, not automatically an engine bug.

Action inputs use the official Lab key/tap/pointer/hold/drag/swipe schema. `frame` is relative to that action.
All events, including gesture release, must precede its `frames` duration. Multiple pointers work through the
same lifecycle. Key/pointer state can carry across actions; invalid combined lifecycle paths are rejected and
counted. V1 supports **view** coordinates only (no dynamic object targeting, CSS/world action conversion,
hover, tilt, gamepad or text entry). Use explicit keyDown/keyUp for held actions across boundaries.
No executable strings, formulas or imported scripts are accepted in exploration requests.

## Operations

- `solve`: deterministic heuristic beam search, stable input declaration order for ties. Numeric progress
  terms rank candidates: `-weight * abs(actual-target)/scale` (distance clamped to1e6). `weight` defaults1;
  negative weights deliberately reward distance. This is never the terminal objective. No hash-based dedup.
- `fuzz` / `compare`: bounded policy episodes from the same initial conditions. `policies` are
  `{id,kind:"random"|"cycle"|"inactive"|"sequence"|"guided",actions?:[ids]}`. Sequence policies are author-defined
  strategies (resource-aware/hazard-aware/reaction variants can be expressed explicitly), not learned AI.
  `guided` uses one-step real-prefix lookahead ranked by declared progress (including generic resource/health priorities); this is informed diagnostic exploration, not human strategy. All candidate work is charged.
  Inactive requires an empty-input action. Random uses a separate seeded generator, never future gameplay RNG.
  The same game seed is used across policies; report it as matched diagnostic testing, not realistic humans.
- `timing`: requires `strategy:[actionIds]` with independently verified baseline and `variants`.
  A variant has `actionIndex` and optional `offset` (start delay/advance), `duration` (length and release offset),
  `dx`,`dy`, `omit`. Following actions shift with the changed action boundary. Negative/invalid lifecycle
  combinations are reported invalid. Successful variants are separately replayed. Failed variants are observed,
  not independent failure reproductions. Sparse samples do not establish an exact universal window.
- `recover`: `prefix:[ids]`, `recovery:[[ids],...]`. Replays each prefix+recovery from the initial state.
  An incomplete prefix is **recovery exploration**, not a softlock diagnosis; a successful independently replayed recovery changes
  it to `recovered`. No finite failed recovery set proves universal softlock. Include waits/regen/retry and
  previously successful strategies where relevant. V1 never certifies a confirmed universal softlock.

Optional `minimize:0..16` attempts action deletion for an assertion violation. Every accepted shrink is
re-executed and independently replayed; the original failure is preserved. No automatic knowledge promotion.

## Results and evidence

Compact summary: `status`, objective, seed/build/project identity, actual/charged work, witness id,
verification coverage, reproduced finding count, selected policy/variant results and limitations.
`solved` requires independent exact M3.C replay with all input/checkpoint/final comparisons and terminal
assertions passed. Other statuses: `exhausted`, `unsupported`, `invalid`, `error`, `interrupted`, `unverified`;
analysis can also return `completed`, `recovery-exploration`, `recovered`. An incomplete prefix is not evidence of a softlock; bounded recovery without a verified win remains exploration. **Exhausted means only no witness
found within the tested budget/retained beam.** No enjoyment, fairness or economic superiority claim.

`inspect_exploration {section}` retrieves summary/config/runs/witness/failure/suspectedFailure/minimized/regression/softlock/findings. `failure` is independently reproduced; `suspectedFailure` retains the first unverified incident. A regression and minimization require a reproduced original and the same invariant violation.
Only the latest result is retained in memory. Details over24KiB are refused with explicit truncation diagnostics;
this is never assertion evidence. For witness/failure/minimized/regression, `name` exports a flat named file in
the existing games sandbox. Exported recordings work with M3.C replay tools; proposals stay `proposed` until
review. `section:"cancel"` cooperatively cancels an active request. CLI SIGINT requests cancellation.

Information defaults `diagnostic`: objectives/progress/probes can inspect internal variables. `player-observable`
and `author-hints` record the author's declared boundary, **not an enforcement/proof** that hints are visible.
No hidden future random outcomes are read. An informed witness does not show humans can discover it.

## Bounds and limitations

Request96KiB, depth12/node12000; 1–16 actions, each1–360frames/≤128 expanded events; path≤3600frames/4096events;
beam≤16, depth≤32, candidate executions≤256, total charged frames≤120000, wall≤180s, policy runs≤32 perpolicy,
≤8policies, ≤24timing variants, ≤8recovery sequences, ≤16probes, ≤8heuristics. Defaults32executions/12000frames,
beam4/depth8/path1200/60s/4runs. Candidate execution budget includes independent verifications and minimization.
Full candidate paths are charged before admission (including prefix work and reserved work after early stops);
`frames` counts observed committed frames, unknown work after a thrown page evaluation is not claimed measured.
`chargedFrames` is the conservative work cap. Wall/cancel is cooperative between≤60candidate steps (600 during official replay); browser IPC/startup
can exceed it. One browser/context at a time; all candidate contexts are disposed, renderer update queues drained.
Retain≤32samples/run, ≤64KiB summary, ≤512KiB artifact (samples omitted explicitly first; witness never cut).

Full observation supported up to2048living objects/1024variables. Unsupported external semantics and ambiguous
assertions stop rather than invent evidence. Projected hashes do not include timers, delayed closures, held
inputs or Planck caches. Matching them does not establish interchangeable future states. No lossy state pruning;
beam retention itself is heuristic and incomplete. Cross-browser/Android determinism remains unproven.

Practical limits: a filled viewport can shift camera projection; a non-fixed object's declared x/y are world
coordinates, not tap-view coordinates. Use the existing Lab to find screen control positions. Automatic constant
heuristic notes mean suspected no-progress only. Rendering flush cadence can affect transformed visual input;
any material divergence during independent replay prevents a verified witness. No human-device fidelity implied.

Scalar text previews are capped at200characters plus ellipsis, with `truncated`/`originalChars` (assertion actuals:
`actualTruncated`). Assertion outcomes are computed on the full live value before preview compaction; the preview
itself is never a full-state assertion source. Imported collections are capped at4096entries before traversal.


M3.D-Final: fatal execution or context cleanup errors stop further context admissions; previous evidence remains available and an owned browser teardown is attempted. `activeContexts` counts opened contexts without confirmed disposal, including uncertain failed disposals. Timing variants must target an existing action. An unchanged effective input schedule **and elapsed duration** is `no-op`, not a successful modified variant; changed wait duration is meaningful even without events. Results provide the requested variant, change flag and frame delta. Sparse samples do not establish an exact tolerance.

Timing results distinguish a planned change (`changed`) from an actually exercised change (`exercised`). Only a variant whose dispatched input prefix or reached changed action boundary differs can count as `independentlyVerified` timing evidence. `replayVerified` separately reports replay outcome, including an unexercised control. Comparisons are conservative at the earliest terminal frame; untested suffixes are not robustness evidence. Failed browser teardown retains ownership and blocks new browser admission; an explicit later `close` can retry cleanup. A failed close does not prove process exit.
