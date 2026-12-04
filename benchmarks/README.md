# Game-quality benchmarks — Phase 0

The product question is whether agents can create better games with Bazisaz than by programming them directly.
This milestone establishes technical measurement and a human procedure; it does not answer that product question.
Projects live here, separate from `examples/`, `play/` and owner games. Benchmarks are evaluation fixtures, not
editor templates or starter games. Do not copy a commercial game's design or import custom artwork.

| Direction | Quality question | First measurements | Status |
|---|---|---|---|
| Needle Run | Can precise movement, jumping and interaction feel readable and responsive? | movement px/frame, jump timing, failures/retry, completion, image/state alignment | Small original Relay Crossing implemented |
| Cinder Drop | Do combat feedback and risk/reward support clear decisions? | hit/reaction delay, readable damage, risk choices, recovery | Design slot only |
| Dune Relay | Does motion/camera/atmosphere remain coherent? | camera lag/overshoot, visibility at speed, control continuity | Design slot only |
| Pulse Gate | Is timed action understandable with rapid retry? | timing window, failed attempts, retry delay and repeatability | Design slot only |
| Orchard Orbit | Does progression create pressure without confusion? | escalation pace, decision diversity, readable rewards | Design slot only |
| Lantern Current | Can players predict physics/environment interactions? | response, contacts, goal clarity, surprising failure causes | Design slot only |

Each future benchmark should keep an editable project, exact engine/build and canonical project hashes, timed
authoring operations, input contract/controller settings, continuous real-gameplay records, screenshots correlated
with frame/state, technical outcomes, an explicit fixture/gameplay distinction, and actual human feedback (or null).
Use the same tasks/devices/time budget for a future direct-programming comparison; none was conducted here.

## Implementation baseline, checked 2026-12-04

Remote main was `ce340a3995daba221ea2d3e3cd2098e552084b6f`; cloud branch and draft PR #1 head were
`089378bf58f60228f1ea915cd4ece0e3f6efa214`. These were fetched and rechecked, not assumed from the audit.
All three PR commits were reviewed:

- `7fe5c826c169baf8979e272b11aa92339b8446d4`: exact-file isolated loopback transport, browser selection and
  readiness preflight. Reused by cherry-pick `cc936c4`.
- `dba9ff6f036365f871dd493d32261312cf678327`: standalone HTTP editor/offline flag and network failure
  diagnostics. Reused by cherry-pick `1d7e881`.
- `089378b`: adds Paper Alibi JSON/HTML (~19k lines); unrelated game content excluded. PR #1's metadata did not
  describe that addition. It is not evidence that the whole PR is safe to merge.

Development branch `feat/agent-playtest-phase-1a` starts from main plus those two reviewed transport prerequisites.
Main is preserved. No existing game was edited. This is a draft PR for owner review, not a merge approval.

The transport serves only each exact built entry on separate private 127.0.0.1 origins, Host checked, no directory
serving or permissive browser-security flags. Legacy tests still opened exact `file://.../dist/index.html` and
`dist-editor/editor.html` paths: the shared browser adapter now maps only those exact entries to this transport,
including template query strings, and closes listeners with the browser. The editor's one direct navigation was
adapted too. Explicit file transport remains an opt-in for environments where local-file loading is supported.
`npm run test:cloud-agent` checks routes/origin separation/cleanup and blank-project authoring/readiness.

The historical audit findings (contact-condition inconsistency and a pathfinder goal in a blocked cell) remain
tracked and unchanged. They are not prerequisites for this small benchmark; no broad collision/path semantics changed.

## Evidence conventions

`node scripts/benchmarks/needle-run.mjs` regenerates the data-only game using official built-in picture/check APIs
and records per-operation wall durations in `test-output/phase-0/authoring.json`. This engine-development builder
assembles supported definitions; it is not an exam of a fresh authoring agent. It adds no custom artwork/code to games.
`npm run benchmark:needle-scripted` replays a **fixed input script** through the official MCP playtest tools, then a fresh
re-execution. It is a scripted regression (the benchmark stays completable), not adaptive play or an acceptance of quality.
`node scripts/benchmarks/export-needle.mjs` uses the official web exporter and checks the actual standalone HTML
in a fresh normally ticking browser, external HTTP blocked, with a real Play click. Exported games/evidence stay in
ignored `test-output/`, distributed privately for review rather than committed to the public playable-game tree.

The review package includes raw logs and machine-readable outcomes, not fabricated scores. A legacy one-shot
`Engine.run` probe at the reviewed old build records existing runtime behavior and its fixed-input limitation.
See Needle Run's README for the human procedure and current controller measurements. Hardware/device input latency,
sound quality by ear, human enjoyment and a direct-programming comparison remain unmeasured.

Regression qualification: the old CLI test assumed random Star Catch would always lose all five lives within
25 seconds; CI observed one life remaining. The unmodified random example still runs/checks/exports as before.
A separately named fixed-spawner COPY now exercises its real miss/life/game-over rules for the CLI loss-path
assertion. It is an isolated test fixture, not acceptance gameplay, a change to the example, or seeded replay.
The MCP schema security check distinguishes a fixed keyboard-key enum named `code` from executable code; all
other command/code/path restrictions remain, and arbitrary keyboard source strings are rejected by the service.
