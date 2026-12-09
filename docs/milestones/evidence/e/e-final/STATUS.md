# E-Final — current merge-readiness checkpoint

Implementation: **cedc3a2b2d1172db0241ab3d206a1399b5d83c70**. Focused corrected suite24/24 and all ten targeted suites passed; exact commands, source/player hashes and completed results in [tests.json](tests.json). New regression suite is registered in npm test and standard CI. Single standard full [CI run48318958705](https://github.com/omidazarfar/bazisaz/actions/runs/48318958705) is running at exact stable integration head **3e9ba244c9a4bbefbd0fe9a9b8203c69b81fa328** (runtime matches implementation cedc3a2); not yet claimed passed. Do not start a second broad cycle or repeat valid experiments.

Human acceptance is complete (main bd34ada): Galaxy S23 Ultra, all9 criteria4/5, mean4.0/5. No noticeable A/B difference; owner enjoyed gameplay and explicitly liked Firefly Post/idea. No winner, extra per-game score or measured phone performance inferred. Playtests PR12 merged f7e0e52; all four published E folders and historical artifacts remain intact. No new export or human test required: fixes address the reproduced edge cases without a material design/balance change.

The four reviewer areas are investigated and corrected or explicitly dispositioned in [REVIEW.md](REVIEW.md). At-most-once admission/cancelled-callback policy, end-of-step declarative scene transition and current-pose AABB limits remain documented for reviewer confirmation. No merge/F/A3/M3, new game/trial/upstream research, benchmark rerun, long soak or speculative optimization.

Next: collect the conclusion and all jobs for existing run48318958705; do not launch another full run. If successful, save ci-final.json here and update only E report/evidence paths, then return draft PR10 for reviewer confirmation and explicit owner merge approval. Interrupted work resumes from this run/head, not from E0.

## Original reproduction checkpoint (historical)

Baseline runtime reviewed99eb123; docs-only main merge80b144a recovers d391823 independent review and bd34ada human acceptance. No published game changed.

Reproduction: `npm run build`; `BASELINE=1 OUT=/tmp/e-final-baseline.json node scripts/e-final.smoke.mjs`. Actual18 scenarios:9 pass,9 fail, retained in baseline.json/log. Confirmed: padding can intercept exact target; padded priority/distance unspecified by implementation; reused ID down/up/down-miss retains owner; mover streak/afterimages sample provisional beyond-wall position; lunge lastX records provisional pose; rejected callbacks consume hit-once; reset within dispatch doesn't cancel remaining local batch; removal drops lack diagnostics. Existing correct: genuine overlap visual order, independent pointer capture/release outside/native lostcapture, callback-generated casts defer, independent attacks, hit-before-block and64-result cap. Admission cancellation after hidden/removed target is at-most-once admission, not guaranteed callback execution; contract will be explicit.

Next: minimal tiered picker and lifecycle cleanup; defer only opted-in swept actors' motion visuals to clipped pose; transactional callback admission and reset epoch/drop diagnostics. Focused suites first, then one standard full CI at stable final source. No benchmark/soak/upstream/trial/game/export repetition. No merge/F/A3/M3.
