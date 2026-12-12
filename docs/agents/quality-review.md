# M3.E quality review — early runtime foundation

This checkpoint covers only bounded runtime diagnostics from an active Playtest Lab session. Start a Lab with `start_playtest`, then call `review_quality_state {session}`. The CLI's existing `playtest` JSON-lines interface and non-interactive playtest script accept `{operation:"quality"}`. An observation does not advance the manual clock or capture a screenshot.

Each known diagnostic has a stable id, code, location, observed value, suggested investigation, frame, run, project revision and limitation. The player identity is currently unavailable in this projection and explicitly null. Inputs are obtained from the official Lab, not imported claims. The result is `partial` or `unavailable`, never an overall pass. No findings does not mean the game is good. Some diagnostics are heuristics even when their inputs come from runtime state.

For appearance, use the existing `observe_playtest` screenshot operation and inspect the frame yourself. This foundation does not infer actual occlusion, readability, perceived feedback, fun or fairness. Replay, exploration and controlled comparisons are not yet integrated; never infer a verified repair from a lower finding count. Use M3.C and M3.D directly where needed.
