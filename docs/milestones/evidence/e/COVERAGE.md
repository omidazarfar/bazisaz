# E executable coverage map

The standard workflow at final integration sourced1d0a1b runs the same suites as npm test plus existing CI-only agent coverage. Standard run48285274348 passed39 jobs with2 expected skips and0 failures; exact conclusion/job list is in ci-final.json, linked from STATUS. Counts below describe focused coverage, not arbitrary acceptance scores or claimed human quality.

| Requirement | Executable/evidence |
|---|---|
| Exact/padded/nearest ordering, visibility/destroyed/disabled, HUD precedence, transforms/shake/punch, cancel/focus/multipointer/gates/freeze/restart/sling cleanup | e-input.smoke (28), unchanged D VFX60, standard C/onboarding suites |
| Pointer/hit Amounts, editor optional refs/touch/query sensor, strict malformed references and unsupported fields | e-input, e-editor (3), amounts/catalogue, E authoring fixtures |
| Point/radius/AABB/segment/ray/sweep, masks/sensors/exclusions, normals/fractions/initial overlap, deterministic near-tie order, incremental grid/oversized bounds | e-spatial-unit (9) |
| Thin wall,2000-unit/s projectile, glide/lunge, diagonal, initial overlap, filters/tied targets/behind wall/piercing/hit-once/independent attacks | e-collision (16);15/30/60/120 manual inputs,120Hz substeps |
| Target moving during attack; explicit unsupported between-pose relative TOI | e-collision moving-target scenario at four rates; e-spatial-unit negative-contract assertion |
| Overlap enter/stay interval/exit/removal/reentry, sequence waiter, VFX collision-neutral, native bullet, attack warning/recovery/target destruction | e-collision; existing encounter/lifecycle/B/B2 suites |
| Scene pointer control ownership, concurrent joystick/attack, cancel, world/CSS coordinates, tutorial drag→swipe, legacy gesture compatibility | e-controls first5 |
| Removed custom overlap owner retention | e-controls sixth:836 cached roots/4 live before;4/4 after,836 enter, recent32 |
| Down/move/up/cancel/hold/drag/swipe/concurrency/scheduling/manual wait, state/image/fields/custom/missing/destroyed/legacy optional-field omission, rule branches, recording, history/limits/restart/teardown/scripts | e-playtest (25), playtest legacy (44), curved points unit receipt |
| Official authoring recipes | e-mobile-selection/e-swept-projectile/e-gesture-overlap built/checked/played through MCP; metadata assertion corrected without weakening it |
| Actual non-TTY CLI/scripted gameplay assertions | e-showcase/playtest.json → lab-final/result.json:10 assertions,80 acknowledged frames, matched PNG/state |
| Source-free independent discovery/authoring/gameplay | e-independent report/metrics/actual700-frame recording; no second trial; presentation diff only four outlines |
| Standalone verified exports | exports.json + each verification.json; source/HTML/ZIP identity, running clock, zero errors/external requests; B Enter→arena |
| Query/resources/observation overhead | e2-query-benchmark.json, e2-browser-query-benchmark.json, e3-lab-benchmark.json, short owner churn |
| Existing C/D/B/B2/audio/controllers/export behavior | Standard full CI at final source; historical D acceptance retained separately |

No local monolithic npm test rerun solely to accumulate evidence; standard CI runs all suites per configured matrix. Expensive performance, export and authoring-trial browser workloads were sequential locally; existing standard CI parallelism retained. The brief bounded offline-probe overlap while stopping the incomplete local audio attempt is documented in audio-ci-investigation.json; no performance result comes from that attempt. Initial invalid entry-grace fixture was corrected rather than changing the runtime contract. All interrupted/superseded CI runs remain explicitly incomplete/cancelled, with actual failures preserved. No new failure was excused as historical.
