# Genre skill: survival, collection and resource management

**Loops that work.** Gather → spend → survive → gather more; avoid → exploit opening → recover. Wispherd: a draining
lantern refuelled by delivering wisps.
**Design opportunities.** A draining resource creates urgency and choices (go far for more, or stay safe); limited
capacity forces trips; optional risky caches; spending choices (upgrades, repairs) with trade-offs.
**Challenge patterns.** Pressure that grows (faster drain, more or smarter threats, a new threat each night); safe
zones and recovery; chains/bonuses for efficient play.
**Progression.** Nights/days as levels or an endless run with timed escalation; `level-up-choice` between rounds;
best score saved.
**Common failures.** Resources that never run low; collecting with no risk; threats that cannot be read; a single
long level without change; upgrades that remove all pressure.
**Engine features.** `timer`, values and variables for resources, `collectible-score`, `enemy-crowd`, `chasing-enemy`,
`spawner` with constraints, `light`/darkness, `level-up-choice`, `shop-and-saving`, `objective-line`, `stuck-hint`.
**Input and visuals.** A resource meter that reads at a glance and warns before it is empty; threats in one danger
colour.
**Functional verification.** Lab: doing nothing runs out; efficient play lasts longer; each night differs as planned;
death by each cause shows its reason.
**Human review.** Did scarcity create tension? Was going for the risky cache tempting?
