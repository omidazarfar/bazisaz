# Independent small authoring trial — Still Line

Scope: a fresh delegated authoring context, blank project, original tiny English interaction, user-selected minimal style. This is an authoring usability observation by an AI agent, not a human rating or an independent evaluation of implementation examples. No runtime source, implementation examples, engine modifications, benchmark or Git operation was used. Only GAME JSON and trial evidence were written inside this folder.

## Design

A sentinel warns for 1.2 s, then lunges right along its locked aim. Drag or use arrow keys to dodge. Contact during its active phase increments Contacts and plays a small contact-placed slash on the player, away from the sentinel. Strikes counts active phases. R / RESET resets the trial. It intentionally has one scene and no win/loss progression; this is a focused interaction, not a full game. Data-defined timing/reach/targeting were not changed to improve VFX.

## Sources read

AGENTS.md and AGENTS-GAMES.md; docs/agents/start-here.md, vfx.md, playtest.md; catalogue sections tapObject, touch, steer, attack, attackPhase; recipes vfx-directional-slash and vfx-boss-warning. The first combined guide read was truncated; start-here and the relevant sections were subsequently read separately. No runtime source was opened.

## Exact official operations

Working directory: /workspace/work/bazisaz. File argument below is /workspace/work/d-final-author-trial/edge-study.json.

1. `node scripts/game.mjs --help`
2. `node scripts/game.mjs preflight` — PASS built editor and player; log preflight.txt. This occurred before the environment restart.
3. `node scripts/game.mjs new blank <file>` — wrote blank project.
4. `node scripts/game.mjs style <file> minimal` — wrote minimal style.
5. Wrote original GAME data using Python JSON serialization, as allowed by CLI guide. This was data only.
6. `node scripts/game.mjs check <file>` — check-1.txt: It runs/no editor warnings; quality notes one scene and no finish.
7. `node scripts/game.mjs run <file> --seconds 3` — run-idle.txt: strikes=1, hits=0. I had mistakenly used string touch refs. Catalogue requires Ref objects. Corrected only a/b refs to tag objects.
8. Initial `node scripts/game.mjs playtest <file> --out /workspace/work/d-final-author-trial/playtest` used non-TTY execution. Tool stdin was closed when trying to send close; initialization eventually returned. This abandoned process was terminated using its exact PID 2364, SIGTERM. Its snapshot predates the ref fix and is not final evidence.
9. `node scripts/game.mjs check <file>` — check-final.txt: It runs/no editor warnings; same expected quality notes.
10. `node scripts/game.mjs run <file> --seconds 3` — run-final-idle.txt: strikes=1, hits=1; contact at approximately 1.8 s.
11. `node scripts/game.mjs shots <file> --out /workspace/work/d-final-author-trial/shots --seconds 1` — both design and tall PNGs produced and visually inspected. These are scene survey stills; they did not show an active warning, so I did not treat them as timing evidence.
12. `node scripts/game.mjs playtest <file> --out /workspace/work/d-final-author-trial/playtest-final` in TTY. Sent JSON lines listed below; official project snapshot, normalized inputs, observations and PNG hashes saved in recording.json.

```json
{"operation":"observe","entityIds":["sentinel","player"]}
{"operation":"advance","frames":60}
{"operation":"observe","entityIds":["sentinel","player"]}
{"operation":"advance","frames":18,"inputs":[{"frame":60,"type":"hold","code":"ArrowUp","frames":18}]}
{"operation":"observe","entityIds":["sentinel","player"]}
{"operation":"advance","frames":42}
{"operation":"observe","entityIds":["sentinel","player"]}
{"operation":"restart"}
{"operation":"advance","frames":113}
{"operation":"observe","entityIds":["sentinel","player"]}
{"operation":"close"}
```

## Observed results

Final check and idle run passed. At persistent run 0 frame60: one visible essential warning, endpoint (332,632), progress .56944, telegraph phase. At frame78 after ArrowUp: player y=527.906 (from600), endpoint still (332,632), progress .81944. Both PNGs were inspected: the amber line remained horizontal while the player moved above it; ring advanced. At frame120: recovery, warnings active=0, hits=0, strikes=1, shortestWarning=1.208 s. This verifies a normal-input dodge in one continuous session. Final idle run separately verifies actual contact increments hits.

Scene survey design and tall PNGs were inspected: English instructions/counters/reset are legible, with no text overlap or cutoff; player/sentinel silhouettes are visible against dusk scenery. The decorative joystick is present at bottom left. The sun behind the player can compete with the indicator, but the inspected amber direction line and progress ring were discernible. This is agent visual inspection, not human legibility approval.

## Friction and limits

- My malformed string touch references passed the official checker without editor warnings yet caused no contacts in the initial run. The catalogue clearly documents Ref objects; the correction worked. This is an observed validation gap plus an authoring mistake, not a claim about all validation.
- Persistent CLI needs a live stdin/TTY in this execution tool. The CLI guide says keep stdin open but does not explain this host-specific setting.
- Persistent initialization took roughly79–82 real seconds in this session. Concurrent parent work and an environment restart were present. These are execution observations only, not performance conclusions.
- Official `--help` lists no export command. Parent said no fifth public export needed, so this trial stops at editable GAME JSON and official evidence.
- No human ratings, audio listening claim, weak-phone test, all-direction/overlapping-center contact sweep, capacity stress or full-game quality claim. Reduced motion was enabled but this is not a photosensitivity assessment.

## Final contact capture and shutdown

Persistent restart and all queued operations succeeded. Run1 frame113 (sceneTime1.883333): hits=1, strikes=1, attack active, warning count0, exactly one slash active; recent slash position(350,632), which is the player's left edge at x350/y600/size64. The saved PNG `playtest-final/run-1-frame-113-observation-4.png` was inspected: a thin bright arc is visible at the actual contact boundary at the very start of the slash, with no warning left behind. This earliest slash still does not establish the full taper/fade animation. This supports contact placement for this single rightward lunge only. It does not replace the untested all-direction/overlapping-center cases.

Official close acknowledged status=closed at run1/frame113, heldKeys=[], pendingInputs=0, errors=[]. All trial browser work is closed. Parent was notified before benchmarks.
