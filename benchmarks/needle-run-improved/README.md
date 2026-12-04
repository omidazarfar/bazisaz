# Needle Run, improved — a comparative demonstration

**What this is:** the same brief as the original Needle Run (cross a gap, open the way, reach the flag), rebuilt on
2026-12-04 through the agent paths (library pictures, a ready-made part, authoring defaults) to show the
Good-by-default capabilities working together. It is built by `scripts/benchmarks/needle-run-improved.mjs` and
checked by `scripts/demos.smoke.mjs`.

**What this is not:** it is not the independent experiment. It was made by the agent that built the capabilities,
so it shows what is *possible*, not what an unaided agent *will* make. The real test is a separate agent making a game
from the owner's brief, and the owner playing it. The original `benchmarks/needle-run/project.json` and its 3/100
evaluation (`benchmarks/needle-run/HUMAN-EVALUATION.md`) are kept unchanged.

| | Original (3/100) | Improved demo |
|---|---|---|
| Levels | 1 | 2, each adding an idea (lever and door; key, lock, spikes, a patrolling saw) |
| Gate | a brown rectangle, opened by tapping a far "ACTIVATE" button | a Kenney door with closed/open pictures, opened by a lever beside it (E / Enter / tap, with a prompt) |
| Movement | instant start/stop, fixed jump height | "action" controller: 4 frames to full speed, air control, coyote time, short tap = short hop |
| Feedback | a few sounds | responsive profile: jump/landing/death answered; coins, lever, lock and victory use `feedback` |
| Pictures | library drawings (minimal style) | one coherent Kenney set (character with poses, door, lever, key, lock, saw, spikes, flag, coins) |
| Keyboard | arrows + space; mouse for ACTIVATE and menus | arrows + space; E/Enter to use things; Enter on title and end screens |
| Quality notes (`check_game`) | instant movement, fixed jump, door opened by a far button, door drawn as a shape, mouse-only buttons, one level | none |

Verified by `scripts/demos.smoke.mjs` (headless Chrome, playtest lab): from the title, Enter starts level 1; the
runner crosses the gap, stands by the lever (the prompt shows, `lever-prompt.png`), E opens the door (`door-open.png`,
feedback `interact` recorded), and walking through reaches the flag and level 2. Level 2 is not played through by the
test; it has been checked to run, not to be fun.
