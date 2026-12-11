# M3.0 / M3.A durable checkpoint

Branch `codex/m3a-visual-asset-intelligence`; base/authorization471380a657923541e307e0af4337fb63c2d986df. F engine mergef00f8b3a0323d727fd8f56d1ad864a9b8c36da70, playtests merge1c5912c5b50d273d0a2cba78936f78fe1d381308. M2 complete; D/E acceptance unchanged. Only M3.0/M3.A authorized; A3 here means art-direction checkpoint, not deferred M2 Audio A3. No merge/M3.B–F/solver/fuzz/restore/paid generation.

| Checkpoint | Scope / status |
|---|---|
| A0 | Complete564c74b: accepted-main visual/pipeline audit, small v1 actual/null measurement manifest, F descriptive backfills. |
| A1 | Complete20d7681, hardened5aefb0a: bounded media inspection/provenance/source records, bitmap ownership, malformed/oversize/unsafe rejection; focused and full CI passed. |
| A2 | Complete3f4f130: safe offline original vector PNGs, atomic editable cohesive packs/advisory direction, official shared AgentApi/MCP/CLI/editor. |
| A3 | Completea6a914f: focused guides/discovery, original-lantern recipe, bounded visual declaration notes; original import/CI issues corrected5aefb0a, fixture gating20fa45d. |
| A4 | Complete technical review checkpoint: matched source/state comparison, one independent trial, exact verified exports/source-byte equivalence, resource/payload evidence, draft PR12/15 and owner checklist; full CI20fa45d passed53 jobs/two expected skips. Human acceptance and merge remain pending. |

## M3.A-Final checkpoint (2026-12-11) — supersedes the next action below

Human M3.A acceptance is recorded (b5e5360; Pulse Harbor visual 42/55, Galaxy S23 Ultra). The two review findings
(66b05c5) are both **confirmed defects** and fixed in da7bd62 with tests in 50175bc (`m3-final-unit`, `m3-final`, both
added to `npm test` and the CI matrix); main merged in at 08e00db (PROJECT-STATE only). Details, reproduction,
limitations and compatibility: [M3A-FINAL-REVIEW.md](M3A-FINAL-REVIEW.md); raw output:
[final-reproduction.txt](final-reproduction.txt). Published builds stay representative; no re-export, new game,
independent agent, soak or benchmark. Final source 98230b7d679fb9a85474bf2959fd65e4ebe93167 passed standard CI https://github.com/omidazarfar/bazisaz/actions/runs/48814874295 (55 successful jobs, 2 dispatch-only skips, 0 failures).

Next action: independent merge review of engine PR12 and owner merge approval. Not merged. M3.B–F and Audio A3 not
started.

## Current next action (authoritative)

**M3.0/M3.A implementation and verification are complete for review.** Final source20fa45d8d43b235f823fe9a84a8073c0768eed66; https://github.com/omidazarfar/bazisaz/actions/runs/48771963918 completed success:51 test suites +scope/build =53 successful jobs, two dispatch-only plan/bot skips, zero failures/cancellations. Full55-job receipt:ci-final.json. Earlier failed/cancelled runs stay explicit in ci-initial.json/ci-corrected-interrupted.json; no historical-flake relabelling.

Draft engine PR12 https://github.com/omidazarfar/bazisaz/pull/12; draft playtests PR15 https://github.com/omidazarfar/bazisaz-playtests/pull/15 at da2b8a98aaffe6c53b76b0a4efda90e1cd1a39d7. Both open/unmerged. Review code/limits and the raw trial/comparison/export evidence, then collect owner human feedback/explicit merge approval. No live deployment, new ratings or M3.A acceptance inferred. Do not start M3.B–F/Audio A3 or repeat valid experiments/trials/soaks.

Exact resume/review: `git status --short`; `gh run view 48771963918 --repo omidazarfar/bazisaz`; `git diff --name-only 20fa45d HEAD`. Source/test/workflow code is frozen; only narrow M3A report/evidence sealing follows the tested source. Executable replay JSON fixtures are explicitly excluded from the skip guard. Reproduction commands map in COVERAGE and scripts/m3a/. General PROJECT-STATE/HANDOFF already direct readers here for authoritative final receipts; older checkpoint prose below is historical.

## Owner feedback

Pulse Harbor: Bazisaz somewhat weaker visually; gameplay/logic approximately similar; pull-magnitude communication better in Bazisaz. No overall score, winner or device inferred. F elapsed271/251/415 seconds are descriptive; verification differed, actual provider tokens/cost unavailable. Prior D/E4/5 acceptance preserved.

## Debts retained

B2 navigation budget, D saturated VFX cost, unproven disabled-profiler<2% target and unmeasured isolated E shipping-intelligence overhead. Address only a measured issue directly affecting current work; no repeated long soak or broad upstream survey.

A0 commands: `node scripts/m3-measurement.smoke.mjs` passed. `node scripts/trial-manifest.mjs new <new.json> <brief>` creates exclusively; `check <record.json>` returns structured errors. No game runtime changes, full build/CI still pending implementation. Existing source asset count0 in original Pulse Harbor;23 objects/12 rules gameplay scene,4/1 each win/loss. Saved screenshot baseline used without repeating valid browser workload.

A1/A2 draft implementation (after A0 commit564c74b): shared bounded embedded-header inspection, safe original vector declaration→PNG pack generation, SHA256/provenance, invalid-proof rejection, 16-ID/24KiB selective metadata and 1–16/4M-pixel atomic packs. Existing library provenance and shared AgentApi/MCP/CLI/editor integration extended; no game renderer changes. Initial focused unit and official browser tests passed (including20 bitmap close calls, tampering, malformed/SVG/URL inputs and offline web generation); build/typecheck passed. These are draft results, not final export/CI or checkpoint completion; metadata/animation/security/official tool tests continue before commit. No paid/model calls.

A1 reproduction/fix: accepted-main readImage created an ImageBitmap without closing it; deterministic ownership spy executed accepted source (0 closes) and current source (1 close), without claiming measured heap leakage. New imports preflight bytes/dimensions before decoder and record source/hash/unknown rights; generated art is explicit project-owned/CC0/CC-BY with attribution. Initial TypeScript drafts and structured error receipt/test-fixture issues were corrected; no historic flake label used. Limits/provenance/browser serialization caveat are in visual-assets guide. Build succeeded; m3-assets-unit, m3-assets and m3-import tests passed. No final CI/human acceptance claimed.

A2 fixes found by actual tests: MCP refusal initially lost structured error metadata; shared transaction refusal now preserves code/path/suggestion with no file/history mutation. Initial test wrongly supplied unsupported check_game restricted field; fixture corrected to the actual default restricted mode, no production workaround. Art source/proof/pack errors have exact paths; explicit replacement avoids accidental asset overwrite. Four-asset Pulse chart/player-state/sentry pack created through official art call, existing image/frameBy/shape styling and atomic visual batch; unchanged rules/positions/touch/physics/object counts and exact aim/aim-label declarations asserted (composition receipt). No new runtime primitive.

A3 source checkpoints: A0 564c74b, A1 20d7681, A2 3f4f130. m3-visual-unit passed after correcting fixture design meta (helper scene width was not HUD meta width); no production layout workaround. Official original-lantern recipe passed14/14 and inherited source-game assertion was extended specifically for the new Pulse Harbor source. Existing recipes/assertions preserved. Readability/beauty scoring, contact-sheet pipeline, external asset generation and renderer extensions deferred: no reproduced need.

A4 partial valid result: comparison.json plus6 exact associated PNGs captured via official Lab at0/94/792. Same263 recorded inputs/2402 frames per build,11 state samples (including frame0), sampled positions/velocities/health/values/sceneTime/variables equal, win694/loss2362/retry2402 asserted; no state injection. Original vs improved display images inspected: chart/grid depth, faceted pilot with existing state-controlled white aim frame, ring sentries, coin/wall shading and bold hierarchy; exact pull marker/label and all gameplay declarations preserved. This establishes functional evidence, not owner visual approval. No repeat required after documentation-only changes. Next: one focused clean-context trial, responsive/export checks, final source CI and draft PRs.

A3 final source integration:7 M3 suites added to npm test/standard CI, all old suites preserved; narrow evidence-only guard extended only to M3A report/evidence with source/test/workflow/guide/near-prefix negatives. Self-test and Node syntax checks pass. Standard full CI will test the committed stable source; source-equivalent report-only sealing will not rerun heavy workloads. Independent trial currently underway, no result claimed yet. Trial already discovered original art/inspection and38-op batch independently; reported backdrop-size and bare-array CLI repairs, raw metrics pending. Clarified existing batch guide's MCP-vs-CLI envelope ambiguity after this observed friction, no runtime API workaround.

A4 CI correction checkpoint (before final source freeze): first standard run48768867727 at a6a914f found two actual failures, not historical flakes. m3-authoring journal assumed test-output existed (clean-runner ENOENT); mkdir now explicit. Existing art.smoke Tiled fixture uses valid BMP raster input; new import guard rejected it, a confirmed compatibility regression. Added bounded uncompressed24/32bit BMP headers/MIME with plane/compression/stride/file/dimension checks, positive/negative unit fixture; original art assertions unchanged. Focused corrected suites must complete before commit; full CI then runs the corrected exact source. Preserve earlier run as failed/partial evidence, never green. Export player bytes are unchanged by this editor-only compatibility fix; final official API ZIP equivalence will determine whether existing valid export receipts can be reused.

A4 source correction verified: corrected m3-authoring MCP+CLI suite passed; m3-assets-unit includes valid BMP and compressed BMP rejection; original art.smoke57/57 passed including Tiled import. First-run actual failures preserved in ci-first-failures.json; no new failure called historical. Final source will be the correction commit containing these results; final full CI remains mandatory/pending. Player SHA stays bd9368ebbc68127243c2e99796cabb73b0dd333df7e22f546702a139fd28a66d across correction; editor-only media fix/test-journal changes do not alter playable bytes.

Independent trial completed once: Petal Afterglow,516.851125s recorded window (initial doc read preceded it by a few unmeasured seconds),5 original assets,38-op batch,9 Lab observations (5 state/4 PNG),8 additional design/tall survey captures,1850 manual frames/10 inputs/19 interactive operations. Actual win/collection, hazard loss, timer loss and retries verified without overrides; both completed/EOF-cancelled sessions released. Raw report/metrics/operation bytes/recording/export hashes retained under independent/. Wrapped subprocess stdout7698B excludes unwrapped discovery/interactive envelopes; provider usage/cost/model-call count null. Two declaration/CLI-shape repairs and one host EOF issue recorded; no engine bug, no second trial. The trial's exact source-a6 export/build matches the fresh source-a6 rebuild; correction player bytes remain identical. Root inspected two existing tall screenshots, not claiming physical-device quality or all12 agent screenshot inspections.

A4 final gate correction: reproduced that the new matched regression reads two JSON files inside general evidence-only directories, so edits to those executable inputs incorrectly returned evidenceOnly:true. Tightened the guard for exactly pulse-harbor-baseline.json and F bazisaz-author-lab-recording.json, with negative assertions; no historical data changed. All runtime/editor/export/other test source is unchanged from5aefb0a. The final standard CI must cover the guard correction too. This is a source-gating defect fixed before review, not a flake or a broad CI rewrite. Earlier runs remain actual partial evidence; no valid experiment is repeated solely for accumulation.

## Final A4 export/resource/productivity receipts — completed

Exact standalone Pulse/Petal bytes verified at sourcea6a914f; final source20fa45d retains the identical bd9368eb... player, and final official API emits the identical Pulse ZIP. Old verification receipts are preserved, not re-labelled. export-source-equivalence.json records current editor hash (BMP-only change), source relation and PR15 head. Historical f-pilot-*/D/E/BLINKSTRIKE/Ember folders have zero diff against playtests main1c5912c; new two folders only, registry/index28 games. Draft artifacts do not imply Pages deployment.

final-probe.json: design+phone-portrait official frame0 PNGs with state/run/project/camera; contexts closed. Selected2-asset raw shared-API projection2538 UTF-8 bytes vs43536 full asset JSON bytes; excludes MCP envelope/transport and proves no token/cost advantage. Four showcase assets/181536 declared pixels, player+5853B over hash-verified accepted F player; rasterizer remains authoring-only, no new runtime draw loop. No measured heap/GPU/phone FPS or repeated long soak. Twenty matched palette bitmap closures and accepted-main import-close reproduction are separate ownership evidence.

One Petal Afterglow trial used the intended tools/38-op batch and original5-asset direction without code access. Actual raw metrics plus validated reusable measurement manifest preserved.13 PNG captures total (4 Lab,8 survey,1 export visitor);12 Lab/survey screenshots agent-inspected, root reviewed two existing tall images.516.851125s window includes authoring/testing, initial doc read few seconds unmeasured; provider usage/billing/null isolated durations retained. No comparison to F415s/different brief or economic/quality ranking.

## Final seal (2026-12-11)

Full final-source CI observed success, not merely launched;55 jobs captured including53 successes/2 expected skips. Implemented/tested/export-verified/independently authored are distinct from independent engine technical review, human validation and merge, which remain pending. Existing D/E acceptance and F raw comparative feedback/elapsed remain unchanged; no numerical M3 score/cost winner. All post20fa45d changes are report/evidence only and checked by the narrow scope guard. No browser/session/experiment remains active or incomplete needing resume; only review/human disposition is next.
