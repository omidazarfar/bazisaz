# Genre skill: precision platformer

**Loops that work.** Learn → practise → master: a jump idea taught safely, tested with risk, twisted with a second
idea. Explore → collect → unlock for optional coins and secrets.
**Design opportunities.** Route choice (high risky path with coins vs low safe path), timing windows on moving
platforms, optional collectibles that demand mastery, speed vs care (a timer bonus).
**Challenge patterns.** Gaps sized to 70–85% of the measured jump; moving hazards on readable rhythms; crumbling or
moving platforms; a chaser that forces pace; one new idea per screen.
**Progression.** Several short levels (`levels`, `lesson-per-level`), each adding one idea and combining it with an
earlier one; checkpoints before hard parts (`checkpoint`/`respawn`).
**Common failures.** Blind jumps (landing off-screen); fixed jump height (`fixed-jump` quality note); stiff movement
(`instant-movement` note); gaps measured by eye instead of in the Lab; long walks with nothing to decide.
**Engine features.** `platform-player` (walker with accel, variable jumper, coyote/buffer), `set_controller`
profiles, `levels`, `make_levels`, `key-and-door`, `collectible-score`, `checkpoint`, camera `lookAhead`, level
design guide (topic `level-design`).
**Input and visuals.** On-screen buttons with `key`; the landing spot visible; hazards in one danger colour.
**Functional verification.** Lab: measure jump height/length; each critical jump succeeds across a range of start
frames (not only one); completable without dying; each mechanic tested alone.
**Human review.** Did deaths feel like the player's fault? Was each level about something new?

## A side-view game on a phone (Star Hopper, the fourth base game)

Start from `examples/base-games/star-hopper/` (read_guide `base-games`): 12 levels in 3 worlds and a boss, held
sideways, levels drawn as text maps in its builder, art from the Kenney platformer pack of the library (read_guide `art-library`).

- **Controls.** Two arrows for the left thumb, a big jump button for the right, the phone held sideways. Give the
  jumper `maxJumps` 2: phone players expect a double jump (the owner, playing Star Hopper with one jump: "it jumps only
  once, not twice like other games, and some walls are too high"). With `variable`, measure what a player who only
  taps reaches: in Star Hopper a tap rises 1.5 cells, two taps 2.9, a held jump 4, held and tapped 5.3 (`cut` 0.45;
  0.6 makes two taps reach 4). Changing `cut` or the jump after routes are proved changes every short hop: prove again.
- **Measure, then build.** Measure the full jump, a tap, a double jump and a spring in the lab first; write them at the
  top of the level file; size gaps and walls from them.
- **Tiles.** A `tiles` visual per level; its kinds and the order of the 16 autotile pictures are in the catalogue
  (TileKind). Water and lava drawn in the map go in a second map object that is not the hero's solid group.
- **Hazards keep hurting.** Use the touch of the `lives-and-game-over` recipe: phase "stay" with every 0.25 s. A plain
  touch fires only when contact starts, so after one hurt a hero could stand on spikes or inside the boss.
- **Checkpoints and the exit** catch the hero only if touched: make each an invisible zone as tall as the level, or a
  jump over the flag does not count.
- **Prove every level** with the route player (read_guide `route`): a route that wins with every star, and a careless
  player that loses. It plays a level in seconds; through lab steps it takes minutes.

