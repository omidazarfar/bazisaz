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
