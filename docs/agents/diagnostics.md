# Diagnose selectively

Use `observe_playtest {session,mode:"state",entityIds:["enemy"],fields:["health","attack","values.cooldown"],diagnostics:["rules","collision","input"]}`. Start from the symptom, inspect a bounded record, reproduce once, repair that declaration. Screenshots are for appearance; state observations do not create PNGs or advance gameplay. Read playtest for profile/resource counters and finite limits.

| Symptom/code | Inspect / repair |
|---|---|
| Tap ignored | input rejected target/exact/padded/nearest decisions; onboarding gate owners/intersection and reading freeze. Hidden/destroyed/disabled targets are intentionally rejected. |
| runtime.collision-callback-rejected | collision recent reasons distinguish missing function/capacity; geometric hit is not executed damage. Narrow simultaneous casts or fix called-rule names. |
| runtime.collision-result-truncated | Bounded64 results; narrow hitTag/mask/region. Do not remove admission limits. |
| runtime.overlap-capacity | Narrow groups; max1024 pairs per state. Enter/stay/exit have distinct lifecycles. |
| runtime.essential-warning-unrepresented | Inspect warning reserve and simultaneous attack sources; decorative work must not consume essential communication. |
| runtime.decorative-budget | A note: requested visual effects exceeded finite admission. Inspect readability before changing effects. |
| runtime.input-gate-conflict | Inspect sequence/tutorial owners and allow references; gates intersect. |
| runtime.onboarding-note | Read bounded end reasons and phase before editing a lesson. |
| runtime.hud-notice-deferred | Intentional note: no safe notification slot. Inspect HUD/tutorial/warning reservations or issue fewer notices. |
| Rule did not act | Separate evaluated, matched, conditionPassed/Failed, actions/otherwiseExecuted, skipped and blocked; recent ran:false is not execution. |
| Slow frame | Optional CPU profile distributions, actual workload/resource counters, then targeted measurement. CPU render submission is not GPU time or device FPS. |

`batch_edit` errors include stable code/severity/index/path/expected/suggestion for high-value structural cases. Retrieve the exact block with search_catalogue; correct only the named field. Static quality notes and automated functional tests cannot establish enjoyment or prove a goal unreachable in every dynamic design. Exact token/billing metrics are unavailable unless the model platform supplies them.

For bounded static notes use `check_game {structured:true,codes:["quality.no-ending"],limit:4}`. Groups count findings, details are capped32, and unavailableCodes distinguishes a code with no current finding. Ordinary `check_game` retains its human-readable response and restricted-asset checks. A static no-ending note asks you to inspect the declared goal; it is not proof every dynamic game path is unwinnable.

M3.A visual declaration notes use `quality.visual-*`: asset-inspection (bounded media check unavailable), asset-rights (recorded unknown import licence), animation-size (different frame dimensions), tiny-ui and outside-design (heuristic design-space checks). Retrieve topic visual-assets for the smallest repair workflow. Use inspect_assets for exact measured/sampled/declared distinctions. No note proves beauty, actual camera visibility or enjoyment; palette exceptions are intentional metadata, never automatic errors.

M3.E early checkpoint: `review_quality_state {session}` projects bounded runtime diagnostic findings from the active Lab frame; CLI `playtest` operation `quality` uses the same adapter. See `quality-review.md` for evidence limits. It is partial, not a visual or complete quality review.
