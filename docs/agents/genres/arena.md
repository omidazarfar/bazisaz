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
**Blocked actions and resource attacks (Last Lamp, M3.B-Final).** When a tap is refused, answer *at the tapped
object*: the beam's `otherwise` with `floatText` on `"first"` ("No oil!") and a pop on the meter, not text at the
hero across the screen. The owner reported taps on shades that "did nothing"; in the Lab every such tap was admitted
and refused for lack of oil, with the only answer far from the finger. Multi-hit foes say how many hits remain: an own value
(`hits: 3`) decreased by the hit rule plus a `value` trigger at 2 and 1 with `floatText` "2 more"/"1 more!" (the
`healthBar` alone is small on a phone). Show when a costly ability is ready (dim the FLARE button below its cost).
Budget pressure against supply: hit points arriving per second vs resource per second (regen + pickups); when a late
wave needs about twice the supply, most taps hit an empty meter. Introduce a new threat before saturating the screen.
A winning scripted strategy does not prove a person finds it: also run a frequent tapper, a slow/inaccurate player and
one who never uses the special ability.
**Functional verification.** Lab: idle dies, random taps score far less than aimed play; a refused tap's
screenshot shows the reason at the finger; a telegraphed attack can be dodged in its window; waves end (no stall at 9/10); retry resets.
**Human review.** Did fights feel fair? Did choosing targets matter? Was the late game different from the start?
