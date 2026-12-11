# Genre skill: one-touch or drag-based arcade

**Loops that work.** Observe → decide → act: read the pattern, choose the moment or route, commit with one gesture.
Aim → commit → resolve for drag-and-release (Pulse Harbor, Firefly Post).
**Design opportunities.** One input, many situations: the same drag meets walls, moving gaps, collect chains. A
scarce resource (flights, charges, petals) turns each gesture into a decision. Optional risk: a bonus inside danger.
Mastery: multi-target routes, chains within a time window.
**Challenge patterns.** Change the situation, not the input: new hazard patterns (sweep, pulse, closing gate),
pickups that move or expire, fewer uses per goal, hazards combining. Escalate inside a run for short sessions.
**Progression.** Short stages or an endless run with timed escalation (`every` rules changing speed/patterns,
spawner profiles); a best score/time to beat.
**Common failures.** Fixed targets in fixed places with generous time (Petal Afterglow); a single hazard with one
motion; one touch ends a long run with no warning; input that does not start on the touched thing (padding/assist).
**Engine features.** `pointer` trigger (down/move/up/cancel), `followFinger`, `draggable`, `glide` with `sweep`,
touch padding and target assistance (topic `input`), `e-gesture-overlap`, `objective-line`, values for counters,
`gameplay-sequence` for hazard cycles, `vfx-dash-trail`.
**Input and visuals.** Large touch targets (≥44 CSS px with padding); show aim/strength before release; HUD out of
the thumb's way.
**Functional verification.** Lab gestures (drag/hold/release): a cancelled gesture spends nothing; each stated
decision's options give different outcomes; late run differs from early run.
**Human review.** Was every gesture a decision? Did it get more interesting, not just harder?
