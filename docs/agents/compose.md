# Mechanic combinations (compose)

One mechanic gives one kind of moment; two that interact give decisions. Each row names pieces that already exist
(recipes and blocks): build them with `batch_edit` or the recipe's calls, then prove the interaction in the Lab.
Nothing here is a generator: change every number and picture to fit the game.

| Combination | What the player decides | Build from | Prove in the Lab |
|---|---|---|---|
| Bonus inside the danger | safe way or rich way | `risk-reward-bonus` (+ `safe-new-hazard` to teach the hazard) | rim route and bonus route end with different values |
| Scarce ability + recovery | spend now or keep one | `scarce-ability-recharge`, BLINKSTRIKE-style `glide` with sweep | spamming empties it; waiting refills it |
| Escalation by kind | adapt to each new pattern | `escalating-threat`, `gameplay-sequence`, `wave` | stage rises; late frames differ from early ones |
| Telegraphed attack + recovery window | dodge, then punish | `enemy-crowd` (attack slots, warnings), `attackPhase` trigger, `vfx-boss-warning` | the attack can be dodged in its warning; a hit in the window counts |
| Dash attack + crowd | which target, which line | `e-swept-projectile` / `glide` sweep, `tap-to-attack`, `vfx-blink-afterimage` | a line through two enemies scores two |
| Collection + capacity | bank now or carry more | values with a cap condition, `key-and-door` `give`/`take`, `objective-line` | carrying past the cap does nothing; banking resets |
| Aim + geometry + reward placement | angle and target | drag `pointer`/`swipe`, `launch`, bodies with `bounce`, `e-gesture-overlap` | different angles reach different rewards |
| Waves + upgrade choice | which upgrade for the next wave | `level-up-choice`, `shop-and-saving`, `wave` | each choice changes a behavior setting (`setBehavior`), not only a number shown |
| Platforming + moving hazards + timing | wait or go | `platform-player`, `patrol`/`route` hazards, `timer` | early and late jumps differ; a safe wait exists |
| Puzzle rule + escalating constraint | order of moves | `tiles`/`snap`/`swap`, move-count values, `lesson-per-level` | the level is solvable; the constraint changes per level |
| Limited moves + scarce lights (Firefly Post) | the route | values for uses, `every`/`after` rules, `objective-line` | the greedy route fails, a planned route wins |

Rules of thumb: combine two pieces that act on the **same** thing (the route, the timing, the resource); add one new
combination per level or stage; announce each new one (`safe-new-hazard`, `lesson-per-level`); keep one calm beat
after a hard one. Write the intended decision in the design plan (`decisions`), then check it with `design_review`.

Starting structures: `suggest_structure` (CLI `game.mjs structure --genre … --input … --objective …`) gives a
genre skill, a few recipes and combinations for a brief; it copies nothing into the game.
