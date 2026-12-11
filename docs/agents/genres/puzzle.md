# Genre skill: grid puzzle and logic

**Loops that work.** Plan → execute → evaluate → improve; learn a rule → apply it → meet a constraint that bends it.
**Design opportunities.** Few rules, many consequences; a limited number of moves/uses; order matters (Firefly Post:
several lanterns per flight); par/optimal solutions as optional mastery.
**Challenge patterns.** Each puzzle adds or combines one rule; constraints escalate (fewer moves, blockers, one-way
tiles); a "twist" puzzle that reuses an old rule surprisingly. Difficulty is in thinking, not dexterity.
**Progression.** A level list (`levels`, `add_part levels` level select), teaching puzzles first, then combinations.
**Common failures.** Puzzles that are solved by any order; a single board; unclear rules; failure without a way to
undo or retry quickly; timers that turn thinking into reflex without intent.
**Engine features.** `tiles`/grid placement, `snap`, `step`, `swap`, `slideAll`, `settle`, `shuffle`, lists and
values for state, `draggable` + `snap` trigger, `e-gesture-overlap`, `key-and-door`, `restartScene` as undo-by-retry.
**Input and visuals.** Clear tile states, visible goal state, a moves counter.
**Functional verification.** Lab: the intended solution wins in the stated moves; a wrong order fails or costs moves;
retry restores the board. (No general solver is provided; prove the solutions you claim.)
**Human review.** Was there an "aha"? Did later puzzles need the earlier lessons?
