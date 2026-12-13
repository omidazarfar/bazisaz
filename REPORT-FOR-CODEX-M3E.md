# M3.E — implementation checkpoint (incomplete)

Draft engine PR: https://github.com/omidazarfar/bazisaz/pull/16. Base main `a8993bc`; M3.D merge `727811d363a46091662b96f65911a1d2259f0864`. Resume the exact sequence in `docs/milestones/evidence/m3e/STATUS.md` and do not restart completed milestones. This is not a request for acceptance or merge.

## What exists

A bounded review projects selected official Playtest Lab diagnostics into structured, source-associated findings. It can optionally capture a same-frame screenshot, attach selected input/gameplay counters, and include separately executed M3.C replay and M3.D exploration summaries only when their project/player identities match. Unknown, incomplete, unverified and heuristic evidence stays labelled. Screenshots are captured but unreviewed: no automated claim about perceived visibility, contrast, readability, beauty, enjoyment or fairness is made. Searches and solver witnesses retain their original scope and limitations.

A deliberately narrow before/after comparator uses two retained official Lab reviews with matched inputs, timing, layout, transforms and identities and exactly one selected declared object x-coordinate changed. The synthetic fixture demonstrates only that the projected-box condition changed; it does not establish rendered visibility, gameplay preservation, or human improvement. See `docs/milestones/evidence/m3e/visual-fixture/` and `COVERAGE.md`. A reproduced Lab cleanup bug was corrected to retain ownership and allow explicit retry if context disposal fails. Previously published games and the private recording were not changed.

Ludra's bounded evidence attribution and OpenGame's diagnose/repair/retest workflow informed conceptual decisions; neither code nor assets were copied. Broader frame differencing, arbitrary command execution, external models and automatic repairs were deferred. Exact source references and licensing are recorded in `docs/research/upstream-adoption.md` and the audit.

## Verification and limitations

The status and coverage files record observed focused tests, including the initial teardown failure and its correction, and earlier full CI failures caused by an omitted MCP tool in an exact expected-tool-set fixture. They are not final CI receipts. The latest source, completeness of rendered analysis and real-game improvements still require verification. No independent review, human evaluation, cost advantage, provider token savings or M3.E acceptance has been established. Prior performance debts, projected-state limitations and deferred original human replay compatibility remain open.

Remaining work includes actual rendered-evidence quality checks with false-positive controls, design-intent integration, broader gameplay UX diagnosis, a controlled real-game review/repair where supported, bounded resource and performance evidence, official interface regression, final source CI and reviewer documentation. Preserve missing evidence as unknown. Do not start M3.F or Audio A3; do not merge.

## Follow-up implementation, source `ea3555cf3678000a104a952a96235be51bfb462f`

The review can now request the existing M3.B design review and existing static diagnostics for the Lab-owned project. Both remain explicitly advisory or static. A bounded same-PNG 64×64 luminance sample adds measured rendered evidence without a readability or aesthetic verdict. A retained review ID supports inspecting a single finding; four reviews are retained. The official MCP and scripted CLI paths passed a focused actual-player integration test on this source; mock negatives cover screenshot association and bounds. An unchanged Pulse Harbor project was reviewed through the official player, with a frame2 PNG and structured result in `docs/milestones/evidence/m3e/pulse-review/`. Its two design concerns are hypotheses, not reproduced defects. No automatic game repair or human quality result followed.

CI [49101153866](https://github.com/omidazarfar/bazisaz/actions/runs/49101153866) on earlier source `1140249` failed one unrelated `smoke` assertion (basket score1/lives0; 477/478 checks). The cause is not yet resolved or classified as a historical flake. CI [49124449949](https://github.com/omidazarfar/bazisaz/actions/runs/49124449949) on `ea3555c` was queued at the last check, so no final-source success is claimed. Broad M3.E visual analysis, a specific reproduced real-game quality repair, resource measurements and independent technical review remain outstanding. PR #16 is still a draft.
