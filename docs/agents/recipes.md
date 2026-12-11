# Recipes: small working pieces of a Bazisaz game

Made from `docs/agents/recipes.json` by `npm run learning`; do not edit by hand. Each recipe is built with the
MCP tools on a blank game and played by `scripts/learning.smoke.mjs` (npm test), so every one works as written.
Learned from the 10 genre games and Night Survivors. `{"$picture": "knight"}` stands for the visual `use_picture` gave for that picture (`use_picture` is called first in the recipe); `{"$asset": "key"}` for its asset id (the visual's `asset`).

- [A platform player: walk, jump, on-screen buttons](#a-platform-player-walk-jump-on-screen-buttons) (`platform-player`)
- [A top-down player: walk in every direction, walls](#a-top-down-player-walk-in-every-direction-walls) (`top-down-player`)
- [Things to collect, and the score](#things-to-collect-and-the-score) (`collectible-score`)
- [Lives, getting hurt, and game over](#lives-getting-hurt-and-game-over) (`lives-and-game-over`)
- [An enemy that chases the player](#an-enemy-that-chases-the-player) (`chasing-enemy`)
- [Enemies that find their way through a maze by their own size](#enemies-that-find-their-way-through-a-maze-by-their-own-size) (`maze-navigation`)
- [Shooting: bullets, enemies that keep coming, explosions](#shooting-bullets-enemies-that-keep-coming-explosions) (`shooting`)
- [Levels: a goal that goes to the next level](#levels-a-goal-that-goes-to-the-next-level) (`levels`)
- [A start screen with a Play button](#a-start-screen-with-a-play-button) (`start-screen`)
- [A game-over screen: score, best, try again](#a-game-over-screen-score-best-try-again) (`game-over-screen`)
- [A pause menu](#a-pause-menu) (`pause-menu`)
- [A character speaks (shown only the first time)](#a-character-speaks-shown-only-the-first-time) (`dialogue`)
- [A key in the bag opens a locked door](#a-key-in-the-bag-opens-a-locked-door) (`key-and-door`)
- [A countdown timer](#a-countdown-timer) (`timer`)
- [A boss with a health bar and attack patterns](#a-boss-with-a-health-bar-and-attack-patterns) (`boss`)
- [A shop: buy upgrades with gold, kept on the phone](#a-shop-buy-upgrades-with-gold-kept-on-the-phone) (`shop-and-saving`)
- [Level up: a screen over the game to choose an upgrade](#level-up-a-screen-over-the-game-to-choose-an-upgrade) (`level-up-choice`)
- [Functions and rule groups: one place for what many rules do](#functions-and-rule-groups-one-place-for-what-many-rules-do) (`functions-and-groups`)
- [Many enemies: spacing, fair spawns, attacks in turns with a warning](#many-enemies-spacing-fair-spawns-attacks-in-turns-with-a-warning) (`enemy-crowd`)
- [First-run tutorial: teach moving, once per player](#first-run-tutorial-teach-moving-once-per-player) (`first-run-movement`)
- [Teach an attack: tap the enemy, everything else held back](#teach-an-attack-tap-the-enemy-everything-else-held-back) (`tap-to-attack`)
- [Teach collecting, then open the way (safe to skip)](#teach-collecting-then-open-the-way-safe-to-skip) (`collect-and-unlock`)
- [Teach a new ability when it is unlocked](#teach-a-new-ability-when-it-is-unlocked) (`contextual-ability`)
- [A reusable sequence: a wave in three beats](#a-reusable-sequence-a-wave-in-three-beats) (`gameplay-sequence`)
- [Boss intro: a short cut-scene, input held back, then the fight](#boss-intro-a-short-cut-scene-input-held-back-then-the-fight) (`boss-intro`)
- [Skip and replay a tutorial](#skip-and-replay-a-tutorial) (`skip-and-replay`)
- [An objective on the screen: the goal, its progress, and when it is done](#an-objective-on-the-screen-the-goal-its-progress-and-when-it-is-done) (`objective-line`)
- [A lesson for each new level and each new thing](#a-lesson-for-each-new-level-and-each-new-thing) (`lesson-per-level`)
- [A hint when the player seems stuck](#a-hint-when-the-player-seems-stuck) (`stuck-hint`)
- [Introduce a new hazard safely: explain, then let it come](#introduce-a-new-hazard-safely-explain-then-let-it-come) (`safe-new-hazard`)
- [Dash trail: a ribbon of light behind a fast move](#dash-trail-a-ribbon-of-light-behind-a-fast-move) (`vfx-dash-trail`)
- [Blink: a beam along the path and afterimages behind](#blink-a-beam-along-the-path-and-afterimages-behind) (`vfx-blink-afterimage`)
- [Directional slash: the swing faces the enemy](#directional-slash-the-swing-faces-the-enemy) (`vfx-directional-slash`)
- [Layered hit: flash, sparks, ring, shake and sound as one effect](#layered-hit-flash-sparks-ring-shake-and-sound-as-one-effect) (`vfx-layered-hit`)
- [Projectile impact on the surface it hits](#projectile-impact-on-the-surface-it-hits) (`vfx-projectile-impact`)
- [Enemy defeat: burst in its colour, then gone](#enemy-defeat-burst-in-its-colour-then-gone) (`vfx-enemy-death`)
- [Boss warning, then the slam](#boss-warning-then-the-slam) (`vfx-boss-warning`)
- [Shockwave ring from a stomp](#shockwave-ring-from-a-stomp) (`vfx-shockwave`)
- [Reusable effect profiles and a game-wide style](#reusable-effect-profiles-and-a-game-wide-style) (`vfx-reusable-profiles`)
- [Effects that stay cheap in a crowded fight](#effects-that-stay-cheap-in-a-crowded-fight) (`vfx-resource-safe`)
- [Forgiving mobile selection and tap-position movement](#forgiving-mobile-selection-and-tap-position-movement) (`e-mobile-selection`)
- [Piercing projectile with a blocking wall and explicit hit damage](#piercing-projectile-with-a-blocking-wall-and-explicit-hit-damage) (`e-swept-projectile`)
- [Drag, hold-release and periodic overlap damage](#drag-hold-release-and-periodic-overlap-damage) (`e-gesture-overlap`)
- [Original cohesive lantern art and a restrained animation](#original-cohesive-lantern-art-and-a-restrained-animation) (`m3-original-lantern`)
- [Optional risk for a reward: a bonus inside the danger](#optional-risk-for-a-reward-a-bonus-inside-the-danger) (`risk-reward-bonus`)
- [A scarce ability: a few uses that come back slowly](#a-scarce-ability-a-few-uses-that-come-back-slowly) (`scarce-ability-recharge`)
- [Escalate inside a run: a new threat idea every few seconds](#escalate-inside-a-run-a-new-threat-idea-every-few-seconds) (`escalating-threat`)

## A platform player: walk, jump, on-screen buttons

`platform-player` — Side-view games where the player runs and jumps on ground (platformers, runners, tower climbs).

*Learned from:* Sky Quest (platform genre): its player has body + walker + jumper, and the controls part gives the touch buttons.

**What the player should feel:** Running and jumping feel responsive and fair: the hero gets going quickly, stops where you meant, and a short tap gives a short hop.

**Why it works:** New walkers and jumpers get the 'action' controller values (acceleration, air control, coyote time, jump buffer, variable jump), so the player's intent is honoured even when a press is a little early or late.

- Ground is anything in the group (tag) زمین; a body with gravity stands on it.
- walker walks; jumper jumps (maxJumps 2 is a double jump). The arrow keys and Space always work on a computer.
- add_part controls adds left, right and jump buttons at the bottom and switches the player's walker and jumper to them: a phone has no keys.
- A world wider than the screen needs a camera behavior on the player (see tips).

**Make it your own:**

- set_controller with precise (tight single-screen), adventure (calm exploring), heavy (big characters) or topdown.
- Change one value with change_object: walker accel/decel/turn/air, jumper coyote/buffer/cut.
- meta.feedback (change_settings) sets how strongly jumps and landings answer: minimal … heavy.

**Common mistakes:**

- Writing walker or jumper JSON by hand in a file without the feel values: use game.mjs controller, or MCP (it fills them).
- A gap wider than the jump: measure the jump in the lab (observe y over a held jump) before building the level.
- No ground under the start position: the player falls at once.

**Playtest it:** start_playtest, hold ArrowRight for 30 frames and observe vx (it should reach full speed in about 4 frames); tap Space for 3 frames and hold it for 30 and compare the heights.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
use_picture {"picture":"knight"}
add_object {"scene":"level-1","object":{"id":"ground","name":"Ground","x":0,"y":1000,"width":720,"height":280,"visual":{"kind":"rect","color":"#6d4c41","shade":true},"tags":["زمین"]}}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":100,"y":880,"width":90,"height":100,"visual":{"$picture":"knight"},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":true,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"walker","speed":320,"control":"halves","leftTag":"","rightTag":""},{"type":"jumper","jumpSpeed":1100,"maxJumps":2,"on":"tap","buttonTag":""}]}}
add_part {"scene":"level-1","part":"controls"}
```

Tips:

- Wider world: change_scene width 3000, and give the player { "type": "camera", "lock": "free", "smooth": 0.25, "lookAhead": 140 } (Sky Quest).
- Extra moves: the behavior moves (wall jump, dash, ground pound), each with its own button tag.
- Keep the ground thick: the buttons cover the bottom ~300 px of the screen.

Tested: `run_game` for 2 s, holding ArrowRight: the player's x is more than 300.

## A top-down player: walk in every direction, walls

`top-down-player` — Games seen from above (adventures, dungeons, survivors).

*Learned from:* Dungeon Escape (adventure genre) and Night Survivors: a scene with gravity 0, walls in the group زمین, the player with body (no gravity) + steer.

- Gravity 0 for the scene, so nothing falls.
- steer moves in all four directions: on a phone with a joystick (control stick), on a computer with the arrow keys.
- body with solidTag زمین stops the player at walls.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#2b2d42"}}
add_object {"scene":"level-1","object":{"id":"wall","name":"Wall","x":560,"y":300,"width":80,"height":600,"visual":{"kind":"rect","color":"#8d99ae","shade":true},"tags":["زمین"]}}
use_picture {"picture":"knight"}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":200,"y":560,"width":90,"height":100,"visual":{"$picture":"knight"},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
```

Tips:

- A dungeon of rooms: a bigger scene, a camera with roomTag (Dungeon Escape), and a tiles visual for the walls.
- roll: true with a rollTag button gives a dodge roll (Dungeon Escape).

Tested: `run_game` for 3 s, holding ArrowRight: the player's x is more than 350; the player's x is less than 480.

## Things to collect, and the score

`collectible-score` — Coins, gems, stars: anything the player picks up for points.

*Learned from:* Every genre game: coins in the group سکه; one rule for all of them makes a burst, a +1, a sound, and adds to score; the score part shows it.

**What the player should feel:** Each pickup is a small reward: a sound, a burst, the number going up.

**Why it works:** Immediate, proportionate feedback tells the player the action counted; one feedback action keeps every pickup consistent.

- Give every coin the same group (سکه) and write ONE rule for the group: touch (player group, coin group).
- In that rule "second" is the coin that was touched: burst and floatText there, then destroy it.
- add_part score shows the score at the top of the screen; any text with {score} in it shows the value too.

**Make it your own:**

- Add { type: feedback, event: collect, target: second } to the rule instead of separate sound, burst and floatText blocks.
- Place collectibles along the path you want the player to take, a little off it to reward a detour.

**Common mistakes:**

- Collecting with no sound or effect at all (check_game names it).
- Coins nobody can reach: check jump height first.

**Playtest it:** advance until the player touches a coin, then observe the score value and feedback.recent (one 'collect' per coin).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_object {"scene":"level-1","object":{"id":"ground","name":"Ground","x":0,"y":1000,"width":720,"height":280,"visual":{"kind":"rect","color":"#6d4c41"},"tags":["زمین"]}}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":60,"y":900,"width":80,"height":100,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":true,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"walker","speed":320,"control":"halves","leftTag":"","rightTag":""}]}}
use_picture {"picture":"coin"}
add_object {"scene":"level-1","object":{"id":"coin-1","name":"Coin","x":240,"y":920,"width":60,"height":60,"visual":{"$picture":"coin"},"tags":["سکه"],"behaviors":[{"type":"pulse","amount":0.08,"seconds":1.1}]}}
add_object {"scene":"level-1","object":{"id":"coin-2","name":"Coin","x":380,"y":920,"width":60,"height":60,"visual":{"$picture":"coin"},"tags":["سکه"],"behaviors":[{"type":"pulse","amount":0.08,"seconds":1.1}]}}
add_object {"scene":"level-1","object":{"id":"coin-3","name":"Coin","x":520,"y":920,"width":60,"height":60,"visual":{"$picture":"coin"},"tags":["سکه"],"behaviors":[{"type":"pulse","amount":0.08,"seconds":1.1}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"سکه"}},"then":[{"type":"burst","target":"second","color":"#ffd23f","count":10},{"type":"floatText","target":"second","text":"+1","color":"#ffe066","size":38},{"type":"destroy","target":"second"},{"type":"setVariable","name":"score","op":"add","amount":1},{"type":"playSound","sound":"coin"}],"note":"Collect a coin"}}
add_part {"scene":"level-1","part":"score"}
```

Tips:

- A rarer prize (a gem, group الماس) gets its own rule with a bigger burst, +10 and the sound powerup.
- Never start the player on a coin: it is picked up before the player does anything.
- add_part best adds the best score, kept on the phone.

Tested: `run_game` for 3 s, holding ArrowRight: score is 3; the group سکه has 0.

## Lives, getting hurt, and game over

`lives-and-game-over` — Any game where dangers take lives and the game ends at none.

*Learned from:* The genre games' life rules (lifeRules in src/editor/games.ts): one message for every way of getting hurt, a short safe time, and a separate rule for lives <= 0.

- Every danger (group خطر) only sends the message آسیب (hurt); ONE rule receives it and takes the life.
- The value hurt is a safe time: while it is 1, more touches do nothing (else one touch takes every life).
- A separate rule: when lives <= 0, a sound, a short wait, and the game-over scene.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_value {"name":"lives","initial":3}
add_value {"name":"hurt","initial":0}
add_scene {"scene":{"id":"game-over","name":"Game over","background":"#1d1d2b"}}
add_object {"scene":"game-over","object":{"id":"over-title","name":"Title","x":360,"y":500,"width":0,"height":0,"visual":{"kind":"text","text":"GAME OVER","color":"#ffd23f","size":88,"weight":"bold","align":"center","outline":"#5a2a00"},"fixed":true}}
add_object {"scene":"level-1","object":{"id":"ground","name":"Ground","x":0,"y":1000,"width":720,"height":280,"visual":{"kind":"rect","color":"#6d4c41"},"tags":["زمین"]}}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":300,"y":900,"width":80,"height":100,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":true,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false}]}}
use_picture {"picture":"slime"}
add_object {"scene":"level-1","object":{"id":"slime","name":"Slime","x":120,"y":928,"width":100,"height":72,"visual":{"$picture":"slime"},"tags":["دشمن","خطر"],"behaviors":[{"type":"patrol","axis":"x","distance":300,"speed":160}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"خطر"}},"then":[{"type":"send","name":"آسیب"}],"group":"Lives"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"message","name":"آسیب"},"condition":{"name":"hurt","op":"==","value":0},"then":[{"type":"setVariable","name":"hurt","op":"set","amount":1},{"type":"setVariable","name":"lives","op":"subtract","amount":1},{"type":"flash","target":{"by":"tag","tag":"بازیکن"},"color":"#ff3b47","seconds":0.5},{"type":"playSound","sound":"hit"},{"type":"shake","strength":12},{"type":"wait","seconds":1.3},{"type":"setVariable","name":"hurt","op":"set","amount":0}],"group":"Lives","note":"Lose a life, then 1.3 s safe"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"start"},"then":[{"type":"setVariable","name":"hurt","op":"set","amount":0}],"group":"Lives"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"variable","name":"lives","op":"<=","value":0},"then":[{"type":"playSound","sound":"lose"},{"type":"wait","seconds":0.8},{"type":"goToScene","scene":"game-over"}],"group":"Lives"}}
```

Tips:

- add_part hearts shows the lives as hearts at the top.
- Knock-back: give the player health (such as 1000) and invincible 1.3, and add { "type": "damage", "target": "first", "amount": 0, "push": 650 } in the hurt rule (the genre games).
- The parts boss and waves send the same message آسیب: they hurt the player through this rule.

Tested: `run_game` for 9 s: the log says "lives: 3 -> 2"; it ends in "Game over".

## An enemy that chases the player

`chasing-enemy` — Enemies that come after the player (top-down games, survivors, ghosts).

*Learned from:* Dungeon Escape's skeletons and Night Survivors' bats: chase with targetTag بازیکن, body to stop at walls, health with a health bar.

- chase moves toward the nearest object of targetTag; avoidTag goes around walls; sight: true chases only what it can see.
- Give enemies health (and healthBar: true) so weapons can defeat them; the dead trigger fires when health reaches 0.
- Here an enemy that reaches the player costs a life and is gone (a kamikaze); in a full game send the message آسیب instead (lives-and-game-over).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#263238"}}
add_value {"name":"lives","initial":3}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":320,"y":900,"width":80,"height":90,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"]}}
use_picture {"picture":"ghost"}
add_object {"scene":"level-1","object":{"id":"ghost","name":"Ghost","x":320,"y":250,"width":100,"height":110,"visual":{"$picture":"ghost"},"tags":["دشمن","خطر"],"health":2,"healthBar":true,"behaviors":[{"type":"body","gravity":false,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"chase","targetTag":"بازیکن","speed":180,"avoidTag":"زمین"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"دشمن"}},"then":[{"type":"setVariable","name":"lives","op":"subtract","amount":1},{"type":"burst","target":"second","color":"#b388ff","count":20},{"type":"playSound","sound":"boom"},{"type":"shake","strength":10},{"type":"destroy","target":"second"}]}}
```

Tips:

- Calm until near: two behaviors with onlyIn by the object's value state (patrol onlyIn [0], chase onlyIn [1]), and near / near with leave: true rules that set state (Dungeon Escape).
- Many enemies: make the enemy a prefab and spawn it (shooting, Night Survivors' waves), or add_part waves.
- Big and small enemies in a maze: add fit: true to the chase so each takes only ways its own size fits through (maze-navigation).

Tested: `run_game` for 6 s: the log says "lives: 3 -> 2"; the group دشمن has 0.

## Enemies that find their way through a maze by their own size

`maze-navigation` — Top-down games with walls (dungeons, mazes, arenas with pillars, bosses in rooms): small enemies slip through narrow gaps, big ones go round by wide passages, nobody presses into a wall, and doors that open and close are followed.

*Learned from:* Dungeon Escape's skeletons, which stuck on gaps narrower than two of their own size; milestone 2, B2 (clearance-aware navigation).

- chase avoidTag names the walls' group; fit: true makes the way fit the enemy's own width and height (a 210 px boss passes a 260 px gap and is refused a 140 px one).
- Give the enemy a body whose solidTag is the same group, so walls stop it too.
- When no way fits, ifNoWay "closest" (default) waits at the reachable place nearest the target; "wait" stays put. Either way it moves on by itself when a door opens (a wall of the group hidden or shown, destroyed or spawned, moved or resized).
- The lab's entity nav says why one is not coming (too big for the way, target walled off, no room at the target); the observation's navigation says what it costs.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1c2833"}}
add_value {"name":"lives","initial":3}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":300,"y":1100,"width":80,"height":80,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"]}}
add_object {"scene":"level-1","object":{"id":"wall1","name":"Wall 1","x":0,"y":600,"width":250,"height":40,"visual":{"kind":"rect","color":"#546e7a","radius":4},"tags":["زمین"]}}
add_object {"scene":"level-1","object":{"id":"wall2","name":"Wall 2","x":330,"y":600,"width":230,"height":40,"visual":{"kind":"rect","color":"#546e7a","radius":4},"tags":["زمین"]}}
add_object {"scene":"level-1","object":{"id":"imp","name":"Imp","x":260,"y":200,"width":44,"height":44,"visual":{"kind":"rect","color":"#ef5350","radius":12},"tags":["دشمن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"chase","targetTag":"بازیکن","speed":200,"avoidTag":"زمین","fit":true}]}}
add_object {"scene":"level-1","object":{"id":"brute","name":"Brute","x":100,"y":120,"width":110,"height":110,"visual":{"kind":"rect","color":"#ab47bc","radius":12},"tags":["دشمن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"chase","targetTag":"بازیکن","speed":150,"avoidTag":"زمین","fit":true}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"دشمن"}},"then":[{"type":"setVariable","name":"lives","op":"subtract","amount":1},{"type":"burst","target":"second","color":"#ffca28","count":16},{"type":"destroy","target":"second"}]}}
```

Tips:

- Leave a gap about an enemy's width plus 30 px for it to pass; narrower gaps are for smaller enemies only, a way to give each kind its own routes.
- Old games keep the old path finding: fit is off unless set. Turn it on per enemy (set_behavior, or the editor's advanced field under the walls' group).
- A door: a wall object of the same group hidden and shown by rules; enemies re-route within a step, and wait (saying why) while every way is shut.

Tested: `run_game` for 12 s: the log says "lives: 3 -> 2"; the log says "lives: 2 -> 1"; the group دشمن has 0.

## Shooting: bullets, enemies that keep coming, explosions

`shooting` — Shooters, and any weapon that fires by itself.

*Learned from:* Star Raiders (shooter genre): the ship fires a homing bolt every 0.22 s; a spawner drops enemy prefabs; a hit damages, and dead enemies explode for points.

- Bullets and enemies that appear during play are PREFABS (add_prefab), copied by spawn and by spawner behaviors.
- eachEvery on the player fires; launch gives the bullet its speed, homing steers it, lifetime removes it.
- A hit: damage the enemy (it has health), destroy the bullet. The dead trigger: burst, points, destroy.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":"night"}}
use_picture {"picture":"space-ship"}
add_object {"scene":"level-1","object":{"id":"ship","name":"Ship","x":308,"y":940,"width":104,"height":110,"visual":{"$picture":"space-ship"},"tags":["بازیکن"],"behaviors":[{"type":"followFinger","speed":1300,"axis":"both"}]}}
add_prefab {"scene":"level-1","prefab":{"id":"bolt","name":"Bolt","x":0,"y":0,"width":14,"height":46,"visual":{"kind":"ellipse","color":"#6cf2ff","shade":true},"tags":["تیر"],"glow":"#6cf2ff","behaviors":[{"type":"launch","vx":0,"vy":-950},{"type":"homing","targetTag":"دشمن","turn":90},{"type":"lifetime","seconds":1.4}]}}
use_picture {"picture":"asteroid"}
add_prefab {"scene":"level-1","prefab":{"id":"asteroid","name":"Asteroid","x":0,"y":0,"width":84,"height":84,"visual":{"$picture":"asteroid"},"tags":["دشمن"],"health":1,"behaviors":[{"type":"mover","vx":0,"vy":260,"speedVariable":"","atEdge":"remove"},{"type":"rotate","speed":70}]}}
add_object {"scene":"level-1","object":{"id":"rocks","name":"Asteroid spawner","x":100,"y":-40,"width":40,"height":40,"visual":{"kind":"rect","color":"#000000"},"visible":false,"behaviors":[{"type":"spawner","prefabs":["asteroid"],"minInterval":0.5,"maxInterval":1,"spreadX":480,"spreadY":0}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"eachEvery","target":{"by":"tag","tag":"بازیکن"},"seconds":0.22},"then":[{"type":"spawn","prefab":"bolt","at":"first"},{"type":"playSound","sound":"laser","volume":18}],"group":"Weapons"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"تیر"},"b":{"by":"tag","tag":"دشمن"}},"then":[{"type":"damage","target":"second","amount":1},{"type":"flash","target":"second","color":"#ffffff","seconds":0.1},{"type":"destroy","target":"first"}],"group":"Weapons"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"dead","target":{"by":"tag","tag":"دشمن"}},"then":[{"type":"burst","target":"first","color":"#ff9f1c","count":26},{"type":"playSound","sound":"boom","volume":55},{"type":"floatText","target":"first","text":"+5","color":"#ffd166","size":40},{"type":"setVariable","name":"score","op":"add","amount":5},{"type":"destroy","target":"first"}],"group":"Weapons"}}
```

Tips:

- Patterns: the action shoot fires a spread, a ring or an aimed burst of a prefab (bosses; Night Survivors' Knife Ring).
- A spawner drawn as nothing: visible false. spreadX spreads where its copies appear.
- mover with atEdge remove deletes what leaves the screen; to count misses use atEdge nothing and an offscreen rule.

Tested: `run_game` for 8 s: score is at least 10.

## Levels: a goal that goes to the next level

`levels` — Games with several levels in order.

*Learned from:* Sky Quest and Tower Climb: a goal in the group پایان; touching it plays win, waits, and goes on; the level maker makes harder copies.

- Scenes are in order; nextScene goes to the one after. goToScene goes to a scene by its id.
- Wait a moment before leaving (wait 1), so the win sound and burst are seen.
- make_levels makes harder levels after a finished one (more and faster enemies, wider gaps), chained by itself.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_object {"scene":"level-1","object":{"id":"ground","name":"Ground","x":0,"y":1000,"width":720,"height":280,"visual":{"kind":"rect","color":"#6d4c41"},"tags":["زمین"]}}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":60,"y":900,"width":80,"height":100,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":true,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"walker","speed":320,"control":"halves","leftTag":"","rightTag":""}]}}
use_picture {"picture":"flag"}
add_object {"scene":"level-1","object":{"id":"goal","name":"Goal","x":560,"y":870,"width":90,"height":130,"visual":{"$picture":"flag"},"tags":["پایان"]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"پایان"}},"then":[{"type":"burst","target":"second","color":"#ffd23f","count":40},{"type":"playSound","sound":"win"},{"type":"wait","seconds":1},{"type":"nextScene"}],"note":"Reach the flag: next level"}}
add_scene {"scene":{"id":"level-2","name":"Level 2"},"copyOf":"level-1"}
change_scene {"scene":"level-2","changes":{"sky":"sunset"}}
```

Tips:

- The last level goes to a win scene instead: goToScene "win".
- A level select screen that unlocks levels as they are won: add_part levels (a value unlocked, saved).
- A level banner: a fixed text shown with effect pop at start and faded out after 2.4 s (every genre level).

Tested: `run_game` for 4 s, holding ArrowRight: the log says "goes to "Level 2"".

## A start screen with a Play button

`start-screen` — Every finished game opens on one.

*Learned from:* The genre games' Start scenes and Night Survivors' title: the game's name, a big Play button, and a tap rule that resets the values and goes to the first level.

- A scene of its own, set as the start scene (change_settings startScene).
- Buttons are objects with a tapObject rule; give the button and its word one group, so a tap on either works.
- resetVariables before playing, so a new game starts from 0.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_scene {"scene":{"id":"start","name":"Start","background":"#16213e","music":"music:happy"}}
change_settings {"startScene":"start"}
add_object {"scene":"start","object":{"id":"title","name":"Title","x":360,"y":300,"width":0,"height":0,"visual":{"kind":"text","text":"SKY CATCH","color":"#ffd23f","size":96,"weight":"bold","align":"center","outline":"#5a2a00"},"fixed":true,"enter":{"kind":"from-top"}}}
add_object {"scene":"start","object":{"id":"play","name":"Play button","x":210,"y":640,"width":300,"height":120,"visual":{"kind":"rect","color":"#43a047","radius":30,"shade":true},"tags":["btn-play"],"fixed":true,"enter":{"kind":"pop","delay":0.1}}}
add_object {"scene":"start","object":{"id":"play-word","name":"Play word","x":360,"y":670,"width":0,"height":0,"visual":{"kind":"text","text":"PLAY","color":"#ffffff","size":56,"weight":"bold","align":"center"},"tags":["btn-play"],"fixed":true,"enter":{"kind":"pop","delay":0.1}}}
add_rule {"scene":"start","rule":{"when":{"type":"tapObject","target":{"by":"tag","tag":"btn-play"}},"then":[{"type":"playSound","sound":"click"},{"type":"resetVariables"},{"type":"goToScene","scene":"level-1"}]}}
```

Tips:

- add_part startscreen makes such a scene in one call, with the game's name.
- enter (from-top, pop, fade…) makes the title and buttons arrive: a screen feels alive.
- A Shop or Levels button is another tapObject rule with goToScene (Night Survivors' title).

Tested: `run_game` for 2 s, tapping every 0.5 s at (360, 700): the log says "goes to "Level 1"".

## A game-over screen: score, best, try again

`game-over-screen` — The end of every losing run.

*Learned from:* The genre games' Game over scenes: Score {score}, Best {best} kept on the phone (setVariable max), and a Try again button that resets and goes back.

- best is a saved value: it stays on the phone. At the scene's start, best = max(best, score).
- Texts show values with {name}.
- Try again: resetVariables (saved values like best are kept), then the level.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_value {"name":"best","initial":0,"saved":true}
change_value {"name":"score","changes":{"initial":7}}
add_scene {"scene":{"id":"game-over","name":"Game over","background":"#1d1d2b"}}
add_object {"scene":"game-over","object":{"id":"over-title","name":"Title","x":360,"y":200,"width":0,"height":0,"visual":{"kind":"text","text":"GAME OVER","color":"#ffd23f","size":88,"weight":"bold","align":"center","outline":"#5a2a00"},"fixed":true}}
add_object {"scene":"game-over","object":{"id":"over-score","name":"Score","x":360,"y":420,"width":0,"height":0,"visual":{"kind":"text","text":"Score: {score}","color":"#ffffff","size":52,"weight":"bold","align":"center"},"fixed":true}}
add_object {"scene":"game-over","object":{"id":"over-best","name":"Best","x":360,"y":510,"width":0,"height":0,"visual":{"kind":"text","text":"Best: {best}","color":"#cfd8dc","size":38,"align":"center"},"fixed":true}}
add_object {"scene":"game-over","object":{"id":"retry","name":"Try again","x":210,"y":700,"width":300,"height":110,"visual":{"kind":"rect","color":"#ffb300","radius":30,"shade":true},"tags":["btn-retry"],"fixed":true}}
add_object {"scene":"game-over","object":{"id":"retry-word","name":"Try again word","x":360,"y":728,"width":0,"height":0,"visual":{"kind":"text","text":"TRY AGAIN","color":"#4a3300","size":46,"weight":"bold","align":"center"},"tags":["btn-retry"],"fixed":true}}
add_rule {"scene":"game-over","rule":{"when":{"type":"start"},"then":[{"type":"setVariable","name":"best","op":"max","amount":{"variable":"score"}}]}}
add_rule {"scene":"game-over","rule":{"when":{"type":"tapObject","target":{"by":"tag","tag":"btn-retry"}},"then":[{"type":"playSound","sound":"click"},{"type":"resetVariables"},{"type":"goToScene","scene":"level-1"}]}}
```

Tips:

- add_part gameover makes such a scene and connects the scene's losing rules to it.
- A win screen is the same with YOU WIN, the sound win and a Next or Menu button.
- recordScore adds the score to the phone's top-score list.

Tested: `run_game` for 2 s, starting in "game-over", tapping every 0.6 s at (360, 750): best is 7; the log says "goes to "Level 1"".

## A pause menu

`pause-menu` — Every game with levels or runs longer than a minute.

*Learned from:* Every genre game and Night Survivors use the part pause-menu: a pause button, a dark curtain and a menu with Resume, Restart, Sound on/off (kept on the phone) and Menu.

- add_part pause-menu adds everything: the objects (hidden, in the group منوی مکث) and their rules, in a rule group of their own.
- Its rules: tap the pause button → show the group and pause; Resume → hide and resume; Restart → resume and restartScene.
- Add it after the start scene and levels exist: its Menu button then goes to the start scene.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_part {"scene":"level-1","part":"pause-menu"}
```

Tips:

- Each level needs its own pause menu (add_part on each scene, or copy a level that has one).
- Your own menu: objects with fixed: true and visible: false in one group, rules with show/hide of the group and pause/resume.

Tested: `run_game` for 1 s: the group منوی مکث has at least 5.

## A character speaks (shown only the first time)

`dialogue` — Story, tutorials, an intro that says what to do.

*Learned from:* Dungeon Escape: after 0.8 s the knight says two lines with say (the game waits while the words are shown; a tap goes on).

- say shows one line with the speaker's name; several says in one rule are shown one after another.
- The game is paused while words are shown; the player taps to go on.
- A saved value remembers the intro was seen, so it is shown once.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_value {"name":"introSeen","initial":0,"saved":true}
add_rule {"scene":"level-1","rule":{"when":{"type":"after","seconds":0.8},"condition":{"name":"introSeen","op":"==","value":0},"then":[{"type":"say","speaker":"Knight","text":"Where am I? This dungeon is so dark...","color":"#ffd23f"},{"type":"say","speaker":"Knight","text":"I must find the golden key and open the door.","color":"#ffd23f"},{"type":"setVariable","name":"introSeen","op":"set","amount":1}],"note":"The intro, once"}}
```

Tips:

- add_part dialogue gives a dialogue box with the speaker's picture, for longer conversations.
- Keep lines short: two lines of text at most.

Tested: `run_game` for 3 s: the log says "introSeen: 0 -> 1".

## A key in the bag opens a locked door

`key-and-door` — Adventures and puzzles: find a thing, use it somewhere.

*Learned from:* Dungeon Escape: the value Key with a bag picture (item), give with from: second (the key flies into the bag), and near the door with Key >= 1: take it and open; without it the door flashes.

**What the player should feel:** The player sees the locked way, finds the key, walks back and unlocks it where it stands; the door visibly changes.

**Why it works:** A goal seen before it can be reached gives the level a purpose; using the door where it is (interactable) links cause and effect, unlike a separate button elsewhere.

- A value with item { asset } is a thing the player carries; a bag visual (fixed) shows what is carried.
- give from the touched key: it flies into the bag. take removes it.
- The door is in the group زمین so the player cannot pass until it is gone.

**Make it your own:**

- Use Kenney pictures with states: library search 'gate' or 'lock' gives kenney:lock_yellow and its key kenney:key_yellow; door_closed/door_open for doors.
- Open with the interactable behavior and an interact rule (prompt 'Unlock', E/Enter or a tap), with condition Key >= 1 and otherwise a floatText 'Need the key'.
- Answer the moment with { type: feedback, event: interact }.

**Common mistakes:**

- Opening a door by tapping a button somewhere else on the screen.
- A door drawn as a plain rectangle: players do not read it as a door.
- Swapping only the picture of a door that blocks: destroy (or move) the blocking part too.

**Playtest it:** Walk to the door without the key and press E: the 'Need the key' text shows; take the key, press E again: observe that the door object is gone and feedback.recent has 'interact'.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#2b2d42"}}
use_picture {"picture":"key"}
add_value {"name":"Key","initial":0,"item":{"asset":{"$asset":"key"}}}
add_object {"scene":"level-1","object":{"id":"bag","name":"Bag","x":260,"y":125,"width":150,"height":70,"visual":{"kind":"bag","slots":2},"fixed":true}}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":80,"y":600,"width":80,"height":90,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"key","name":"Key","x":240,"y":620,"width":100,"height":46,"visual":{"$picture":"key"},"tags":["کلید"],"glow":"#ffd23f"}}
use_picture {"picture":"door"}
add_object {"scene":"level-1","object":{"id":"door","name":"Door","x":480,"y":560,"width":80,"height":160,"visual":{"$picture":"door"},"tags":["زمین","در قفل"]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"کلید"}},"then":[{"type":"give","item":"Key","amount":1,"from":"second"},{"type":"destroy","target":"second"},{"type":"playSound","sound":"coin"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"near","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"در قفل"},"distance":130},"condition":{"name":"Key","op":">=","value":1},"then":[{"type":"take","item":"Key","amount":1},{"type":"playSound","sound":"powerup"},{"type":"burst","target":"second","color":"#ffd23f","count":24},{"type":"destroy","target":"second"}],"otherwise":[{"type":"flash","target":"second","color":"#ff3b47","seconds":0.3},{"type":"playSound","sound":"knock"}]}}
```

Tips:

- useItemOn fires when the player drags a thing from the bag onto an object (Dungeon Escape opens the door that way too).
- add_part key-door adds a key, a door and a bag in one call.

Tested: `run_game` for 4 s, holding ArrowRight: the log says "Key: 0 -> 1"; the log says "Key: 1 -> 0"; the player's x is more than 520.

## A countdown timer

`timer` — Beat the clock: a level with a time limit, a survival goal.

*Learned from:* Night Survivors' clock (every 1 s: time + 1, things happen at set times) and the timer part (30 s down, then the scene restarts).

- every 1 second: subtract 1 from time. A text with {time} shows it.
- A separate rule: when time <= 0, the end (a scene, a lost life, or a win in a survival game).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_value {"name":"time","initial":5}
add_scene {"scene":{"id":"time-up","name":"Time up","background":"#3e2723"}}
add_object {"scene":"time-up","object":{"id":"up-title","name":"Title","x":360,"y":500,"width":0,"height":0,"visual":{"kind":"text","text":"TIME UP!","color":"#ffd23f","size":88,"weight":"bold","align":"center"},"fixed":true}}
add_object {"scene":"level-1","object":{"id":"clock","name":"Clock","x":690,"y":40,"width":0,"height":0,"visual":{"kind":"text","text":"Time {time}","color":"#ffffff","size":48,"weight":"bold","align":"right","outline":"#000000"},"fixed":true,"anchor":"top-right"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":1},"condition":{"name":"time","op":">","value":0},"then":[{"type":"setVariable","name":"time","op":"subtract","amount":1}],"group":"Timer"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"variable","name":"time","op":"<=","value":0},"then":[{"type":"playSound","sound":"lose"},{"type":"goToScene","scene":"time-up"}],"group":"Timer"}}
```

Tips:

- Things at set times (a boss at 5:00): sub-rules of the every rule with conditions on time (Night Survivors).
- Minutes and seconds: put {time:time} in the text (65 seconds shows as 1:05); {time:int} shows whole seconds. add_part timer gives a framed clock.

Tested: `run_game` for 7 s: the log says "time: 5 -> 4"; it ends in "Time up".

## A boss with a health bar and attack patterns

`boss` — The end of a level or a game: one big enemy that takes many hits.

*Learned from:* Star Raiders' UFO boss: health 40 with a health bar, patrol and wave to move, eachEvery shoot ring and aimed bursts, and on dead a shockwave and the win scene. The part boss is the same.

- health and healthBar: true; it loses health from damage actions (the shooting recipe's bolts here).
- Attacks: eachEvery on the boss with shoot (pattern ring, or aimed at the player).
- dead: a big finish (shockwave, zoomPunch, shake, sound), points, then the win scene.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":"night"}}
add_scene {"scene":{"id":"win","name":"You win","background":"#1b5e20"}}
add_object {"scene":"win","object":{"id":"win-title","name":"Title","x":360,"y":500,"width":0,"height":0,"visual":{"kind":"text","text":"YOU WIN!","color":"#ffd23f","size":88,"weight":"bold","align":"center"},"fixed":true}}
add_object {"scene":"level-1","object":{"id":"ship","name":"Ship","x":310,"y":1000,"width":100,"height":100,"visual":{"kind":"rect","color":"#42a5f5","radius":20},"tags":["بازیکن"]}}
add_prefab {"scene":"level-1","prefab":{"id":"bolt","name":"Bolt","x":0,"y":0,"width":14,"height":46,"visual":{"kind":"ellipse","color":"#6cf2ff"},"tags":["تیر"],"behaviors":[{"type":"launch","vx":0,"vy":-950},{"type":"homing","targetTag":"غول","turn":120},{"type":"lifetime","seconds":1.6}]}}
add_prefab {"scene":"level-1","prefab":{"id":"orb","name":"Boss orb","x":0,"y":0,"width":26,"height":26,"visual":{"kind":"ellipse","color":"#c77dff"},"tags":["تیر دشمن"],"glow":"#c77dff","behaviors":[{"type":"lifetime","seconds":5}]}}
use_picture {"picture":"ufo"}
add_object {"scene":"level-1","object":{"id":"boss","name":"Boss","x":220,"y":200,"width":280,"height":180,"visual":{"$picture":"ufo"},"tags":["دشمن","غول"],"health":12,"healthBar":true,"glow":"#b07cff","behaviors":[{"type":"patrol","axis":"x","distance":300,"speed":170},{"type":"wave","axis":"y","distance":40,"seconds":2}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"eachEvery","target":{"by":"tag","tag":"بازیکن"},"seconds":0.3},"then":[{"type":"spawn","prefab":"bolt","at":"first"}],"group":"Player"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"تیر"},"b":{"by":"tag","tag":"غول"}},"then":[{"type":"damage","target":"second","amount":1},{"type":"flash","target":"second","color":"#ffffff","seconds":0.08},{"type":"destroy","target":"first"}],"group":"Player"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"eachEvery","target":{"by":"tag","tag":"غول"},"seconds":2.4},"then":[{"type":"shoot","from":"first","prefab":"orb","pattern":"ring","count":10,"direction":90,"spread":0,"speed":210},{"type":"playSound","sound":"laser","volume":30}],"group":"Boss"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"dead","target":{"by":"tag","tag":"غول"}},"then":[{"type":"shockwave","at":"first","size":700},{"type":"zoomPunch","amount":1.15,"seconds":0.6},{"type":"shake","strength":16},{"type":"playSound","sound":"win"},{"type":"setVariable","name":"score","op":"add","amount":100},{"type":"wait","seconds":1.4},{"type":"goToScene","scene":"win"}],"group":"Boss"}}
```

Tips:

- Phases: when its health is low (a value trigger, or a rule on score as Star Raiders does), setBehavior to make it faster or a second attack rule with onlyIn.
- Hurt the player: touch (player, group تیر دشمن) → destroy the orb and send آسیب (lives-and-game-over).
- Make it appear late: visible false at first, then show and effect grow (Star Raiders at score 150).

Tested: `run_game` for 10 s: the log says "score: 0 -> 100"; it ends in "You win".

## A shop: buy upgrades with gold, kept on the phone

`shop-and-saving` — Meta progress between runs: permanent upgrades, characters to unlock.

*Learned from:* Night Survivors' shop: gold and the upgrade levels are saved values; the price is worked out from the level; a buy rule checks gold >= price, otherwise flashes.

- Saved values (saved: true) stay on the phone between plays: gold, the upgrade's level.
- A function (a rule with when called) works out the price: call it at start and after each buy.
- The buy rule's condition is gold >= price; otherwise says no (flash red, a sound).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_value {"name":"gold","initial":100,"saved":true}
add_value {"name":"power","initial":0,"saved":true}
add_value {"name":"price","initial":0}
add_object {"scene":"level-1","object":{"id":"gold-text","name":"Gold","x":360,"y":200,"width":0,"height":0,"visual":{"kind":"text","text":"Gold {gold}","color":"#ffd54a","size":52,"weight":"bold","align":"center","outline":"#000000"},"fixed":true}}
add_object {"scene":"level-1","object":{"id":"buy","name":"Buy button","x":110,"y":500,"width":500,"height":160,"visual":{"kind":"rect","color":"#263055","radius":26,"outline":"#ffd54a"},"tags":["buy-power"],"fixed":true}}
add_object {"scene":"level-1","object":{"id":"buy-word","name":"Buy word","x":360,"y":540,"width":0,"height":0,"visual":{"kind":"text","text":"Power Lv {power} — {price} g","color":"#ffffff","size":40,"weight":"bold","align":"center"},"tags":["buy-power"],"fixed":true}}
add_rule {"scene":"level-1","rule":{"when":{"type":"called","name":"prices"},"then":[{"type":"setVariable","name":"price","op":"set","amount":{"formula":"20 + 15 * power"}}],"group":"Shop","note":"The price grows with each level"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"start"},"then":[{"type":"call","name":"prices"}],"group":"Shop"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tapObject","target":{"by":"tag","tag":"buy-power"}},"condition":{"name":"gold","op":">=","value":{"variable":"price"}},"then":[{"type":"setVariable","name":"gold","op":"subtract","amount":{"variable":"price"}},{"type":"setVariable","name":"power","op":"add","amount":1},{"type":"call","name":"prices"},{"type":"playSound","sound":"powerup"}],"otherwise":[{"type":"flash","target":{"by":"id","id":"buy"},"color":"#ff3b47","seconds":0.3},{"type":"playSound","sound":"hit"}],"group":"Shop"}}
```

Tips:

- Use the upgrade in play with a formula: damage { "formula": "10 * (1 + 0.1 * power)" } (Night Survivors' might).
- saveGame / loadGame keep which scene the player reached (a Continue button); saved values are kept without them.
- add_part shop gives a ready shop window that sells into the bag.

Tested: `run_game` for 2.2 s, tapping every 0.5 s at (360, 580): power is 2; gold is 45.

## Level up: a screen over the game to choose an upgrade

`level-up-choice` — Survivors, roguelites, any game where the player picks upgrades mid-run.

*Learned from:* Night Survivors: xp from gems, xpNeed grows by a formula, openScreen levelup (pauses the game) shows cards; a tap applies the upgrade and closeScreen goes back.

- A screen is objects with screen: "levelup" (fixed, over the game); they are hidden until openScreen.
- openScreen with pause: true stops the game while the player chooses; closeScreen resumes it.
- xpNeed = xpNeed * 1.5 + 1 makes each level take longer (a formula amount).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_value {"name":"xp","initial":0}
add_value {"name":"xpNeed","initial":3}
add_value {"name":"level","initial":1}
add_value {"name":"might","initial":0}
add_object {"scene":"level-1","object":{"id":"ground","name":"Ground","x":0,"y":1000,"width":720,"height":280,"visual":{"kind":"rect","color":"#6d4c41"},"tags":["زمین"]}}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":40,"y":900,"width":80,"height":100,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":true,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"walker","speed":320,"control":"halves","leftTag":"","rightTag":""}]}}
use_picture {"picture":"gem"}
add_object {"scene":"level-1","object":{"id":"gem-1","name":"Gem","x":180,"y":930,"width":56,"height":56,"visual":{"$picture":"gem"},"tags":["الماس"]}}
add_object {"scene":"level-1","object":{"id":"gem-2","name":"Gem","x":280,"y":930,"width":56,"height":56,"visual":{"$picture":"gem"},"tags":["الماس"]}}
add_object {"scene":"level-1","object":{"id":"gem-3","name":"Gem","x":380,"y":930,"width":56,"height":56,"visual":{"$picture":"gem"},"tags":["الماس"]}}
add_object {"scene":"level-1","object":{"id":"lv-dim","name":"Level up curtain","x":0,"y":0,"width":720,"height":1280,"visual":{"kind":"rect","color":"#05070f"},"opacity":0.78,"fixed":true,"screen":"levelup"}}
add_object {"scene":"level-1","object":{"id":"lv-title","name":"Level up title","x":360,"y":300,"width":0,"height":0,"visual":{"kind":"text","text":"LEVEL UP!","color":"#ffd54a","size":76,"weight":"bold","align":"center"},"fixed":true,"screen":"levelup"}}
add_object {"scene":"level-1","object":{"id":"card-might","name":"Card: might","x":110,"y":520,"width":500,"height":200,"visual":{"kind":"rect","color":"#263055","radius":28,"outline":"#ffd54a"},"tags":["card-might"],"fixed":true,"screen":"levelup"}}
add_object {"scene":"level-1","object":{"id":"card-might-word","name":"Card word","x":360,"y":590,"width":0,"height":0,"visual":{"kind":"text","text":"Might +1","color":"#ffffff","size":48,"weight":"bold","align":"center"},"tags":["card-might"],"fixed":true,"screen":"levelup"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"الماس"}},"then":[{"type":"setVariable","name":"xp","op":"add","amount":1},{"type":"destroy","target":"second"},{"type":"playSound","sound":"coin","volume":30}],"group":"Level up"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":0.1},"condition":{"name":"xp","op":">=","value":{"variable":"xpNeed"}},"then":[{"type":"setVariable","name":"level","op":"add","amount":1},{"type":"setVariable","name":"xp","op":"subtract","amount":{"variable":"xpNeed"}},{"type":"setVariable","name":"xpNeed","op":"set","amount":{"formula":"xpNeed * 1.5 + 1"}},{"type":"playSound","sound":"powerup"},{"type":"openScreen","screen":"levelup","pause":true}],"group":"Level up"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tapObject","target":{"by":"tag","tag":"card-might"}},"then":[{"type":"setVariable","name":"might","op":"add","amount":1},{"type":"closeScreen","screen":"levelup"}],"group":"Level up"}}
```

Tips:

- Three random cards from a list of upgrades: lists, listShuffle and listGet (Night Survivors' offer function).
- Apply an upgrade to a behavior with setBehavior (faster: steer speed = formula 250 + 35 * lvl).

Tested: `run_game` for 4 s, holding ArrowRight, tapping every 0.5 s at (360, 620): level is 2; might is at least 1; xpNeed is 5.5.

## Functions and rule groups: one place for what many rules do

`functions-and-groups` — Any game past ~15 rules: keep it readable for the owner and for you.

*Learned from:* Sky Quest's reward function (called with the points: floats +N and adds them) and Night Survivors' groups (Run, Weapons, Enemies, Level up) with a note on each rule.

- A rule with when called (name, in1) is a function: call runs it, a1 gives in1 its number.
- group puts a rule in a folder of the editor's rules list; note says what it is for.
- group_rules moves rules already made into a group.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
add_value {"name":"points","initial":0}
add_object {"scene":"level-1","object":{"id":"ground","name":"Ground","x":0,"y":1000,"width":720,"height":280,"visual":{"kind":"rect","color":"#6d4c41"},"tags":["زمین"]}}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":40,"y":900,"width":80,"height":100,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":true,"solidTag":"زمین","bounce":0,"edges":"stop","oneWay":false},{"type":"walker","speed":320,"control":"halves","leftTag":"","rightTag":""}]}}
add_object {"scene":"level-1","object":{"id":"coin","name":"Coin","x":220,"y":930,"width":56,"height":56,"visual":{"kind":"ellipse","color":"#ffd23f"},"tags":["سکه"]}}
add_object {"scene":"level-1","object":{"id":"gem","name":"Gem","x":420,"y":930,"width":56,"height":56,"visual":{"kind":"rect","color":"#7fe8ff","radius":10},"tags":["الماس"]}}
add_rule {"scene":"level-1","rule":{"id":"reward","when":{"type":"called","name":"reward","in1":"points"},"then":[{"type":"floatText","target":"second","text":"+{points}","color":"#ffe066","size":42},{"type":"setVariable","name":"score","op":"add","amount":{"variable":"points"}}],"note":"Give points: shows +N where it happened"}}
add_rule {"scene":"level-1","rule":{"id":"coin-taken","when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"سکه"}},"then":[{"type":"call","name":"reward","a1":1},{"type":"destroy","target":"second"}]}}
add_rule {"scene":"level-1","rule":{"id":"gem-taken","when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"الماس"}},"then":[{"type":"call","name":"reward","a1":10},{"type":"destroy","target":"second"}]}}
group_rules {"scene":"level-1","group":"Scoring","rules":["reward","coin-taken","gem-taken"]}
```

Tips:

- A question: a rule with when asked answers true or false; use it in a condition with check (catalogue: asked).
- Custom behaviors give many objects the same rules with their own numbers (AGENTS-GAMES.md: Custom behaviors).

Tested: `run_game` for 3 s, holding ArrowRight: score is 11.

## Many enemies: spacing, fair spawns, attacks in turns with a warning

`enemy-crowd` — Survivors, arena and brawler games: a crowd that never piles up, never appears on the player, and attacks a few at a time after a readable warning.

*Learned from:* Night Survivors' crowds of bats (they piled up and appeared at once) and BLINKSTRIKE's later waves; milestone 2, B.

- chase space keeps enemies apart edge to edge (size-aware); the old spread is centre to centre and lets big enemies overlap.
- The spawn's rules (awayFrom + minDistance, apart, maxAlive) refuse a place near the player or on another enemy; a spawn that finds none is not made, and the lab's encounter.spawns says why.
- The attack behavior waits for one of the scene's attackSlots, flashes for its telegraph, then strikes (value attacking is 1) and rests; the touch rule hurts only while attacking is 1.
- One call does the spacing and spawning part on any game: set_encounter with profile fair.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1b1b2f","attackSlots":{"melee":1}}}
add_value {"name":"lives","initial":3}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":320,"y":600,"width":80,"height":80,"visual":{"kind":"rect","color":"#42a5f5","radius":16},"tags":["بازیکن"]}}
add_prefab {"scene":"level-1","prefab":{"id":"bat","name":"Bat","x":0,"y":0,"width":70,"height":50,"visual":{"kind":"ellipse","color":"#ab47bc"},"tags":["دشمن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"chase","targetTag":"بازیکن","speed":160,"space":16},{"type":"attack","targetTag":"بازیکن","reach":20,"slot":"melee","telegraph":0.6,"active":0.3,"recover":0.4,"cooldown":1.2,"lunge":360,"waitAt":140,"warnColor":"#ff3b30"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":0.5},"then":[{"type":"spawn","prefab":"bat","at":"inView","margin":20,"awayFrom":"بازیکن","minDistance":220,"apart":16,"maxAlive":6}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"دشمن"}},"condition":{"name":"attacking","op":"==","value":1,"of":"second"},"then":[{"type":"setVariable","name":"lives","op":"subtract","amount":1},{"type":"burst","target":"second","color":"#ff3b30","count":16},{"type":"destroy","target":"second"}]}}
```

Tips:

- Read the lab's encounter after a few waves: overlapping should stay 0, mostAtOnce at most your attackSlots, shortestWarning at least your telegraph.
- Ranged enemies: chase stopAt 260 and an attack with slot ranged; make the shot with a rule on attackPhase active.
- Keep gaps in walls at least twice the biggest enemy: a crowd that cannot overlap queues at a narrow one. With walls, give the chase avoidTag and fit: true so each size takes a way it fits (maze-navigation).

Tested: `run_game` for 10 s: the group دشمن has at least 3; the log says "lives: 3 -> 2".

## First-run tutorial: teach moving, once per player

`first-run-movement` — Any game: the first time someone plays, a short tutorial shows how to move, then never again (the device remembers it). Skip is always there.

*Learned from:* BLINKSTRIKE's onboarding (the owner: "no effective tutorial, it took me a while to understand the game"); milestone 2, C.

- A tutorial is a list of steps in the scene's "tutorials" (change_scene). Each step has words, maybe a target (ringed) and a gesture hint, and what the player must do: a trigger ("when"), a condition, both, or nothing (a tap goes on).
- "start" is firstPlay by default: it starts when the scene starts, until this player finished or skipped this "version". Raise "version" after changing it.
- Reaching a place is a touch trigger (player touches the flag). The step does not go on by time: only by doing it.
- "finish" runs when it is completed AND when it is skipped: set what the game needs there (here "ready").
- Reading, then practice (C final 2): a lesson's card is read with the game standing still, with Continue and Skip in the card. Continue starts the practice (the game runs, the card stays); the step ends by doing it. Nothing can hurt the player while they read; leave "reading" out ("pause" is the default).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"ready","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"flag","name":"Flag","x":560,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#7cfc8a","radius":16},"tags":["goal"]}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"first-run","finish":[{"type":"setVariable","name":"ready","op":"set","amount":1}],"steps":[{"id":"hello","text":"Welcome! Let's learn to move."},{"id":"move","text":"Hold → (or drag) to reach the flag","target":{"by":"id","id":"flag"},"gesture":"swipeRight","when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"id","id":"flag"}}}]}]}}
```

Tips:

- Keep a step's words short (at most 160 letters; one line on a phone reads best).
- Read the lab's observation "onboarding": the step, what it waits for (input, event, condition, timer), its target (shown, offscreen, gone) and the input held back.

Tested: `run_game` for 4 s, holding ArrowRight, tapping every 0.6 s at (360, 900): ready is 1.

## Teach an attack: tap the enemy, everything else held back

`tap-to-attack` — Action games where tapping attacks: the step rings the enemy, shows a tapping finger, and holds back other taps and moving so the player cannot do the wrong thing by accident.

*Learned from:* BLINKSTRIKE's onboarding (the owner: "no effective tutorial, it took me a while to understand the game"); milestone 2, C.

- "block" on a step holds input back while it shows: kinds move, jump, tap, swipe, drag, keys, pad. A tap on the step's own target always gets through.
- The step is done by the same trigger the game uses (tapObject on the enemy), so the lesson and the game agree.
- Held input is given back on every way out (done, skipped, timed out, scene ended); a key still held then counts again, so nothing sticks.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"ready","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"enemy","name":"Enemy","x":315,"y":300,"width":90,"height":90,"visual":{"kind":"rect","color":"#ef5350","radius":16},"tags":["enemy"],"health":2}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"attack","finish":[{"type":"setVariable","name":"ready","op":"set","amount":1}],"steps":[{"id":"tap","text":"Tap the enemy to attack!","target":{"by":"id","id":"enemy"},"gesture":"tap","block":["tap","move"],"when":{"type":"tapObject","target":{"by":"id","id":"enemy"}},"done":[{"type":"floatText","text":"Nice!","target":{"by":"id","id":"enemy"},"color":"#ffd23f","size":44}]}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tapObject","target":{"by":"tag","tag":"enemy"}},"then":[{"type":"damage","target":"first","amount":1},{"type":"setVariable","name":"score","op":"add","amount":1}]}}
```

Tips:

- A step that blocks taps but waits for a screen tap can never be done: check_game refuses it and says so.
- floatText, feedback and playSound in "done" make success felt.
- Safe explanation (C final 2): the card is read with the game still; "block": ["move"] is only safe here because the enemy stands still. Never hold the player still while something chases them (the quality note dangerous-practice says so).

Tested: `run_game` for 3 s, tapping every 0.5 s at (360, 345): ready is 1; score is at least 1.

## Teach collecting, then open the way (safe to skip)

`collect-and-unlock` — Collect-to-progress games: a step waits for a condition (score reaches 3), the next step opens the door with "do" and points at it.

*Learned from:* BLINKSTRIKE's onboarding (the owner: "no effective tutorial, it took me a while to understand the game"); milestone 2, C.

- A "condition" alone is done the moment it holds (score >= 3), however the player got there.
- "do" runs when a step starts: here it shows the door.
- The same "show" is in "finish", so a player who skips still gets an open door: never leave the game unwinnable.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"ready","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_objects {"scene":"level-1","copies":{"object":{"name":"Coin","width":50,"height":50,"visual":{"kind":"ellipse","color":"#ffd54a"},"tags":["coin"]},"at":[{"x":260,"y":580},{"x":360,"y":580},{"x":460,"y":580}]}}
add_object {"scene":"level-1","object":{"id":"door","name":"Door","x":600,"y":540,"width":80,"height":130,"visual":{"kind":"rect","color":"#8d6e63","radius":16},"tags":["door"],"visible":false}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"collect","finish":[{"type":"show","target":{"by":"id","id":"door"}},{"type":"setVariable","name":"ready","op":"set","amount":1}],"steps":[{"id":"coins","text":"Collect all 3 coins","target":{"by":"tag","tag":"coin"},"gesture":"arrow","condition":{"name":"score","op":">=","value":3}},{"id":"door","text":"The door is open: go in!","do":[{"type":"show","target":{"by":"id","id":"door"}}],"target":{"by":"id","id":"door"},"gesture":"arrow","when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"id","id":"door"}}}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"tag","tag":"coin"}},"then":[{"type":"destroy","target":"second"},{"type":"setVariable","name":"score","op":"add","amount":1}]}}
```

Tips:

- A target by group rings the first one shown; when all are gone the ring goes, and the step still waits for its condition (ifGone "wait").
- Use ifGone "next" when a step is only about that object.

Tested: `run_game` for 4 s, holding ArrowRight: score is 3; ready is 1.

## Teach a new ability when it is unlocked

`contextual-ability` — Games that unlock things over time: a tutorial with start "action" waits until a rule starts it, at the moment the ability becomes available.

*Learned from:* BLINKSTRIKE's onboarding (the owner: "no effective tutorial, it took me a while to understand the game"); milestone 2, C.

- start "action": the tutorial starts only by the action {"type":"tutorial","name":…,"op":"start"}; op start does nothing if this player already saw it.
- The rule that unlocks the ability starts it (here when score reaches 2).
- The trigger tutorialDone lets the game go on after it (completed or skipped).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"power","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"dash","start":"action","steps":[{"id":"new","text":"New power! Tap the screen to dash.","gesture":"tap","when":{"type":"tap"},"done":[{"type":"feedback","event":"collect","target":{"by":"id","id":"player"}}]}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":0.5},"then":[{"type":"setVariable","name":"score","op":"add","amount":1}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"variable","name":"score","op":">=","value":2},"then":[{"type":"tutorial","name":"dash","op":"start"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tutorialDone","name":"dash","how":"any"},"then":[{"type":"setVariable","name":"power","op":"set","amount":1}]}}
```

Tips:

- Never make a tutorial start during a fight the player cannot pause: start it from a calm moment (a level start, an unlock screen). A lesson now holds the game still while it is read, but its practice runs: teach the ability before the combat that needs it, and let the enemies come in the lesson's finish (or from tutorialDone, as here), not alongside it.
- If the moment can pass while the lesson waits its turn (another lesson is showing), give the tutorial a "condition" that says it still makes sense; it is checked when its turn comes and the lesson is dropped if not.

Tested: `run_game` for 3 s, tapping every 0.4 s at (360, 900): power is 1.

## A reusable sequence: a wave in three beats

`gameplay-sequence` — Anything that happens in steps over time: waves, a trap that warns then fires, a door that opens in stages. Start it from any rule as often as needed.

*Learned from:* Night Survivors' waves and BLINKSTRIKE's wave banners, written as chains of wait actions and messages; milestone 2, C.

- A sequence is a list of steps in the scene's "sequences": {"do": [actions]}, {"wait": seconds}, {"when": trigger}, {"condition": …} or {"together": [other sequences]}.
- Waits count game time (they pause with the game) and add up exactly, whatever the frame rate.
- Started again while running: "again" says ignore (default) or restart. Everything it owns stops when the scene ends.
- Its "do" acts on the objects of the rule that started it (first, second).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"waves","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_prefab {"scene":"level-1","prefab":{"id":"bat","name":"Bat","x":0,"y":0,"width":60,"height":60,"visual":{"kind":"rect","color":"#ab47bc","radius":16},"tags":["bat"]}}
change_scene {"scene":"level-1","changes":{"sequences":[{"id":"wave","steps":[{"do":[{"type":"floatText","text":"Wave!","target":{"by":"id","id":"player"},"color":"#ffd23f","size":44}]},{"wait":0.6},{"do":[{"type":"spawn","prefab":"bat","at":"inView"}]},{"wait":0.4},{"do":[{"type":"spawn","prefab":"bat","at":"inView"}]},{"wait":0.4},{"do":[{"type":"spawn","prefab":"bat","at":"inView"},{"type":"setVariable","name":"waves","op":"add","amount":1}]}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":2},"then":[{"type":"sequence","name":"wave","op":"start"}]}}
```

Tips:

- The lab's onboarding.sequences says each run's step, what it waits for and for how long.
- "wait" is a step of its own in a sequence; the action wait inside "do" is refused.

Tested: `run_game` for 6.5 s: waves is at least 2; the group bat has at least 6.

## Boss intro: a short cut-scene, input held back, then the fight

`boss-intro` — Before a boss or a big moment: the camera shows it, the screen shakes, words appear, then the fight starts. The player cannot move or attack during it, and nothing sticks after.

*Learned from:* BLINKSTRIKE's boss wave and the boss recipe (its entrance was a chain of waits); milestone 2, C.

- "block" on a sequence holds input back while it runs and gives it back however it ends.
- "autoStart": true starts it with the scene; or start it from a rule (a trigger zone, a message).
- The trigger sequenceDone starts the fight once it finished.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"fight","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"boss","name":"Boss","x":270,"y":180,"width":180,"height":180,"visual":{"kind":"rect","color":"#d32f2f","radius":16},"tags":["boss"],"health":10}}
change_scene {"scene":"level-1","changes":{"sequences":[{"id":"boss-intro","autoStart":true,"block":["move","tap","jump"],"steps":[{"wait":0.4},{"do":[{"type":"shake","strength":14},{"type":"floatText","text":"THE WARDEN","target":{"by":"id","id":"boss"},"color":"#ff5252","size":64}]},{"wait":1.2},{"do":[{"type":"flash","target":{"by":"id","id":"boss"},"color":"#ffffff","seconds":0.3}]},{"wait":0.4}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"sequenceDone","name":"boss-intro","how":"finished"},"then":[{"type":"setVariable","name":"fight","op":"set","amount":1}]}}
```

Tips:

- Keep a cut-scene short (2–3 s) and let a tutorial's Skip or a later play shorten it: start it only on the first try with a saved value if it gets long.

Tested: `run_game` for 3 s: fight is 1.

## Skip and replay a tutorial

`skip-and-replay` — Every game with a tutorial: players can skip it (the Skip button in the lesson's card) and see it again from a menu or a help button.

*Learned from:* BLINKSTRIKE's onboarding (the owner: "no effective tutorial, it took me a while to understand the game"); milestone 2, C.

- "skip" is true by default: a Skip button shows in the lesson's card, next to Continue, while it is read and while it is practised; it ends the tutorial as skipped, runs "finish", and remembers it as seen. (With "reading": "none" it is in the top right corner, as before C final 2.)
- The action tutorial op "replay" shows it again even if seen; op "forget" makes the next play show it again; op "skip" skips it from a rule.
- tutorialDone how "skipped" or "completed" tells them apart.
- To press Skip in a test, tap the middle of the readout's skipButton; run_game's log says where it is (here 258, 251 on its 360x640 screen).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"skipped","initial":0}
add_value {"name":"replays","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"help","name":"Help","x":600,"y":1120,"width":90,"height":90,"visual":{"kind":"rect","color":"#ffd23f","radius":16},"tags":["help"],"fixed":true}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"basics","steps":[{"id":"move","text":"Drag anywhere to move","gesture":"drag","when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"id","id":"help"}}}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tapObject","target":{"by":"id","id":"help"}},"then":[{"type":"tutorial","name":"basics","op":"replay"},{"type":"setVariable","name":"replays","op":"add","amount":1}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tutorialDone","name":"basics","how":"skipped"},"then":[{"type":"setVariable","name":"skipped","op":"add","amount":1}]}}
```

Tips:

- Put the replay button where the tutorial's Skip button (top right) and panel are not.
- Skip is a button at the top right of the screen, so test it with the lab: observe onboarding.tutorial.skipButton, tap its middle.

Tested: `run_game` for 3 s, tapping every 1 s at (258, 251): skipped is at least 1.

## An objective on the screen: the goal, its progress, and when it is done

`objective-line` — Any game with a goal (collect, defeat, reach): a line fixed to the screen says the goal and counts it (Sparks 1/3); a tutorial step points at it once and says why; when it is done the line changes and the game cheers.

*Learned from:* The owner's Spark Courier B feedback ("the text must come near the pointing area… it was just the guide for level 1, I didn't know what to do in the next level"); milestone 2, C final.

- The goal is a text object fixed to the screen (fixed: true) whose words show a value: "Sparks {sparks}/3". It updates by itself as rules change the value.
- The tutorial step separates three things: the goal (the line), the action ("text": what to do now) and the reason ("why"). Its target is the line itself, so the words appear next to it.
- A variable rule notices the goal reached: it changes the line (setText) and gives feedback (floatText, feedback). That is completion, distinct from a new instruction.
- No new engine field: an objective is a HUD line plus rules. Many goals in a row: change the line's words with setText at each stage.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"sparks","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"spark1","name":"Spark 1","x":260,"y":580,"width":50,"height":50,"visual":{"kind":"ellipse","color":"#ffd23f"},"tags":["spark"]}}
add_object {"scene":"level-1","object":{"id":"spark2","name":"Spark 2","x":380,"y":580,"width":50,"height":50,"visual":{"kind":"ellipse","color":"#ffd23f"},"tags":["spark"]}}
add_object {"scene":"level-1","object":{"id":"spark3","name":"Spark 3","x":500,"y":580,"width":50,"height":50,"visual":{"kind":"ellipse","color":"#ffd23f"},"tags":["spark"]}}
add_object {"scene":"level-1","object":{"id":"goal","name":"Goal","x":360,"y":90,"width":0,"height":0,"fixed":true,"visual":{"kind":"text","text":"Goal: Sparks {sparks  }/3","color":"#ffffff","size":40,"align":"center","outline":"#000000"}}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"spark"}},"then":[{"type":"setVariable","name":"sparks","op":"add","amount":1},{"type":"destroy","target":"second"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"variable","name":"sparks","op":">=","value":3},"then":[{"type":"setText","target":{"by":"id","id":"goal"},"text":"Goal complete!"},{"type":"floatText","target":{"by":"id","id":"player"},"text":"All sparks!","color":"#7cfc8a","size":44}]}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"goal","steps":[{"id":"goal","text":"Your goal: collect 3 sparks","why":"Sparks power the door","target":{"by":"id","id":"goal"},"wait":2}]}]}}
```

Tips:

- Keep the goal line short and near the top; the tutorial's words go next to it and keep clear of it afterwards (it is HUD).
- Show progress as numbers (1/3) or a bar; update it from the same rule that counts.

Tested: `run_game` for 4 s, holding ArrowRight: sparks is 3.

## A lesson for each new level and each new thing

`lesson-per-level` — Games with several levels or mechanics introduced over time: each level has its own short lesson when the player arrives, and each new thing (an enemy, a hazard, an ability) is explained the first time it appears, in context, once.

*Learned from:* The owner's Spark Courier B feedback ("the text must come near the pointing area… it was just the guide for level 1, I didn't know what to do in the next level"); milestone 2, C final.

- Put a tutorial in each scene: start "firstPlay" shows it when the player first arrives there (stage-entry guidance). Every tutorial id is remembered on its own.
- For a thing that appears later, a tutorial with start "action" and a rule that starts it the moment it appears (spawn, a value reached, a door opened). It shows once per player.
- Several lessons eligible at once show one at a time, first asked first (the lab's tutorialQueue). Keep each to one or two steps.
- Do not hold movement back for a whole level: block only what the step teaches, for that step.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"learned","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"nest","name":"Nest","x":520,"y":300,"width":70,"height":70,"visual":{"kind":"rect","color":"#3a3f6b","radius":12},"tags":["nest"]}}
add_prefab {"scene":"level-1","prefab":{"id":"drone","name":"Drone","x":0,"y":0,"width":70,"height":70,"visual":{"kind":"ellipse","color":"#ef5350"},"tags":["drone"]}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"arrive-1","steps":[{"id":"here","text":"Level 1: find the exit","why":"Each level has a new danger","wait":1}]},{"id":"drones","start":"action","steps":[{"id":"zap","text":"New: drones! Tap one to zap it","why":"They steal your sparks","target":{"by":"tag","tag":"drone"},"gesture":"tap","when":{"type":"tapObject","target":{"by":"tag","tag":"drone"}},"ifGone":"next"}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"after","seconds":1.5},"then":[{"type":"spawn","prefab":"drone","at":{"by":"id","id":"nest"}},{"type":"tutorial","name":"drones","op":"start"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tapObject","target":{"by":"tag","tag":"drone"}},"then":[{"type":"destroy","target":"first"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tutorialDone","name":"drones","how":"any"},"then":[{"type":"setVariable","name":"learned","op":"set","amount":1}]}}
```

Tips:

- Name the new thing in the words ("New: drones!") so the player knows it is new.
- A level's lesson belongs in that level's scene, not all in level 1.

Tested: `run_game` for 4 s, tapping every 0.3 s at (555, 335): learned is 1.

## A hint when the player seems stuck

`stuck-hint` — Any game: if the player has not done the obvious thing after a while, a small hint appears next to what to do. It holds nothing back, has no Skip, and goes away when they do it.

*Learned from:* The owner's Spark Courier B feedback ("the text must come near the pointing area… it was just the guide for level 1, I didn't know what to do in the next level"); milestone 2, C final.

- A tutorial with "style": "hint" and start "action": small words, no Skip, never takes a tap, may not block input. Its step ends by its trigger, condition or wait.
- An ordinary rule decides when: "after" some seconds with a condition saying the player has not done it yet (here moved is still 0).
- Mandatory instructions are lessons; hints are optional nudges. Do not use hints to teach something the game needs.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"moved","initial":0}
add_value {"name":"hinted","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":120,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"flag","name":"Flag","x":560,"y":560,"width":90,"height":90,"visual":{"kind":"rect","color":"#7cfc8a","radius":16},"tags":["goal"]}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"nudge","start":"action","style":"hint","steps":[{"id":"go","text":"Drag toward the flag","target":{"by":"id","id":"flag"},"gesture":"drag","when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"id","id":"flag"}},"timeout":8}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"id","id":"flag"}},"then":[{"type":"setVariable","name":"moved","op":"set","amount":1}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"after","seconds":1},"condition":{"name":"moved","op":"==","value":0},"then":[{"type":"tutorial","name":"nudge","op":"start"},{"type":"setVariable","name":"hinted","op":"set","amount":1}]}}
```

Tips:

- Pick the idle time from play: long enough that a player who knows never sees it.
- A hint is remembered like a lesson (once per player); use op replay to show it again.

Tested: `run_game` for 3 s: hinted is 1; moved is 0.

## Introduce a new hazard safely: explain, then let it come

`safe-new-hazard` — Any game with enemies or traps: a new danger is explained while the game stands still, and it starts only after the player has read about it (and, if it must be practised, the first touch costs nothing).

*Learned from:* The owner's Spark Courier C feedback ("the game does not stop during the tutorial … I lost during the tutorial because I was reading the text"); milestone 2, C final 2.

- The lesson is read with the game standing still (the default for a lesson): Continue goes on, Skip is in the card.
- The danger waits for a variable (here "danger"); the lesson's "finish" sets it, so it comes after the player read about it, also when they skip.
- To practise against it safely, let a rule with a condition on a "taught" variable make the first touches harmless; never make the player invulnerable for the whole game.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1d2340"}}
add_value {"name":"danger","initial":0}
add_value {"name":"lives","initial":3}
add_value {"name":"spawned","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":315,"y":1000,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"portal","name":"Portal","x":315,"y":80,"width":90,"height":90,"visual":{"kind":"ellipse","color":"#7e57c2"},"tags":["portal"]}}
add_prefab {"scene":"level-1","prefab":{"id":"rock","name":"Rock","x":0,"y":0,"width":60,"height":60,"visual":{"kind":"rect","color":"#ef5350","radius":12},"tags":["دشمن"],"behaviors":[{"type":"mover","vx":0,"vy":120,"speedVariable":"","atEdge":"remove"}]}}
change_scene {"scene":"level-1","changes":{"tutorials":[{"id":"rocks","finish":[{"type":"setVariable","name":"danger","op":"set","amount":1}],"steps":[{"id":"warn","text":"Rocks fall from the portal. Move aside!","why":"A rock takes a life","target":{"by":"id","id":"portal"}}]}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":0.8},"condition":{"name":"danger","op":"==","value":1},"then":[{"type":"spawn","prefab":"rock","at":{"by":"id","id":"portal"}},{"type":"setVariable","name":"spawned","op":"add","amount":1}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"tag","tag":"دشمن"}},"then":[{"type":"destroy","target":"second"},{"type":"setVariable","name":"lives","op":"add","amount":-1}]}}
```

Tips:

- Check with a slow reader: wait on the card for many seconds; game time and lives must not change (the lab's onboarding.frozen says the world is stopped).
- If the hazard is started by a rule rather than a lesson's finish, start the lesson from the same rule and let the hazard wait for tutorialDone.

Tested: `run_game` for 4 s, tapping every 0.7 s at (100, 700): danger is 1; spawned is at least 1; lives is 3.

## Dash trail: a ribbon of light behind a fast move

`vfx-dash-trail` — A hero that dashes, a thrown blade, a comet: a continuous ribbon that narrows and fades behind it, only while it moves.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

**What the player should feel:** Speed you can see: the path of the move hangs in the air for a moment, so a dash reads as fast even in a still frame.

- The `streak` behavior on the moving object: colour, endColor (its tail), width at the object, seconds (its length in time), when "moving" (or "dashing" for a dash behavior, "fast" above a speed).
- A `vfx` "dash" at the start of the move adds a puff behind it.
- The ribbon is the same at any frame rate and never draws a line across the screen after a teleport.

**Make it your own:**

- A shorter `seconds` (0.12) for a snappy flick, longer (0.4) for a heavy sweep.
- blend "normal" on a light background (glowing "add" fades out on white).

**Common mistakes:**

- A streak with when "always" on every spawned enemy: ribbons everywhere hide the play (and past 24 the newest are not drawn).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
add_value {"name":"dashes","initial":0}
add_object {"scene":"level-1","object":{"id":"hero","name":"Hero","x":100,"y":600,"width":80,"height":80,"visual":{"kind":"rect","color":"#4fc3f7","radius":14},"tags":["بازیکن"],"behaviors":[{"type":"mover","vx":420,"vy":0,"speedVariable":"","atEdge":"wrap"},{"type":"streak","color":"#7fe7ff","endColor":"#2a6cff","width":22,"seconds":0.25,"when":"moving","blend":"add"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":1},"then":[{"type":"vfx","effect":"dash","at":{"by":"id","id":"hero"},"angle":180},{"type":"setVariable","name":"dashes","op":"add","amount":1}]}}
```

Tips:

- observe_playtest "vfx.trailList" shows the ribbon: samples kept, pieces drawn, the longest piece.

Tested: `run_game` for 2.5 s: dashes is at least 2.

## Blink: a beam along the path and afterimages behind

`vfx-blink-afterimage` — A teleport or blink: a narrowing beam from where it was to where it lands, and fading copies of the hero along fast moves.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

**What the player should feel:** The blink reads as one sharp stroke of light from A to B instead of a jump cut.

- Play `vfx` "blink" with `at` the hero and `toward` the landing point BEFORE moving it: the beam runs from where it is to where it goes.
- Then move it (moveTo, glide).
- The `afterimage` behavior leaves copies of the hero while it moves fast (when "fast", speed 900), each fading in `fade` seconds; a picture's copies show its animation frame.

**Make it your own:**

- color "" keeps the hero's own colours in its afterimages; a tint (cyan) reads as energy.

**Common mistakes:**

- Playing the beam after the move: it then starts at the landing point and has nowhere to go.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
add_value {"name":"blinks","initial":0}
add_object {"scene":"level-1","object":{"id":"hero","name":"Hero","x":100,"y":600,"width":80,"height":80,"visual":{"kind":"rect","color":"#4fc3f7","radius":14},"tags":["بازیکن"],"behaviors":[{"type":"afterimage","every":0.03,"fade":0.25,"count":6,"color":"#7fe7ff","alpha":0.5,"when":"fast","speed":900}]}}
add_object {"scene":"level-1","object":{"id":"spot","name":"Spot","x":500,"y":600,"width":40,"height":40,"visual":{"kind":"rect","color":"#2a3350","radius":14},"tags":[],"behaviors":[]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":1},"then":[{"type":"vfx","effect":"blink","at":{"by":"id","id":"hero"},"toward":{"by":"id","id":"spot"}},{"type":"glide","target":{"by":"id","id":"hero"},"x":480,"y":580,"seconds":0.12,"ease":"smooth"},{"type":"setVariable","name":"blinks","op":"add","amount":1}]}}
```

Tested: `run_game` for 2.5 s: blinks is at least 2.

## Directional slash: the swing faces the enemy

`vfx-directional-slash` — A melee attack: a swept arc of light from the attacker toward its target, matching the direction of the hit.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

**What the player should feel:** The player sees which way the blow went; the arc and the hit agree.

- `vfx` "slash" with `at` the attacker and `toward` the target: the arc is centred on the line from one to the other.
- Keep its radius near the attack's real reach (`scale`): it is only a picture, never the hit area; a bigger arc promises hits that do not land.
- With no `toward`, it faces the way the attacker moves, else the way it faces.
- For a contact strike on the victim, use at:"second", from:"first", place:"contact". For a weapon swing, anchor on the attacker and aim toward the target. Check overlapping centres and every attack direction.
- The curated presets use taper and sweepSeconds for a pointed leading edge and a short sweep. Custom parts without those fields retain the original profile.

**Make it your own:**

- "slashHeavy" for a finisher (wider, a second arc, a light shake).
- style "pixel" or "retro" for a hard-edged arc.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
add_value {"name":"swings","initial":0}
add_object {"scene":"level-1","object":{"id":"hero","name":"Hero","x":300,"y":700,"width":80,"height":80,"visual":{"kind":"rect","color":"#4fc3f7","radius":14},"tags":["بازیکن"],"behaviors":[]}}
add_object {"scene":"level-1","object":{"id":"enemy","name":"Enemy","x":420,"y":560,"width":80,"height":80,"visual":{"kind":"rect","color":"#ef5350","radius":14},"tags":["enemy"],"behaviors":[]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":0.8},"then":[{"type":"vfx","effect":"slash","at":{"by":"id","id":"hero"},"toward":{"by":"id","id":"enemy"},"scale":1.3},{"type":"setVariable","name":"swings","op":"add","amount":1}]}}
```

Tested: `run_game` for 2.5 s: swings is at least 3.

## Layered hit: flash, sparks, ring, shake and sound as one effect

`vfx-layered-hit` — Every hit on an enemy: one named effect of the game that composes the library's heavy hit with the game's own sound.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

**What the player should feel:** Each hit lands: a white pop, sparks away from the attacker, a ring, a tiny freeze and a sound, together and in proportion.

- set_effect makes a named effect: `preset` "hitHeavy" (flash, sparks, ring, 0.06 s hit-stop, shake), `color` the enemy's, and `parts` adding a sound.
- The rule plays it by id with `from` the attacker, so the sparks fly away from the blow.
- Under reduced motion its shake and hit-stop are left out by themselves.

**Make it your own:**

- "hit" for ordinary hits and "hitCritical" for rare ones: heavy feedback on every hit gets tiring.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
set_effect {"effect":{"id":"enemyHit","preset":"hitHeavy","color":"#ff5a5f","parts":[{"kind":"sound","sound":"hit"}],"about":"Every hit on an enemy."}}
add_object {"scene":"level-1","object":{"id":"hero","name":"Hero","x":315,"y":900,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":14},"tags":["بازیکن"],"behaviors":[]}}
add_object {"scene":"level-1","object":{"id":"enemy","name":"Enemy","x":315,"y":300,"width":90,"height":90,"visual":{"kind":"rect","color":"#ef5350","radius":14},"tags":["enemy"],"behaviors":[],"health":50}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tapObject","target":{"by":"tag","tag":"enemy"}},"then":[{"type":"damage","target":"first","amount":1},{"type":"vfx","effect":"enemyHit","at":"first","from":{"by":"id","id":"hero"}},{"type":"setVariable","name":"score","op":"add","amount":1}]}}
```

Tested: `run_game` for 3 s, tapping every 0.5 s at (360, 345): score is at least 2.

## Projectile impact on the surface it hits

`vfx-projectile-impact` — Shots hitting walls or enemies: a small splash on the hit surface, sparks flying back along the shot.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

- On the touch of a shot and a wall: `vfx` "impact" with `at` the wall, `from` the shot and `place` "contact": it sits on the wall's edge where the shot met it and its sparks fly back.
- Destroy the shot after the effect (the effect plays where it was).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
add_value {"name":"impacts","initial":0}
add_object {"scene":"level-1","object":{"id":"hero","name":"Hero","x":315,"y":1000,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":14},"tags":["بازیکن"],"behaviors":[]}}
add_object {"scene":"level-1","object":{"id":"wall","name":"Wall","x":160,"y":200,"width":400,"height":60,"visual":{"kind":"rect","color":"#5c6bc0","radius":14},"tags":["wall"],"behaviors":[]}}
add_prefab {"scene":"level-1","prefab":{"id":"shot","name":"Shot","x":0,"y":0,"width":20,"height":40,"visual":{"kind":"rect","color":"#ffe27a","radius":14},"tags":["shot"],"behaviors":[{"type":"mover","vx":0,"vy":-900,"speedVariable":"","atEdge":"remove"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":0.4},"then":[{"type":"spawn","prefab":"shot","at":{"by":"id","id":"hero"}}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"shot"},"b":{"by":"tag","tag":"wall"}},"then":[{"type":"vfx","effect":"impact","at":"second","from":"first","place":"contact"},{"type":"destroy","target":"first"},{"type":"setVariable","name":"impacts","op":"add","amount":1}]}}
```

Tested: `run_game` for 3 s: impacts is at least 3.

## Enemy defeat: burst in its colour, then gone

`vfx-enemy-death` — An enemy destroyed: a glow, pieces of its colour thrown out and falling, a ring, soft smoke.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

- Play `vfx` "defeat" with `color` the enemy's colour BEFORE destroying it (or at its place): the effect needs its position.
- Its pieces fall with gravity and are gone within 0.8 s; nothing they do touches the game.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
add_object {"scene":"level-1","object":{"id":"hero","name":"Hero","x":315,"y":1000,"width":90,"height":90,"visual":{"kind":"rect","color":"#4fc3f7","radius":14},"tags":["بازیکن"],"behaviors":[]}}
add_object {"scene":"level-1","object":{"id":"enemy","name":"Enemy","x":315,"y":300,"width":90,"height":90,"visual":{"kind":"rect","color":"#ef5350","radius":14},"tags":["enemy"],"behaviors":[]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tapObject","target":{"by":"tag","tag":"enemy"}},"then":[{"type":"vfx","effect":"defeat","at":"first","color":"#ef5350"},{"type":"destroy","target":"first"}]}}
```

Tested: `run_game` for 2 s, tapping every 0.5 s at (360, 345): the group enemy has 0.

## Boss warning, then the slam

`vfx-boss-warning` — A known area attack with a warning that lasts until the slam. Essential geometry has 32 reserved slots and reports exhaustion.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

**What the player should feel:** The player sees the danger before it lands and has time to move.

- Define warning:true parts with the actual danger radius and exact preparation duration. The example uses a 100 px ring for 0.6 s.
- A sequence plays the owned warning, waits 0.6 s, then commits the impact. Its final bigImpact uses outlive:true so the feedback finishes after the sequence completes.
- For an attack behavior, indicator:"direction" follows the actual locked aim and telegraph lifetime. A source outline communicates the attacker when an area has not been authored.
- Stop or restart the owning sequence when the threat is cancelled. Warning capacity and presentation priority are independent.

**Common mistakes:**

- A strong screen tint while warnings show: it can hide them (check_game notes it).

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
add_value {"name":"slams","initial":0}
add_object {"scene":"level-1","object":{"id":"boss","name":"Boss","x":260,"y":300,"width":200,"height":200,"visual":{"kind":"rect","color":"#8e24aa","radius":14},"tags":["boss"],"behaviors":[]}}
set_effect {"effect":{"id":"slamWarning","warning":true,"color":"#ff3b30","parts":[{"kind":"ring","seconds":0.6,"radius":100,"width":{"from":3,"to":6},"color":"main","alpha":1}]}}
change_scene {"scene":"level-1","changes":{"sequences":[{"id":"slam","autoStart":true,"steps":[{"do":[{"type":"vfx","effect":"slamWarning","at":{"by":"id","id":"boss"}}]},{"wait":0.6},{"do":[{"type":"vfx","effect":"bigImpact","at":{"by":"id","id":"boss"},"outlive":true},{"type":"setVariable","name":"slams","op":"add","amount":1}]}]}]}}
```

Tested: `run_game` for 2 s: slams is 1.

## Shockwave ring from a stomp

`vfx-shockwave` — A ground pound, a stomp, an explosion's edge: a wide ring going out, with dust.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

- `vfx` "shockwave" (two thin rings growing wide) and "dust" together, at the bottom of the stomper (`place` "bottom").
- Unlike the `shockwave` action it does not bend the picture, so it also shows on a slow phone.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
add_value {"name":"stomps","initial":0}
add_object {"scene":"level-1","object":{"id":"stomper","name":"Stomper","x":300,"y":700,"width":120,"height":120,"visual":{"kind":"rect","color":"#ffb347","radius":14},"tags":[],"behaviors":[]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":1},"then":[{"type":"vfx","effect":"shockwave","at":{"by":"id","id":"stomper"},"place":"bottom"},{"type":"vfx","effect":"dust","at":{"by":"id","id":"stomper"},"place":"bottom","angle":-90},{"type":"setVariable","name":"stomps","op":"add","amount":1}]}}
```

Tested: `run_game` for 2.5 s: stomps is at least 2.

## Reusable effect profiles and a game-wide style

`vfx-reusable-profiles` — One place for a game's effects: named effects used by every rule, and one style (neon, retro, minimal, fantasy, pixel) for the whole game.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

- set_effect for each moment the game repeats ("pickup", "playerHurt"): a preset, a colour, extra parts.
- change_settings meta "vfx": a style. Every `vfx` action without its own `style` uses it, and the engine's moments (hit, damage, defeat, dash, collect, attack, land, victory) also play the library's effect in it.
- Change the look of the whole game later by changing the style or a profile, not every rule.
- Within one synchronous action execution, an admitted explicit VFX of the same preset kind and target replaces deferred automatic VFX before immediate or delayed parts execute. Separate executions at the same timestamp are independent. Different kinds and targets layer.
- Plan an action game by listing anticipation, strike, movement, contact, defeat, damage, ability and major moments. Check actual event coverage first. Use small feedback for repeated moments and reserve heavier composition for milestones. Add explicit recipes for custom movement or combat that the engine cannot infer.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
change_settings {"meta":{"vfx":"neon"}}
set_effect {"effect":{"id":"pickup","preset":"reward","color":"#ffd54a","parts":[{"kind":"sound","sound":"coin"}]}}
add_object {"scene":"level-1","object":{"id":"hero","name":"Hero","x":60,"y":600,"width":80,"height":80,"visual":{"kind":"rect","color":"#4fc3f7","radius":14},"tags":["بازیکن"],"behaviors":[{"type":"mover","vx":300,"vy":0,"speedVariable":"","atEdge":"wrap"}]}}
add_prefab {"scene":"level-1","prefab":{"id":"coin","name":"Coin","x":0,"y":0,"width":40,"height":40,"visual":{"kind":"rect","color":"#ffd54a","radius":14},"tags":["coin"],"behaviors":[]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"start"},"then":[{"type":"spawn","prefab":"coin","at":"inView","count":6}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"بازیکن"},"b":{"by":"tag","tag":"coin"}},"then":[{"type":"vfx","effect":"pickup","at":"second"},{"type":"destroy","target":"second"},{"type":"setVariable","name":"score","op":"add","amount":1}]}}
```

Tested: `run_game` for 4 s: score is at least 0.

## Effects that stay cheap in a crowded fight

`vfx-resource-safe` — A swarm game: effects on every kill without filling the budget or the screen.

*Learned from:* The BLINKSTRIKE engine evaluation (blinkstrike/docs/08-ENGINE-EVALUATION.md: "no line/segment visual or afterimage effect", "a streak or afterimage along the blink"); milestone 2, D.

- Ribbons and afterimages only on the hero (and with when "moving"), never "always" on every spawned enemy.
- Frequent moments get cheap cosmetic presets ("spark", "reward", "hit"); heavy ones ("hitCritical", "bigImpact") are rare.
- Finite budgets (480 particles, 48 shapes, 64 afterimages, 24 ribbons) drop cosmetic effects first; critical presentation has bounded overflow, while essential warnings have a separate 32-slot reserve with explicit exhaustion. observe_playtest "vfx.dropped" shows what was dropped.
- Effects started by a sequence go with it; outlive only when asked.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#141826"}}
add_value {"name":"kills","initial":0}
add_object {"scene":"level-1","object":{"id":"hero","name":"Hero","x":315,"y":1000,"width":80,"height":80,"visual":{"kind":"rect","color":"#4fc3f7","radius":14},"tags":["بازیکن"],"behaviors":[{"type":"streak","color":"#7fe7ff","width":14,"seconds":0.2,"when":"moving"}]}}
add_prefab {"scene":"level-1","prefab":{"id":"bat","name":"Bat","x":0,"y":0,"width":50,"height":50,"visual":{"kind":"rect","color":"#ef5350","radius":14},"tags":["enemy"],"behaviors":[{"type":"lifetime","seconds":0.6}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":0.1},"then":[{"type":"spawn","prefab":"bat","at":"inView"}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":0.1},"then":[{"type":"vfx","effect":"spark","at":{"by":"tag","tag":"enemy"}},{"type":"setVariable","name":"kills","op":"add","amount":1}]}}
```

Tested: `run_game` for 3 s: kills is at least 20.

## Forgiving mobile selection and tap-position movement

`e-mobile-selection` — Small enemies, nearby interactions and tap-to-blink games.

*Learned from:* Ember Blink tap-position workaround and the BLINKSTRIKE independent evaluation; E.

- F: related declarations use one ordered atomic batch; edit the readable operations independently, use dryRun, and repair the named operation on failure. Gameplay semantics are unchanged.
- touch enlarges CSS-pixel interaction only, never collision or art. Exact overlapping taps keep their existing visual order.
- assist is an opt-in bounded miss radius in CSS pixels. Priority then nearest edge distance then stable visual order chooses among misses; HUD controls consume world assistance.
- Use pointer amounts for tap world coordinates. glide destinations are top-left; subtract half the moving object dimensions for centered movement. No arbitrary JavaScript.

**Playtest it:** Advance24 frames, tap near the enemy edge, observe selected with mode:state. Compare opt-out/opt-in padding. Tap empty space and inspect player x/y.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
batch_edit {"operations":[{"op":"updateScene","scene":"level-1","changes":{"gravity":0,"sky":null}}]}
add_value {"name":"selected","initial":0}
batch_edit {"operations":[{"op":"addObject","scene":"level-1","value":{"id":"enemy","name":"enemy","x":300,"y":300,"width":20,"height":20,"visual":{"kind":"rect","color":"#70d6ff"},"tags":["enemy"],"touch":{"padding":8,"minSize":44}}},{"op":"addObject","scene":"level-1","value":{"id":"player","name":"player","x":100,"y":700,"width":40,"height":40,"visual":{"kind":"rect","color":"#70d6ff"},"tags":["player"]}},{"op":"addRule","scene":"level-1","value":{"id":"e-mobile-selection-rule-4","when":{"type":"tapObject","target":{"by":"tag","tag":"enemy"},"assist":28},"then":[{"type":"setVariable","name":"selected","op":"add","amount":1}]}},{"op":"addRule","scene":"level-1","value":{"id":"e-mobile-selection-rule-5","when":{"type":"tap"},"then":[{"type":"glide","target":{"by":"id","id":"player"},"x":{"formula":"tap.x-20"},"y":{"formula":"tap.y-20"},"seconds":0.12}]}}]}
```

Tips:

- For diagnosis start one official Lab session, observe mode state with selected health/values and diagnostics input/collision/rules; add profile/resources only when investigating cost. Close the session.

Tested: `run_game` for 1 s, tapping every 0.5 s at (310, 310): selected is at least 1.

## Piercing projectile with a blocking wall and explicit hit damage

`e-swept-projectile` — Fast projectiles, dash hit regions and wall-blocked lunges.

*Learned from:* BLINKSTRIKE spatial-query findings, reproduced by E thin-wall and piercing acceptance fixtures.

- F: related declarations use one ordered atomic batch; edit the readable operations independently, use dryRun, and repair the named operation on failure. Gameplay semantics are unchanged.
- mover.sweep reports enemies crossed by an AABB, once per target per projectile, even at high velocity.
- The called hit rule damages second explicitly. A wall always stops movement and excludes targets behind it.
- Use the same sweep on glide for a dash, attack for a lunge; independent attack turns reset hit-once ownership. cast queries a sword/beam path without moving. See collision guide for shape/moving-target limits.
- This autonomous collision fixture disables automatic feedback so it can run before any user activation; a player-driven game can keep its normal feedback profile. Hit damage and the wall stop remain explicit.

**Playtest it:** Use state fields health/x and collision diagnostics after12 frames; projectile stops before wall and enemy loses exactly1 health. Do not equate VFX with damage.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_settings {"meta":{"feedback":null}}
batch_edit {"operations":[{"op":"updateScene","scene":"level-1","changes":{"gravity":0,"sky":null}}]}
add_value {"name":"hits","initial":0}
batch_edit {"operations":[{"op":"addObject","scene":"level-1","value":{"id":"projectile","name":"projectile","x":20,"y":500,"width":12,"height":12,"visual":{"kind":"rect","color":"#70d6ff"},"behaviors":[{"type":"mover","vx":2000,"vy":0,"speedVariable":"","atEdge":"nothing","sweep":{"blockTag":"wall","hitTag":"enemy","pierce":true,"onHit":"strike"}}]}},{"op":"addObject","scene":"level-1","value":{"id":"enemy","name":"enemy","x":100,"y":495,"width":20,"height":30,"visual":{"kind":"rect","color":"#70d6ff"},"tags":["enemy"],"health":3}},{"op":"addObject","scene":"level-1","value":{"id":"wall","name":"wall","x":200,"y":450,"width":20,"height":120,"visual":{"kind":"rect","color":"#70d6ff"},"tags":["wall"]}},{"op":"addRule","scene":"level-1","value":{"id":"e-swept-projectile-rule-6","when":{"type":"called","name":"strike"},"then":[{"type":"setVariable","name":"hits","op":"add","amount":1},{"type":"damage","target":"second","amount":1}]}}]}
```

Tips:

- For diagnosis start one official Lab session, observe mode state with selected health/values and diagnostics input/collision/rules; add profile/resources only when investigating cost. Close the session.

Tested: `run_game` for 1 s: hits is 1.

## Drag, hold-release and periodic overlap damage

`e-gesture-overlap` — Drag-and-drop puzzles and charge abilities with testable pointer lifecycles.

*Learned from:* BLINKSTRIKE gesture-testing limitations and Ember Blink overlap-authoring workaround; E.

- A draggable uses the normal pointer lifecycle; pointer up can target the captured charge control after moving outside.
- touch phase stay/every implements periodic overlap; phase exit identifies removed participants numerically. Existing touch keeps enter behavior.
- The playtest guide gives concurrent pointer holds, swipe attacks and data-only scripts. State-only observations inspect object values without creating PNGs.

**Playtest it:** At frame24 drag piece from130,430 to330,430 over12 frames; ticks stops growing. Hold charge x530,y930 for18 frames and release outside. Inspect releases/values through state mode. Use two IDs to hold while dragging.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null}}
add_value {"name":"releases","initial":0}
add_value {"name":"ticks","initial":0}
add_object {"scene":"level-1","object":{"id":"piece","name":"piece","x":100,"y":400,"width":60,"height":60,"visual":{"kind":"rect","color":"#70d6ff"},"behaviors":[{"type":"draggable"}],"tags":["piece"]}}
add_object {"scene":"level-1","object":{"id":"zone","name":"zone","x":80,"y":380,"width":100,"height":100,"visual":{"kind":"rect","color":"#70d6ff"},"tags":["zone"]}}
add_object {"scene":"level-1","object":{"id":"charge","name":"charge","x":500,"y":900,"width":60,"height":60,"visual":{"kind":"rect","color":"#70d6ff"},"touch":{}}}
add_rule {"scene":"level-1","rule":{"when":{"type":"pointer","phase":"up","target":{"by":"id","id":"charge"}},"then":[{"type":"setVariable","name":"releases","op":"add","amount":1}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"tag","tag":"piece"},"b":{"by":"tag","tag":"zone"},"phase":"stay","every":0.25},"then":[{"type":"setVariable","name":"ticks","op":"add","amount":1}]}}
```

Tested: `run_game` for 1 s: ticks is at least 3.

## Original cohesive lantern art and a restrained animation

`m3-original-lantern` — Distinctive small player, collectible or UI icon with approved original vector art and editable same-size frames.

*Learned from:* Pulse Harbor M3.A: preserve gameplay and pull cues while replacing flat stock shapes with original chart/lantern art through official tools.

- Choose a compact identity/palette before creating art; primitives are rasterized offline, no scripts/SVG.
- Create two same-sized variants atomically, inspect metadata/provenance, then compose one editable object with a batch.
- Use existing image frames/fps; natural art size does not change object collision or touch bounds.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
author_art_pack {"direction":{"identity":"Tidal lanterns","palette":["#102b3b","#68e5ed","#ffd978"],"animation":"Restrained two-frame pulse"},"assets":[{"id":"lantern-cyan","art":{"width":48,"height":48,"shapes":[{"kind":"ellipse","x":2,"y":2,"width":44,"height":44,"fill":"#102b3b","stroke":"#68e5ed","lineWidth":2},{"kind":"polygon","points":[24,8,39,24,24,40,9,24],"fill":"#68e5ed"},{"kind":"ellipse","x":19,"y":18,"width":10,"height":10,"fill":"#ffffff"}]},"author":"Project author","license":"LicenseRef-Project-Owner"},{"id":"lantern-gold","art":{"width":48,"height":48,"shapes":[{"kind":"ellipse","x":2,"y":2,"width":44,"height":44,"fill":"#102b3b","stroke":"#ffd978","lineWidth":2},{"kind":"polygon","points":[24,8,39,24,24,40,9,24],"fill":"#ffd978"},{"kind":"ellipse","x":19,"y":18,"width":10,"height":10,"fill":"#ffffff"}]},"author":"Project author","license":"LicenseRef-Project-Owner"}]}
inspect_assets {"ids":["lantern-cyan","lantern-gold"],"fields":["metadata","provenance"]}
batch_edit {"operations":[{"op":"addObject","scene":"level-1","value":{"id":"lantern","name":"Lantern","x":312,"y":520,"width":96,"height":96,"visual":{"kind":"image","asset":"lantern-cyan","frames":["lantern-gold"],"fps":2},"tags":["lantern"],"behaviors":[],"visible":true}}]}
```

Tips:

- Replace geometry/colors to create a different identity; do not copy copyrighted characters.
- Use metadata for size/rights, representative Lab screenshots for appearance and selected state for behavior.
- Unknown imported rights remain unknown; original-art consistency is not legal ownership proof.

Tested: `run_game` for 1 s: the group lantern has 1.

## Optional risk for a reward: a bonus inside the danger

`risk-reward-bonus` — Any game where the player moves to collect: give a choice between a safe way and a faster or richer way past a readable hazard.

*Learned from:* Petal Afterglow (M3.A; the owner: "too simple and boring": four fixed blossoms, one thorn, no choice changed the outcome) and Firefly Post (enjoyed: scarce flights forced a route plan). Composition, M3.B.

**What the player should feel:** The player sees a gold bonus sitting where the thorn sweeps. Going for it doubles the next pick but risks a petal; the rim is safe and slower. Two players finish the same level differently.

**Why it works:** A decision is meaningful when both options have a visible consequence. Putting the reward inside the danger turns reading the hazard into a choice instead of a chore.

- A value mult (1) multiplies the next pick; the gold bonus sets it to 2 and is gone.
- Flowers add {variable: mult} to score, then set mult back to 1.
- The thorn patrols across the bonus: touching it costs a life (not the run) with feedback.

**Make it your own:**

- The reward can be time (a shortcut), a multiplier, a key or extra uses; the risk a life, time or a lost multiplier.
- Make the hazard readable first (safe-new-hazard); a bonus behind an unreadable danger is a trap, not a choice.
- Several bonuses in different places make route order a decision too.

**Common mistakes:**

- A bonus so small nobody takes the risk, or so large the safe way is pointless.
- The safe way passing through the same danger (no real alternative).
- Losing the whole run on the first touch while learning the pattern.

**Playtest it:** Run twice in the Lab: once along the rim (score 1 per flower, lives unchanged), once through the bonus (log "mult: 1 -> 2", score 2 for the flower). The two end states must differ.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1b2238"}}
add_value {"name":"mult","initial":1}
add_value {"name":"lives","initial":3}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":80,"y":600,"width":80,"height":80,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"thorn","name":"Thorn","x":290,"y":380,"width":60,"height":60,"visual":{"kind":"rect","color":"#e5484d","radius":10},"tags":["hazard"],"behaviors":[{"type":"patrol","axis":"y","distance":520,"speed":170}]}}
add_object {"scene":"level-1","object":{"id":"gold","name":"Gold bloom","x":330,"y":610,"width":56,"height":56,"visual":{"kind":"ellipse","color":"#ffd23f"},"tags":["bonus"]}}
add_object {"scene":"level-1","object":{"id":"flower","name":"Flower","x":560,"y":610,"width":56,"height":56,"visual":{"kind":"ellipse","color":"#ff8fab"},"tags":["flower"]}}
add_object {"scene":"level-1","object":{"id":"rim-flower","name":"Rim flower","x":80,"y":1100,"width":56,"height":56,"visual":{"kind":"ellipse","color":"#ff8fab"},"tags":["flower"]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"tag","tag":"bonus"}},"then":[{"type":"setVariable","name":"mult","op":"set","amount":2},{"type":"floatText","target":"second","text":"x2","color":"#ffd23f","size":44},{"type":"destroy","target":"second"}],"group":"Risk and reward"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"tag","tag":"flower"}},"then":[{"type":"setVariable","name":"score","op":"add","amount":{"variable":"mult"}},{"type":"setVariable","name":"mult","op":"set","amount":1},{"type":"feedback","event":"collect","target":"second"},{"type":"destroy","target":"second"}],"group":"Risk and reward"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"touch","a":{"by":"id","id":"player"},"b":{"by":"tag","tag":"hazard"}},"then":[{"type":"setVariable","name":"lives","op":"subtract","amount":1},{"type":"feedback","event":"damage","target":"first"}],"group":"Risk and reward"}}
```

Tips:

- Say the choice in the design plan (decisions: choice + consequence) so design_review can check it is built.
- With several levels, move the bonus: the same risk in a new place is a new decision.

Tested: `run_game` for 3 s, holding ArrowRight: the log says "mult: 1 -> 2"; score is 2.

## A scarce ability: a few uses that come back slowly

`scarce-ability-recharge` — Dashes, blinks, flights, bombs: an ability strong enough to matter, limited so that when to use it is a decision.

*Learned from:* Firefly Post (the owner enjoyed it: 7 flights for 6 lanterns made every flight a plan) and BLINKSTRIKE's blink with its recovery window. Composition, M3.B.

**What the player should feel:** The player sees "Dash 2/3", spends dashes to escape or reach something, and runs out if careless; they come back one at a time, so the player learns to keep one.

**Why it works:** An unlimited ability is pressed whenever possible and stops being a choice; a limited one with visible recovery creates a short-term vs long-term decision.

- A value charges (2) of at most 3; a text shows "Dash {charges}/3".
- tap, if charges > 0: the dash (moveBy + feedback dash), subtract 1; otherwise a floatText "Recharging".
- every 2.5 s, if charges < 3: add 1.

**Make it your own:**

- No recharge at all (Firefly Post) makes a puzzle; fast recharge makes an action game.
- Recharge on an event (collecting, a kill) instead of time to tie it to the loop.
- Show the count where the player looks (a bar or icons near the hero).

**Common mistakes:**

- A hidden count: the player cannot plan what they cannot see.
- No answer when it is empty: say "Recharging" instead of doing nothing.
- Recharging so fast it is never scarce.

**Playtest it:** Tap faster than it recharges: charges reach 0, the next tap says "Recharging", and a later tap works again after the log shows "charges: 0 -> 1".

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#14213d"}}
add_value {"name":"charges","initial":2}
add_value {"name":"dashes","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":320,"y":1000,"width":80,"height":80,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"charges-text","name":"Charges","x":40,"y":40,"width":0,"height":0,"visual":{"kind":"text","text":"Dash {charges}/3","color":"#ffffff","size":44,"weight":"bold","align":"left","outline":"#000000"},"fixed":true,"anchor":"top-left"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"tap"},"condition":{"name":"charges","op":">","value":0},"then":[{"type":"moveBy","target":{"by":"id","id":"player"},"dx":0,"dy":-120},{"type":"setVariable","name":"charges","op":"subtract","amount":1},{"type":"setVariable","name":"dashes","op":"add","amount":1},{"type":"feedback","event":"dash","target":{"by":"id","id":"player"}}],"otherwise":[{"type":"floatText","target":{"by":"id","id":"player"},"text":"Recharging","color":"#90caf9","size":32}],"group":"Ability"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":2.5},"condition":{"name":"charges","op":"<","value":3},"then":[{"type":"setVariable","name":"charges","op":"add","amount":1}],"group":"Ability"}}
```

Tips:

- Pair with risk-reward-bonus: a dash through the danger is the risky way.
- Firefly Post style (no recharge): drop the every rule and give a refill as a reward.

Tested: `run_game` for 3 s, tapping every 0.4 s at (360, 640): the log says "charges: 1 -> 0"; the log says "charges: 0 -> 1"; dashes is at least 3.

## Escalate inside a run: a new threat idea every few seconds

`escalating-threat` — Short-session, endless and single-scene games: the late run must differ from the first second without only adding speed.

*Learned from:* Petal Afterglow (M3.A: one thorn sweeping the same way for the whole run, judged boring) and Night Survivors' timed events. Composition, M3.B.

**What the player should feel:** Every few seconds something new happens and is announced: a chaser joins the sweeping thorn, then the sweep quickens, then a second chaser. The player adapts instead of repeating.

**Why it works:** Variety in kind (a second pattern combining with the first) keeps reading the game interesting; only numbers rising is felt as the same thing, harder.

- A value stage rises by 1 every 3 s, up to 3.
- A variable rule per stage changes the situation: stage 1 spawns a chaser, stage 2 speeds the thorn's patrol (setBehavior), stage 3 spawns another chaser.
- Each step says what changed.

**Make it your own:**

- Change the steps: a gap closes, a safe spot moves, a bonus appears, fewer resources.
- Announce each step (floatText, a banner, a warning vfx) before it can hurt.
- Give a calmer beat after a hard one (recovery).

**Common mistakes:**

- Steps that are only speed or health increases.
- A step that hurts at once, with no warning.
- Escalating forever with no end: give the run a goal or a peak.

**Playtest it:** Run idle for 10 s in the Lab and observe: stage reaches 3, hazards go from 1 to 3, and the floatText banners appear in the log order.

With the tools, on a blank game (`create_game` from "blank"), in this order:

```
change_scene {"scene":"level-1","changes":{"gravity":0,"sky":null,"background":"#1c1b2e"}}
add_value {"name":"stage","initial":0}
add_object {"scene":"level-1","object":{"id":"player","name":"Player","x":320,"y":1050,"width":80,"height":80,"visual":{"kind":"rect","color":"#4fc3f7","radius":16},"tags":["بازیکن"],"behaviors":[{"type":"body","gravity":false,"solidTag":"","bounce":0,"edges":"stop","oneWay":false},{"type":"steer","speed":330,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":false}]}}
add_object {"scene":"level-1","object":{"id":"thorn","name":"Thorn","x":60,"y":600,"width":60,"height":60,"visual":{"kind":"rect","color":"#e5484d","radius":10},"tags":["hazard"],"behaviors":[{"type":"patrol","axis":"x","distance":540,"speed":150}]}}
add_object {"scene":"level-1","object":{"id":"gate","name":"Gate","x":330,"y":80,"width":60,"height":60,"visual":{"kind":"ellipse","color":"#7e57c2"},"tags":["gate"]}}
add_prefab {"scene":"level-1","prefab":{"id":"chaser","name":"Chaser","x":0,"y":0,"width":50,"height":50,"visual":{"kind":"ellipse","color":"#ff7043"},"tags":["hazard"],"behaviors":[{"type":"chase","targetTag":"بازیکن","speed":60,"spread":60}]}}
add_rule {"scene":"level-1","rule":{"when":{"type":"every","seconds":3},"condition":{"name":"stage","op":"<","value":3},"then":[{"type":"setVariable","name":"stage","op":"add","amount":1}],"group":"Escalation"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"variable","name":"stage","op":"==","value":1},"then":[{"type":"floatText","target":{"by":"id","id":"gate"},"text":"A chaser!","color":"#ff7043","size":40},{"type":"spawn","prefab":"chaser","at":{"by":"id","id":"gate"}}],"group":"Escalation"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"variable","name":"stage","op":"==","value":2},"then":[{"type":"floatText","target":{"by":"id","id":"thorn"},"text":"Faster!","color":"#e5484d","size":40},{"type":"setBehavior","target":{"by":"id","id":"thorn"},"behavior":"patrol","setting":"speed","op":"multiply","amount":1.6}],"group":"Escalation"}}
add_rule {"scene":"level-1","rule":{"when":{"type":"variable","name":"stage","op":"==","value":3},"then":[{"type":"floatText","target":{"by":"id","id":"gate"},"text":"Two now!","color":"#ff7043","size":40},{"type":"spawn","prefab":"chaser","at":{"by":"id","id":"gate"}}],"group":"Escalation"}}
```

Tips:

- For levels instead of one run, the same idea is lesson-per-level + safe-new-hazard: one new thing per level.
- design_review counts timed changes and spawners as "the situation changes"; prove it in the Lab by comparing early and late frames.

Tested: `run_game` for 10 s: the log says "stage: 2 -> 3"; stage is 3; the group hazard has 3.
