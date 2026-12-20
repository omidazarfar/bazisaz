# Game design: make it worth playing

A game can pass `check_game`, win and lose in the Lab and look good, and still be boring. Petal Afterglow did exactly
that: four blossoms in fixed corners, one thorn sweeping one way, 22 s that were never short. No choice changed the
outcome and nothing changed during a run. This guide is about avoiding that. Correctness, looks, design and enjoyment
are separate: only a person playing can judge enjoyment.

## 1. Plan before building (proportionate)

Write a short plan first and store it with `design_review {plan, save:true}` (CLI: `game.mjs design game.json
--plan plan.json --save`); it lives in `meta.design` and never changes how the game runs. Required: `action`,
`objective`, `loop` (2–6 steps). Useful: `decisions` (choice + consequence), `riskReward`, `progression`,
`difficulty`, `variety`, `lose`, `onboarding`, `identity`. `genre`: arena, platformer, one-touch, puzzle, survival,
tower-defense or other. If the game is deliberately tiny, say why in `minimal`. A small arcade game needs five lines,
not a document. Each text is one line of at most 240 characters (`loop` and `decisions` at most 6 items, `variety` 8);
a longer one is refused, by `design` and by the lab, which reads the plan too.

```json
{"genre":"one-touch","action":"hold to glide the moth","objective":"bank four blossoms before dusk",
 "loop":["read the thorn","pick a route","glide","bank or push on"],
 "decisions":[{"choice":"safe rim or the thorn gap","consequence":"the gap saves 4 s, a touch costs a petal"}],
 "riskReward":"a gold bloom only inside the gap doubles the next pick","progression":"three gardens, one new thorn idea each"}
```

## 2. Core loops

A loop is what the player does again and again. Pick one and make every step visible.

| Pattern | Decisions | Challenge comes from | Feedback | Typical Bazisaz pieces | Fails when |
|---|---|---|---|---|---|
| Observe → decide → act → feedback | when and where to act | reading a pattern | `feedback`, `vfx`, floatText | patrol/route hazards, `attackPhase` telegraphs | the pattern never changes |
| Aim → commit → resolve → adapt | angle, power, target | geometry, limited shots | trail, impact vfx | drag `pointer`, `glide` with sweep, `launch` | every shot is the same shot |
| Avoid → exploit opening → recover | risk now or wait | timing windows | warning vfx, hurt window | encounter `attack` slots, telegraph | damage is unavoidable or unreadable |
| Explore → discover → collect → unlock | route order | space, keys, time | burst, door change | `key-and-door`, `collect-and-unlock` | collecting is just walking |
| Plan → execute → evaluate → improve | the whole plan | scarce moves/uses | outcome summary, best score | values, `flights`-style counters | one plan always works |
| Learn → practise → master → new challenge | how to apply the skill | new situations | lesson banners | `lesson-per-level`, `safe-new-hazard` | new levels only add numbers |

## 3. Meaningful decisions

A decision is meaningful when two options lead to different outcomes the player can see. Check each stated decision
in the Lab: play both options and compare state. Good sources: risk vs reward (a bonus inside danger), timing vs
safety (wait for the gap or squeeze through), a scarce resource (Firefly Post: 7 flights for 6 lanterns), positioning,
target priority, route choice, a limited ability with a recovery window, attack vs defence, short- vs long-term
(bank now or keep a multiplier).
Avoid: choices without consequence, the same challenge forever, difficulty that is only more health or speed,
punishment the player could not read, forced waiting, long text interrupting play, and an action refused without
saying why where the player is looking (`design_review` concern `blocked-tap-unexplained`; genre-arena § blocked
actions). Functional tests and a winning bot do not show that a person understands a refusal: check it on screen.

## 4. Progression and difficulty

One shape that often works: introduce → practise → vary → combine → master (Ludra calls it teach, test, twist).
Introduce one idea where failure is cheap; show the threat before it can hurt; give recovery after a hard moment;
put the hardest moment near the end. Ways to change the challenge without inflating numbers: a new hazard pattern,
a second hazard that combines with the first, less space, fewer uses, a moving goal, a time window. Endless and
short-session games escalate inside one run (timed `every` rules, spawner profiles, `wave`). Not every game needs
levels, upgrades, combat or collectibles; say what you left out in `minimal`.

## 5. Review, then test in the Lab

`design_review` (CLI `game.mjs design game.json`) returns **facts** read from the project (playable scenes, endings,
retry, hazards, what changes over time), your **intent**, **concerns** (questions with a confidence; `explained:true`
when your plan claims the choice), **runtime** Lab checks and **human** questions. It never scores fun and never blocks
a game. Answer each concern by changing the game or by stating the reason in the plan. Then prove the important
claims with ordinary input in the Lab: idle vs deliberate play end differently; each decision's options differ;
the late run differs from the early run; every ending is reachable and retry works.

## 6. Genre skills (load only the one you need)

`read_guide` topics: `genre-arena` (top-down action/arena combat), `genre-platformer` (precision platformer),
`genre-one-touch` (one-touch or drag arcade), `genre-puzzle` (grid/logic puzzle), `genre-survival` (survival,
collection, resources). `suggest_structure` (CLI `game.mjs structure`) maps genre/input/movement/objective to a skill,
recipes and composition recipes. Mechanic combinations: topic `compose`.
