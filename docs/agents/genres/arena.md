# Genre skill: top-down action and arena combat

**Loops that work.** Avoid → exploit opening → recover (dodge a telegraphed attack, punish the recovery window);
aim → commit → resolve (dash/blink through targets, as BLINKSTRIKE and Ember Blink do).
**Design opportunities.** Target priority (which enemy first), positioning against several attackers, a limited
ability (dash charges, a pulse that clears the screen) that refills by playing well, combo/multiplier that rewards
risk, an elite enemy as an optional high-value target.
**Challenge patterns.** Mix roles rather than inflate health: chaser + ranged + area attacker; packs instead of
trickles; telegraphed attacks with fixed windows; arenas that shrink or gain pillars. Waves: introduce a foe alone,
then pair it with an old one, then a boss that tests both.
**Progression.** Waves within a run (`wave` behaviour, `gameplay-sequence`), a `level-up-choice` between waves
(choices must change play, not only +10%), `boss` / `boss-intro` at the end, meta unlocks with `shop-and-saving`.
**Common failures.** Enemies trickle so the player is never pressured (BLINKSTRIKE cycle 3); damage from off-screen;
everything dies in one hit so position never matters; upgrades that are only numbers; HUD under the thumb.
**Engine features.** `top-down-player`, `enemy-crowd` (attack slots, no pile-ups, spawn away from player),
`chasing-enemy`, `maze-navigation`, `tap-to-attack`, `e-mobile-selection`, `e-swept-projectile`, `glide`/`push`
with sweep, `attackPhase` trigger with telegraph vfx (`vfx-boss-warning`), `lives-and-game-over` hurt window, D vfx
recipes for hits and deaths.
**Input and visuals.** Floating stick or tap-to-move/blink; enemies readable by silhouette and colour; warnings in
one danger colour; hit feedback on every hit (`vfx-layered-hit`).
**Functional verification.** Lab: idle dies, random taps score far less than aimed play; a telegraphed attack can be
dodged in its window; waves end (no stall at 9/10); retry resets.
**Human review.** Did fights feel fair? Did choosing targets matter? Was the late game different from the start?
