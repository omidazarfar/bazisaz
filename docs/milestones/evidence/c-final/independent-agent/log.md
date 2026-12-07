# Log: onboarding platformer with Bazisaz (outside-agent run)

## Discovery
- Read CLAUDE.md (given in context): points to AGENTS-GAMES.md for games.
- Read AGENTS-GAMES.md fully. Onboarding features found in section "Tutorials and timed sequences" and "Onboarding that players understand" (14 principles + checklist + recipe names: first-run-movement, objective-line, lesson-per-level, stuck-hint, skip-and-replay, contextual-ability).
- Read docs/agents/start-here.md, playtest.md, level-design.md, quality-bar.md.
- Read docs/agents/recipes.md: headings, platform-player, collectible-score, lives-and-game-over, levels, start-screen, game-over-screen, pause-menu, and all onboarding recipes (first-run-movement .. stuck-hint).
- Ran `node scripts/game.mjs` (help).

## Commands
1. `node scripts/game.mjs` (help) -> list of commands.
2. `CHROME_PATH=/opt/pw-browsers/chromium node scripts/game.mjs preflight` -> PASS editor, PASS player.
3. `node scripts/game.mjs new blank game.json` -> "Wrote an empty game". One scene level-1, variable score.
4. `node scripts/game.mjs library` -> Kenney pictures + parts list (parts described in Persian only).
5. `node scripts/game.mjs picture game.json kenney:character_green|gem_blue|flag_green|flag_off|saw|block_green` -> stored, printed visuals.
6. Read catalogue.md sections: GameObject, Scene, Rule, Sequence, Tutorial, TutorialStep, Target/Ref, touch, near, land, after, variable, tutorialDone, conditions, checkpoint, respawn, moveTo, setText, feedback, floatText, effect, tutorial action, camera, patrol, rotate.
7. Wrote build.mjs (node script that writes all 5 scenes into game.json: start, level-1, level-2, win, game-over). Iteration 1.
8. `game.mjs check game.json` -> "It cannot run": 29 problems. Verbatim samples:
   - `scene "start" ("Start"): rule "start-r-play": the rule has no "condition", which it needs. Its fields: id (required), when (required), condition (required), ... Fix: add "condition"`
   - `rule "l1-r-banner", then[0]: action effect has a field "effect" that it does not have. Its fields: target (required), kind (required), seconds (required). Fix: rename or remove "effect".`
   - `rule "l1-r-banner" (when after) has an effect that takes no time. Fix: give it "seconds" above 0, e.g. 0.3.`
   Cause: AGENTS-GAMES.md describes rules as "when <trigger> [if <condition>]" (optional) but the file format requires `condition: null`; I guessed the effect field name. Fix (iteration 2): every rule gets condition:null; effect uses kind:'fadeOut', seconds:0.6.
9. check after fix -> "It runs, and the editor has no warnings." + 4 quality notes [high]: "l1-player starts and stops at full speed in one frame ... Fix: set_controller with "action"", "always jumps the same height ... Fix: Give its jumper "variable": true".
10. `game.mjs part game.json level-1 controls`, same for level-2 -> "Added "controls" ... 3 objects" (switches walker/jumper to buttons).
11. `game.mjs controller game.json level-1 l1-player action` (and l2) -> writes accel/decel/coyote/buffer/cut. check -> clean, no quality notes.
    NOTE: my first attempt to restore the file ran `new blank` again, which wiped the stored pictures; re-ran `picture` x5.
12. Iteration 3: jump-step text "Tap ↑ to jump onto the ledge" (the controls part's jump button is an up arrow, not a word "JUMP").
13. `game.mjs shots game.json --out shots` -> 10 PNGs; one page error on Win scene: "Blocked call to navigator.vibrate because user hasn't tapped on the frame..." (from feedback victory at scene start; harmless in a real game where the player has tapped). Looked at Level 1 and Level 2: callout below "Gems 0/5" fine.
14. Iteration 4: level-2 arrival step targeted the hearts text; changed to target the objective line (words read better next to the goal).
15. Wrote lab.py (JSON-lines driver) + explore.py: first lab session; learned response shapes (advance's frame is under result.frame).
16. play.py full run #1: level 1 completed; level 2 crashed my script on scene change: lab error verbatim `Nothing was observed: "l1-player" is not an object or prefab of the current scene (did you mean "l2-player"?)` (helpful). Also learned: the walk step passed invisibly if the player walks during the 3 s goal step (its condition was already true).
17. play.py run #2: `Observation budget exhausted; save the recording and close.` (128 per session; my bot observed every 10 frames).
18. Iteration 5: rolling-saw lesson split into its own action tutorial `l2-rolling`, started by `near` saw2 (520 px) instead of right after the first saw (it was pointing off screen). check clean.
19. debug run of level 2 alone (copy with startScene level-2): bot jumped too late (x 664) and hit saw1 -> lives 3->2, respawn worked. Found that patrol moves from its placed x to x+distance (not centred "around its place") and that the lab reports vx 0 for a patrolling object.
20. Iteration 6: saw2 patrol distance 220->160, speed 140->110; gem4 x 2020->2000, gem5 2220->2200 (gem was right at the saw's far end).
21. (resumed after a rate-limit pause) play.py rework: jumps scheduled by predicted frames (x speed ~340 px/s) to save observations. Run #3: WIN reached, 63 observations, but lives 3->1. dbg3.py (level-2-only copy, observe every 4 frames): the saw1 jump at x~560 clears it. Cause of the lost hearts was my bot: ArrowRight stayed held through the level change (keys persist across scenes in the lab) so Pip walked into saw1; and the saw2 jump fired with a 244 px gap (too early). Bot fix: release right after level 1; jump saw2 only when it moves left and x<=1790.
22. play.py run #4 (fresh device): start -> level-1 -> level-2 -> WIN, lives 3, 67 observations. Saved lab-play/summary.json.
23. skip.py (fresh device): Skip pressed on l1-lesson (step 1), l2-arrive (step 1), l2-saws (step 1); after each, nothing blocked, game continued. Idle 13 s with 0 gems -> l1-move-hint appeared at scene time 12.0; standing 11 s with the flag open -> l1-flag-hint at 28.23. Reached WIN but lost 2 hearts on saw2 (bot jumped at saw x 1728: too close; then respawn on the ledge checkpoint and my bot walked straight into it again). Bot fix: jump saw2 only when 1755<=x<=1800 and moving left.
    Observation: the lab reports `skippable: true` for the hint tutorials, though the docs say a hint has no Skip.
24. skip.py run #2: three Skips, both hints, WIN with 3 hearts (94 observations). play.py run #5: WIN, 3 hearts.
25. Looked at lab screenshots: objective line changes to green "Exit open! Reach the flag" at 5/5 (frame 593); jump callout sits right under the ledge with pointer (frame 336); the long floatText "All gems! Flag open!" was cut off at the left edge (player is left of centre because of camera lookAhead). Iteration 7: floatText -> "Flag open!".
26. Final: `check --restricted` -> "It runs, and the editor has no warnings." `run --seconds 6 --tap-every 0.6` -> Start -> Level 1, no errors. `shots` -> 10 PNGs, no page errors this time.
27. Final lab sessions on fresh devices: play.py -> WIN, lives 3, 66 obs; skip.py -> 3 Skips + 2 hints, WIN, lives 3, 94 obs. Summary written to verification.json.
    Lesson timing: l2-saws was asked for by `near` at ~0.8 s but waited in the queue behind l2-arrive and appeared at 3.0 s (1.05 s when arrive was skipped).
Totals: about 45 shell commands / 50 tool calls; 7 edit iterations of game.json (built by build.mjs, then node one-liners).
