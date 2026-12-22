# The Bazisaz block catalogue

_Made from the engine code by `npm run catalogue` (scripts/catalogue.mjs); do not edit by hand. The same, for tools: `catalogue.json` next to this file._

A Bazisaz game is one JSON file (a **project**): scenes; in each scene, objects with **behaviors** and a **visual**, prefabs (templates copied during play), and **rules**. A rule is "when <trigger> [if <condition>] then <actions> [otherwise <actions>] [sub-rules]". Numbers and texts the game keeps are **values** (project variables, text variables, lists). Objects belong to **groups** (their `tags`), which rules and behaviors name. A **screen** over the game is the set of objects with the same `screen`, shown by the action openScreen. Rules can be put in **rule groups** (`group`, a folder in the editor) with a `note`.

Format version 3: 36 triggers, 91 actions, 38 behaviors, 9 visuals, 9 kinds of amount.

## Contents

- [The project](#the-project) · [References: who and where](#references-who-and-where)
- [Triggers](#triggers): [tap](#trigger-tap) · [tapObject](#trigger-tapobject) · [pointer](#trigger-pointer) · [swipe](#trigger-swipe) · [holding](#trigger-holding) · [padButton](#trigger-padbutton) · [inputDone](#trigger-inputdone) · [touch](#trigger-touch) · [near](#trigger-near) · [interact](#trigger-interact) · [land](#trigger-land) · [offscreen](#trigger-offscreen) · [noneLeft](#trigger-noneleft) · [dead](#trigger-dead) · [hit](#trigger-hit) · [thrown](#trigger-thrown) · [rest](#trigger-rest) · [snap](#trigger-snap) · [start](#trigger-start) · [every](#trigger-every) · [eachEvery](#trigger-eachevery) · [after](#trigger-after) · [message](#trigger-message) · [value](#trigger-value) · [line](#trigger-line) · [sequenceDone](#trigger-sequencedone) · [tutorialDone](#trigger-tutorialdone) · [variable](#trigger-variable) · [textEquals](#trigger-textequals) · [reward](#trigger-reward) · [useItem](#trigger-useitem) · [useItemOn](#trigger-useitemon) · [called](#trigger-called) · [asked](#trigger-asked) · [tweenDone](#trigger-tweendone) · [attackPhase](#trigger-attackphase)
- [Conditions](#conditions)
- [Actions](#actions): [playSound](#action-playsound) · [playMusic](#action-playmusic) · [musicIntensity](#action-musicintensity) · [effect](#action-effect) · [burst](#action-burst) · [floatText](#action-floattext) · [shake](#action-shake) · [focus](#action-focus) · [zoomPunch](#action-zoompunch) · [shockwave](#action-shockwave) · [vfx](#action-vfx) · [slowMotion](#action-slowmotion) · [gameSpeed](#action-gamespeed) · [vibrate](#action-vibrate) · [feedback](#action-feedback) · [setSound](#action-setsound) · [setColor](#action-setcolor) · [setImage](#action-setimage) · [setText](#action-settext) · [resize](#action-resize) · [setOpacity](#action-setopacity) · [flash](#action-flash) · [layer](#action-layer) · [setLook](#action-setlook) · [setDarkness](#action-setdarkness) · [showAd](#action-showad) · [showRewardedAd](#action-showrewardedad) · [setValue](#action-setvalue) · [shuffle](#action-shuffle) · [swap](#action-swap) · [settle](#action-settle) · [slideAll](#action-slideall) · [step](#action-step) · [checkpoint](#action-checkpoint) · [respawn](#action-respawn) · [moveTo](#action-moveto) · [cast](#action-cast) · [glide](#action-glide) · [moveBy](#action-moveby) · [moveRandom](#action-moverandom) · [push](#action-push) · [jump](#action-jump) · [turn](#action-turn) · [tween](#action-tween) · [setEffect](#action-seteffect) · [setBehavior](#action-setbehavior) · [remember](#action-remember) · [undo](#action-undo) · [openScreen](#action-openscreen) · [closeScreen](#action-closescreen) · [kick](#action-kick) · [spin](#action-spin) · [cut](#action-cut) · [setPhysics](#action-setphysics) · [resetVariables](#action-resetvariables) · [recordScore](#action-recordscore) · [achieve](#action-achieve) · [destroy](#action-destroy) · [show](#action-show) · [hide](#action-hide) · [damage](#action-damage) · [shoot](#action-shoot) · [nextScene](#action-nextscene) · [restartScene](#action-restartscene) · [saveGame](#action-savegame) · [send](#action-send) · [pause](#action-pause) · [resume](#action-resume) · [setGravity](#action-setgravity) · [zoom](#action-zoom) · [setVariable](#action-setvariable) · [setTextVariable](#action-settextvariable) · [spawn](#action-spawn) · [goToScene](#action-gotoscene) · [loadGame](#action-loadgame) · [blast](#action-blast) · [give](#action-give) · [take](#action-take) · [say](#action-say) · [wait](#action-wait) · [call](#action-call) · [listAdd](#action-listadd) · [listRemove](#action-listremove) · [listGet](#action-listget) · [listCount](#action-listcount) · [forEach](#action-foreach) · [listSet](#action-listset) · [listShuffle](#action-listshuffle) · [repeat](#action-repeat) · [sequence](#action-sequence) · [tutorial](#action-tutorial)
- [Behaviors](#behaviors): [jumper](#behavior-jumper) · [walker](#behavior-walker) · [moves](#behavior-moves) · [steer](#behavior-steer) · [followFinger](#behavior-followfinger) · [draggable](#behavior-draggable) · [interactable](#behavior-interactable) · [mover](#behavior-mover) · [homing](#behavior-homing) · [patrol](#behavior-patrol) · [route](#behavior-route) · [chase](#behavior-chase) · [attack](#behavior-attack) · [guard](#behavior-guard) · [launch](#behavior-launch) · [wave](#behavior-wave) · [attach](#behavior-attach) · [signpost](#behavior-signpost) · [body](#behavior-body) · [physics](#behavior-physics) · [joint](#behavior-joint) · [field](#behavior-field) · [camera](#behavior-camera) · [spawner](#behavior-spawner) · [lifetime](#behavior-lifetime) · [animate](#behavior-animate) · [particles](#behavior-particles) · [light](#behavior-light) · [rotate](#behavior-rotate) · [pulse](#behavior-pulse) · [blink](#behavior-blink) · [trail](#behavior-trail) · [streak](#behavior-streak) · [afterimage](#behavior-afterimage) · [scrollImage](#behavior-scrollimage) · [slider](#behavior-slider) · [layout](#behavior-layout) · [custom](#behavior-custom)
- [Visuals](#visuals): [terrain](#visual-terrain) · [rect](#visual-rect) · [ellipse](#visual-ellipse) · [image](#visual-image) · [text](#visual-text) · [bar](#visual-bar) · [tiles](#visual-tiles) · [bag](#visual-bag) · [input](#visual-input)
- [Amounts and formulas](#amounts-and-formulas) · [Names the engine knows](#names-the-engine-knows)

## The project

### GameProject

A whole game, one JSON file: its settings, its pictures and sounds, its values, its scenes and the scene it opens with.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `formatVersion` | `typeof FORMAT_VERSION` | yes | Always 3 (FORMAT_VERSION) for a new game; a file of an older format is brought up to date when it is opened. |  |
| `meta` | `GameMeta` | yes | Its name, screen shape and size, background colour and font. |  |
| `app` | `AppSettings` | yes | What Android needs to know: the package id and versions. |  |
| `ads` | `AdSettings` | yes | AdMob settings; leave ads off unless asked. |  |
| `sound` | `boolean` | yes | Whether the built-in sound effects play. |  |
| `assets` | `Record<string, Asset>` | yes | Images and sounds used by the game, keyed by asset id. |  |
| `variables` | `Variable[]` | yes | The game's number values (score, lives…), shared by every scene. |  |
| `textVariables` | `{ name: string; initial: string; saved: boolean }[]` |  | Named text shared by scenes; shown with {name}, like a score. |  |
| `lists` | `ListVariable[]` | yes | Lists of numbers or of text, such as the cards still in the deck or the names of the levels won (format 3). |  |
| `customBehaviors` | `CustomBehavior[]` |  | Behaviors the user made from rules (item 3 of the 2026-11-27 roadmap), usable on objects of any scene. |  |
| `effects` | `EffectProfile[]` |  | The game's own named visual effects (milestone 2, D), used by the `vfx` action by id: a library `preset` (in a `style`, recoloured, resized), its own `parts`, or both. Any scene can use them. See src/format/vfx.ts. |  |
| `scenes` | `Scene[]` | yes | Levels and screens, in order (nextScene goes from one to the next). |  |
| `startScene` | `string` | yes | Id of the scene the game opens with. |  |

### GameMeta

The game's name, screen shape (portrait or landscape), design size, background colour and font.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `artDirection` | `ArtDirection` |  | Compact authoring direction; advisory, not a runtime palette restriction. |  |
| `presentation` | `{ theme: string; palette: string; seed: number; version: number; intent?: 'abstract' }` |  | M4.A: which presentation theme/palette/seed was applied (authoring record; the runtime never reads it). |  |
| `design` | `DesignPlan` |  | M3.B compact game-design plan (format/design.ts); authoring intent only, never read by the runtime. |  |
| `name` | `string` | yes | Name shown to the player and used as the app name on export. |  |
| `orientation` | `'portrait' \| 'landscape'` | yes | One of: `portrait`, `landscape`. |  |
| `width` | `number` | yes | Design size. The runtime letterboxes this to fit any screen. |  |
| `height` | `number` | yes |  |  |
| `background` | `string` | yes | Background color, as a CSS hex string such as "#8fd3f4". |  |
| `fontFamily` | `string` | yes |  |  |
| `transition` | `'fade' \| 'none'` |  | How one scene gives way to the next: a quick fade through black (the default) or an instant cut. One of: `fade`, `none`. |  |
| `style` | `'classic' \| 'minimal'` |  | The look of the library's pictures in this game (2026-11-30): "classic" (the default: drawn, glossy, outlined) or "minimal" (dark silhouettes lit at the rim, things to collect as lights, see-through buttons). Changed for a whole game at once by the editor's style switch, which draws its pictures again. One of: `classic`, `minimal`. |  |
| `feedback` | `'minimal' \| 'subtle' \| 'responsive' \| 'arcade' \| 'heavy'` |  | How strongly the game answers what happens (2026-12-04): its own moments (jump, landing, dash, damage, death) automatically, and the `feedback` action's moments from rules. "minimal", "subtle", "responsive", "arcade" or "heavy". Left out (every game made before): no automatic answers, exactly as before; a game made now gets "responsive". For full control leave it out and use the effect blocks (shake, burst, flash...) yourself. One of: `minimal`, `subtle`, `responsive`, `arcade`, `heavy`. |  |
| `reducedMotion` | `boolean` |  | Keep motion small for players who need it: no shake, camera punch, flashes or hit-stop from feedback. |  |
| `vfx` | `VfxStyle` |  | The game's visual-effects style (milestone 2, D): the default style of `vfx` actions, and, when set, the engine's moments (and `feedback` actions) also play the library's effect for them in it: hit → hit, damage → damage, destroy and death → defeat, dash → dash, collect → reward, attack → slash, land → dust, victory → powerUp. "clean" is the library as made. Absent: the moments play no library effects (as before). |  |
| `audio` | `AudioMix` |  | The game's sound mix (2026-12-04). Left out (every game made before): sounds and music as loud as they always were. Present: music, effects and interface sounds each have their own level; music crossfades and gets quieter under big moments (duck); repeats of a sound vary a little and do not pile up. A game made now gets it. |  |

### Scene

A level or a screen of the game (title, play, game over): its world's size, look, gravity and music; its objects, its prefabs and its rules.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `id` | `string` | yes |  |  |
| `name` | `string` | yes |  |  |
| `attackSlots` | `Record<string, number>` |  | How many enemies with the `attack` behavior may attack one target at once, by their `slot` (e.g. {"melee": 2, "ranged": 1}), and `total` for all kinds together. A kind not listed is not limited. Absent: no limit. |  |
| `width` | `number` | yes | Size of the scene's world. Equal to the screen for a game that fits on one screen; larger for a world the camera travels through. |  |
| `height` | `number` | yes |  |  |
| `background` | `string \| null` | yes | Background color of this scene, or null to use the game's. |  |
| `music` | `string \| null` | yes | Id of a sound asset that loops while this scene is on, or null. Carries on unbroken into a scene with the same music. |  |
| `gravity` | `number` | yes | Downward pull on objects with a body, in pixels per second squared. |  |
| `cell` | `number` |  | Side of one cell of the scene's grid, for board games; 0 or absent means no grid. |  |
| `darkness` | `number` |  | How dark the scene is, 0 (not at all) to 1 (black): only objects with the light behavior light it up. |  |
| `look` | `Look` |  | A colour treatment of the whole picture, like a photo filter. One of: `none`, `warm`, `cold`, `gray`, `old`, `night`, `dream`, `vivid`. |  |
| `vignette` | `boolean` |  | Darkens the corners of the screen, drawing the eye to the middle. |  |
| `sky` | `Sky` |  | A painted backdrop behind the game, in layers that move with depth as the camera moves; 'none' or absent for the plain background colour. One of: `none`, `day`, `sunset`, `night`, `space`, `underwater`, `forest`, `desert`, `city`, `cave`, `snow`, `dusk`, `dawn`, `mist`, `twilight`. |  |
| `bloom` | `boolean` |  | Bright things (fire, lights, sparkles, the sun) give off a soft glow over what is around them. Costs a little speed on a weak phone. |  |
| `weather` | `Weather` |  | Weather over the whole screen: rain, a storm with lightning, snow, falling leaves, rising embers, drifting fog or blowing sand (a desert wind: streaks of sand and a warm haze). 'none' or absent for clear. One of: `none`, `rain`, `storm`, `snow`, `leaves`, `embers`, `fog`, `sand`. |  |
| `retro` | `Retro` |  | An old-screen look over the whole game: big pixels, a curved arcade screen with lines, or a scratched old film. One of: `none`, `pixel`, `crt`, `film`. |  |
| `dayLength` | `number` |  | Seconds for a whole day and night; the scene darkens to night and lightens to day again, over and over. 0 or absent for none. |  |
| `effects` | `Partial<Record<EffectPlace, VisualEffect[]>>` |  | Visual effects (item 4 of the 2026-11-27 roadmap) on everything the player sees ("all") or on one layer of it: the painted sky, the world that moves with the camera, or the screen (what is fixed to it). |  |
| `objects` | `GameObject[]` | yes | Objects placed in the scene. Later objects draw on top of earlier ones. |  |
| `prefabs` | `GameObject[]` | yes | Objects that are not placed but can be created during play, by a spawner or a rule. |  |
| `rules` | `Rule[]` | yes |  |  |
| `sequences` | `Sequence[]` |  | Sequences (milestone 2, C1): named lists of steps that run one after another over time — actions, waits, waits for an event or a condition, and groups of other sequences run together. Started by the action `sequence` (or `autoStart`); each runs at most once at a time; all stop when the scene ends. Absent: none. |  |
| `tutorials` | `Tutorial[]` |  | Tutorials (milestone 2, C2): steps that teach the player, each with words, an optional highlighted object and gesture hint, and what the player must do to go on. Shown once per player (remembered on the device) unless replayed; a Skip button ends one safely. Absent: none. Never started in a game that does not list one. At most 16 in a scene (a game of many levels in one scene: one tutorial can hold several steps, each a card). |  |

### GameObject

A thing in a scene, or a prefab to copy during play: where it is, its size, how it looks (`visual`), the groups it belongs to (`tags`) and what it does by itself (`behaviors`). Its id is unique in the whole project.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `id` | `string` | yes |  |  |
| `name` | `string` | yes | Label shown in the editor's object list. Never shown to players. |  |
| `x` | `number` | yes | Top-left corner for shapes and images; the anchor point for text. |  |
| `y` | `number` | yes |  |  |
| `width` | `number` | yes | Ignored for text, whose size comes from its content. |  |
| `height` | `number` | yes |  |  |
| `visual` | `Visual` | yes |  |  |
| `tags` | `string[]` | yes | Groups the object belongs to. Rules and behaviors refer to groups by name. |  |
| `visible` | `boolean` | yes | False for objects that start hidden until a rule shows them. Hidden objects are not drawn and touch nothing (no touch, hit or tap), but they still exist: rules still find them by group, read and set their values (a boss's "hp" read by a bar), and their timers and `eachEvery` keep running. To take an object out of the game, destroy it. |  |
| `hitboxInset` | `number` |  | Shrinks the collision box on every side, to make hits feel fair. |  |
| `touch` | `TouchSettings` |  | Optional touch-only CSS hit area; never enlarges a collider. |  |
| `queryLayer` | `number` |  | E spatial-query category bits,0–65535 (default1). Does not change Planck or body collision filtering. |  |
| `querySensor` | `boolean` |  | Marks an E query sensor; includeSensors:false excludes it. Does not create a physical fixture. |  |
| `health` | `number` |  | Hits this object can take. Present only on objects that can be damaged; the "damage" action lowers it and the "dead" trigger fires at zero. |  |
| `template` | `string` |  | A live copy of a template: the id of one of the scene's prefabs. Everything but its place, size and name is the template's; the editor keeps them in step, so changing one copy changes them all. The game itself ignores it. |  |
| `invincible` | `number` |  | After losing health, this many seconds in which it cannot lose more; it blinks meanwhile. |  |
| `healthBar` | `boolean` |  | Shows a small health bar above it. |  |
| `barOf` | `string` |  | Shows a small bar above it for one of its own values instead, such as a life kept in a value `hp` that rules lower: full at `barMax`, or at the value it started with. One bar per object, so every enemy shows its own. |  |
| `barMax` | `number` |  | The value of `barOf` at which the bar is full; by default the object's starting value. |  |
| `barMaxOf` | `string` |  | Another of its own values that holds the full point, for a life raised by rules (a stronger wave, an elite): set both `hp` and `mhp` when it is made and the bar starts full. Wins over `barMax`. |  |
| `round` | `boolean` |  | Treats the object as a circle when testing what it touches. Solid walls still stop it as a box. |  |
| `rotation` | `number` |  | Turn, in degrees clockwise. What the object touches is tested against the turned shape; solid walls still stop it as an unturned box. |  |
| `locked` | `boolean` |  | Editor only: the object cannot be picked or moved by clicking in the scene, like a background that should stay put. |  |
| `screen` | `string` |  | The screen over the game this object belongs to (gap 9 of Night Survivors), such as "levelup": hidden until the action openScreen shows that screen, and in the editor drawn only while that screen is being edited. |  |
| `z` | `number` |  | Drawing order (asked for by AI agents, 2026-11-30): an object with a higher number is drawn in front of one with a lower number; the same number (0 when left out), in the order of the list, the later in front. Objects of a screen over the game are drawn in front of everything else on the screen (the score, the buttons) whatever their number. The action layer still brings one to the front or the back during play. |  |
| `stands` | `boolean` |  | Seen from above: it stands on the ground, so it is drawn in front of what stands further up the screen and behind what stands lower down (by the bottom edge of its box), anew each moment. People, enemies, trees, houses; not the ground itself. Only among objects of the same `z` that stand too. |  |
| `opacity` | `number` |  | 1 is solid, 0 invisible. |  |
| `fixed` | `boolean` |  | Stays in place on the screen while the camera moves, like a score or an on-screen button. Its x and y are screen positions, not world positions. |  |
| `anchor` | `'top-left' \| 'top' \| 'top-right' \| 'left' \| 'center' \| 'right' \| 'bottom-left' \| 'bottom' \| 'bottom-right'` |  | For something fixed to the screen (flagship Phase D): which edge or corner it keeps its distance to when the phone's screen is taller or wider than the game's design, e.g. a pause button "top-right", a menu "center". Without it, it goes by which third of the screen it is in. Things inside it move with it. One of: `top-left`, `top`, `top-right`, `left`, `center`, `right`, `bottom-left`, `bottom`, `bottom-right`. |  |
| `enter` | `{ kind: 'pop' \| 'fade' \| 'from-top' \| 'from-bottom' \| 'from-left' \| 'from-right'; delay?: number; seconds?: number }` |  | How it comes in when its scene starts: pops up, slides in from a side, or fades in; after `delay` seconds. |  |
| `parallax` | `number` |  | Scenery depth, for objects that are not fixed: 1 moves with the world, 0.5 drifts at half the camera's speed like distant hills. Looks only; what the object touches is still judged from where it was placed. |  |
| `values` | `Record<string, number>` |  | Numbers that belong to this object alone, by name: a card's kind, whether a switch is on. Rules read and change them. |  |
| `slope` | `'rise' \| 'fall'` |  | Makes a solid object a ramp that bodies walk up and down: a right-angled triangle filling the object's box. rise: low on the left, high on the right. fall: high on the left, low on the right. One of: `rise`, `fall`. |  |
| `shadow` | `boolean` |  | A soft shadow under and behind the object, lifting it off the background. |  |
| `glow` | `string \| null` |  | A glow of this colour around the object, for magic things, power-ups and lights; null or absent for none. |  |
| `effects` | `VisualEffect[]` |  | Visual effects on the object's picture (item 4), one of each kind: blur, outline, pixels, colours, … |  |
| `behaviors` | `Behavior[]` | yes |  |  |

### Variable

One of the game's number values, such as score or lives. {name} in a text shows it; rules read and change it.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | See VALUE_NAME. |  |
| `initial` | `number` | yes |  |  |
| `saved` | `boolean` | yes | Kept on the device between sessions, like a best score. |  |
| `item` | `ItemLook` |  | Makes this number a thing the player carries, such as a key or a potion: the number is how many of it they have, and a bag (visual `bag`) shows it with this picture. Everything that works with numbers works with it too. |  |

### ListVariable

A list the game keeps: numbers or text, in order. Its items are numbered from 1.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes |  |  |
| `kind` | `'number' \| 'text'` | yes | One of: `number`, `text`. |  |
| `initial` | `(number \| string)[]` | yes | The items it starts with. |  |

### Rule

"When `when` happens (and `condition` holds), do every action in `then`."

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `id` | `string` | yes |  |  |
| `when` | `Trigger` | yes |  |  |
| `condition` | `Condition \| null` | yes |  |  |
| `also` | `Condition[]` |  | Further conditions; the rule runs only if every one holds. |  |
| `then` | `Action[]` | yes |  |  |
| `otherwise` | `Action[]` |  | Done instead of `then` when the trigger happened but a condition did not hold. |  |
| `sub` | `SubRule[]` |  | Sub-rules, in order: looked at after `then`, only when the conditions held (not with `otherwise`). |  |
| `group` | `string` |  | Editor only (gap 4 of Night Survivors): the group (folder) the rule is shown in, such as "Weapons". |  |
| `note` | `string` |  | Editor only (gap 4): a note on what the rule is for, shown with it. |  |

### SubRule

A rule inside another (item 2 of the 2026-11-27 roadmap): it has no trigger of its own. It is looked at only when its parent's trigger happened and the parent's conditions held, right after the parent's actions, about the same objects ("first" and "second" are the parent's).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `id` | `string` | yes |  |  |
| `condition` | `Condition \| null` | yes |  |  |
| `also` | `Condition[]` |  | Further conditions; the sub-rule runs only if every one holds. |  |
| `then` | `Action[]` | yes |  |  |
| `otherwise` | `Action[]` |  | Done instead of `then` when a condition did not hold. |  |
| `sub` | `SubRule[]` |  | Sub-rules of this one, in order. |  |

### CustomBehavior

A behavior the user made from rules (item 3 of the 2026-11-27 roadmap). An object gets it like a built-in one (behavior `custom`); its rules then run for each object that has it, on their own, with "this object" (ref `{ by: 'self' }`) meaning that object. Its settings are numbers each object sets for itself: they become that object's own values of the same names, so the rules read and change them like any object value.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `id` | `string` | yes |  |  |
| `name` | `string` | yes | Its name in the editor, in Persian, such as «رفت و برگشت». |  |
| `about` | `string` |  | What it does, in a sentence, shown under its name. |  |
| `settings` | `CustomSetting[]` | yes |  |  |
| `rules` | `Rule[]` | yes | Its rules; "this object" in them is each object that has the behavior. Groups, never single objects, by name. |  |

### CustomSetting

A number a custom behavior is set up with on each object, like a speed: an object value of this name (VALUE_NAME).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes |  |  |
| `label` | `string` |  | Its name in the editor, in Persian; the name itself if absent. |  |
| `initial` | `number` | yes | What an object that does not set it starts with. |  |

### Sequence

A named list of steps run over time (milestone 2, C1). See `Scene.sequences`.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `id` | `string` | yes | Unique among the scene's sequences; the action `sequence` and the trigger `sequenceDone` name it. |  |
| `steps` | `SequenceStep[]` | yes |  |  |
| `again` | `'ignore' \| 'restart'` |  | Starting it while it runs: "ignore" (the default: it carries on) or "restart" (it starts again from its first step). One of: `ignore`, `restart`. |  |
| `autoStart` | `boolean` |  | Starts by itself when the scene starts. |  |
| `block` | `InputKind[]` |  | Input held back while it runs (a cut-scene), given back when it ends however it ends. |  |
| `ifStopped` | `Action[]` |  | Actions when it is stopped or gives up before its last step (not when it finishes, not when the scene ends): clean up what it showed, e.g. hide the ghost hand a demonstration made visible. Runs once per run. |  |

### SequenceStep

One step of a sequence, of exactly one kind: `do` (actions, done at once), `wait` (seconds of game time), `when` (wait for a trigger, optionally also `condition`), `condition` alone (wait until it holds) or `together` (start other sequences and wait until all of them have ended). A waiting step may give up after `timeout` seconds.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` |  | A name for the step, shown by the lab's diagnostics. Optional. |  |
| `do` | `Action[]` |  | Actions done at once, then the next step (in the same moment). "wait" and "say" are steps of their own here. |  |
| `wait` | `Amount` |  | Seconds of game time to wait (paused while the game is paused). |  |
| `when` | `Trigger` |  | Waits until this trigger happens (a tap, a message, an object touched, …). With `condition`, it must hold too. |  |
| `condition` | `Condition` |  | Waits until this holds (alone), or is also needed for `when`. |  |
| `together` | `string[]` |  | Sequences of the same scene to start together; the step ends when every one of them has ended. |  |
| `timeout` | `Amount` |  | Seconds after which a `when`, `condition` or `together` step gives up. |  |
| `ifTimeout` | `'next' \| 'stop'` |  | When it gives up: go on with the next step (the default), or stop the sequence (it then ends "timedOut"). One of: `next`, `stop`. |  |

### Tutorial

A tutorial (milestone 2, C2). See `Scene.tutorials`.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `id` | `string` | yes | Unique in the whole game: the device remembers it under this id. |  |
| `steps` | `TutorialStep[]` | yes |  |  |
| `start` | `'firstPlay' \| 'always' \| 'action'` |  | When it starts: "firstPlay" (the default: when the scene starts, until the player has finished or skipped this version of it), "always" (every time the scene starts) or "action" (only by the action `tutorial`). One of: `firstPlay`, `always`, `action`. |  |
| `version` | `number` |  | Raise it (2, 3…) after changing the tutorial, so players who saw the old one see the new one. Default 1. |  |
| `skip` | `boolean` |  | Whether a Skip button is shown (default true). |  |
| `style` | `'lesson' \| 'hint'` |  | "lesson" (the default): an instruction the player follows, with Skip and progress dots. "hint": an optional nudge (shown after the player seems stuck, by a rule that starts it): smaller, no Skip, holds nothing back, never takes a tap — its steps end by their trigger, condition or wait. One of: `lesson`, `hint`. |  |
| `block` | `InputKind[]` |  | Input held back for the whole tutorial (each step may hold back more). |  |
| `reading` | `'pause' \| 'none'` |  | Whether the game stops while the player reads (C final 2): "pause" (the default for a lesson) or "none" (the game keeps running; the only choice for a hint). A step's own `reading` wins. See `TutorialStep.reading`. One of: `pause`, `none`. |  |
| `condition` | `Condition` |  | Shown only if this still holds when its turn comes (it may wait behind another lesson): a lesson about the open door is dropped if the door closed again, one about PULSE if the player already used it. Checked when it would start. |  |
| `finish` | `Action[]` |  | Actions when it ends, finished or skipped: give what the steps would have given (open the door, set "ready"), so skipping never leaves the game stuck. |  |

### TutorialStep

One step of a tutorial: words, optionally a highlighted object and a gesture hint, and what makes it done — a trigger (`when`), a condition, both, or (with none of them) a tap to go on; `wait` moves on by itself after some seconds instead. While it shows, `block` holds back input it does not teach (a tap on the step's target is let through). `do` runs when it starts, `done` when the player did it.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `id` | `string` | yes | Unique within the tutorial. |  |
| `text` | `string` | yes | What the player reads: what to do now, short, in the game's language (the immediate action). |  |
| `why` | `string` |  | Why, in a few words, under the action in smaller letters: what it is for in the game's goal ("Sparks open the door"). Optional; the goal itself belongs on the screen (an objective line in the HUD, see the recipe "objective"). |  |
| `placement` | `'auto' \| 'above' \| 'below' \| 'left' \| 'right' \| 'panel'` |  | Where the words go. "auto" (the default): next to the target when there is one (above, below, left or right, whichever covers least and is nearest, with a pointer to it), the panel otherwise. A side keeps them on that side (still kept on screen). "panel": the panel across the screen, away from the target (the first C version's layout). One of: `auto`, `above`, `below`, `left`, `right`, `panel`. |  |
| `target` | `Ref` |  | The object to point out: ringed and pointed at, wherever the camera is. |  |
| `gesture` | `Gesture` |  | The gesture hint drawn at the target (or mid-screen without one). One of: `tap`, `hold`, `drag`, `swipeLeft`, `swipeRight`, `swipeUp`, `swipeDown`, `arrow`. |  |
| `when` | `Trigger` |  | Done when this trigger happens (with `condition`, when it also holds). |  |
| `condition` | `Condition` |  | Done when this holds (alone), or also needed for `when`. |  |
| `wait` | `Amount` |  | Done by itself after this many seconds (only without `when` and `condition`: a step to read). |  |
| `block` | `InputKind[]` |  | Input held back during this step, besides the tutorial's own `block`. |  |
| `do` | `Action[]` |  | Actions when the step starts (show the coin to collect, make an enemy). They are the game's: what they start keeps running after the step (a sequence started here is not stopped by Skip). For temporary work, use `play`. |  |
| `play` | `string` |  | A sequence of the scene the step plays while it shows (a demonstration: a ghost hand, a door opening and closing), owned by the step: stopped when the step ends in any way (done, skipped, timed out, target gone, replayed, the scene ended), with its `ifStopped` actions cleaning up what it showed. If it is already running, the step does not take it. |  |
| `done` | `Action[]` |  | Actions when the player did it (a sound, a pop, points). |  |
| `timeout` | `Amount` |  | Seconds after which the step stops waiting. |  |
| `ifTimeout` | `'next' \| 'skip'` |  | When it stops waiting: go on to the next step (the default), or end the tutorial as skipped. One of: `next`, `skip`. |  |
| `ifGone` | `'wait' \| 'next'` |  | When the target is gone (destroyed, never made): keep waiting without the ring (the default), or go on. One of: `wait`, `next`. |  |
| `reading` | `'pause' \| 'none'` |  | Whether the game stops while the player reads this step (C final 2). "pause" (the default for a lesson; the tutorial's `reading` sets it for all its steps): the game world stands still — nothing moves, no clock runs, no damage — while the words show, with a Continue button (a tap anywhere, Enter or Space also go on). A step to read (no `when`, no `condition`) is then done; a step that asks the player to do something goes on to practice: the game runs again and the step waits for it as usual. "none": the game keeps running while the words show (a hint always does). Never a way to win: the player still has to do what the step asks once the game runs. One of: `pause`, `none`. |  |

### ImageAsset

A picture the game uses, kept under its asset id in `assets`.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `type` | `'image'` | yes | One of: `image`. |  |
| `sourceInfo` | `AssetSource` |  |  |  |
| `provenance` | `AssetProof` |  | Original safe vector declaration, rights and generated PNG hash. Unknown legacy provenance stays unknown. |  |
| `src` | `string` | yes | A URL or a data: URL. |  |
| `pixel` | `number` |  | Drawn in the editor's pixel painter on a grid of this many cells a side; drawn with hard edges, and can be painted again. |  |
| `original` | `string` |  | The picture as it was before the game's style changed it (a picture not from the library, such as Kenney's): kept so the classic style can have it back. |  |

### SoundAsset

A sound effect or a piece of music the user added.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `type` | `'sound'` | yes | One of: `sound`. |  |
| `sourceInfo` | `AssetSource` |  |  |  |
| `src` | `string` | yes |  |  |
| `name` | `string` | yes | The file's name, shown in the editor's pick lists. |  |
| `variants` | `string[]` |  | Other takes of the same sound: each play picks one of src and these, never the same one twice in a row. |  |
| `volume` | `number` |  | How loud it plays, 0 to 100 (a curated sound's recommended level). 100 when left out. |  |
| `loop` | `LoopPoints` |  | For music: its loop, in seconds of the original sound (`length` long), and the MP3 encoder's `delay`, which a browser that ignores the file's gapless header leaves at the start (the loop then moves by it). |  |

## References: who and where

### Target

Which object an action applies to. "first" and "second" are the objects the trigger was about: the two that touched, or the one that was tapped or left the screen (first).

- `'first'`
- `'second'`
- `Ref`

### Ref

One object by id, or the objects of a group. A group can be narrowed to the members that pass a test on their own values, and to one member picked at random.

- `{ by: 'id'; id: string }`
- `{ by: 'tag'; tag: string; where?: ValueCheck; spot?: Spot; pick?: 'random' }`
- `{ by: 'self' }`: In the rules of a custom behavior only: the object that has the behavior, whose turn it is ("this object").

### Place

Where a spawn puts a new object: on objects (a Target), where the screen was last touched, just outside the view, or (milestone 2, B1) a random place inside what the camera sees now ("inView") or anywhere in the scene ("inScene"), `margin` px in from the edges.

- `Target`
- `'tap'`
- `'offscreen'`
- `'inView'`
- `'inScene'`

### ValueCheck

A test on one of an object's own values, e.g. "open is 1". A value the object does not have counts as 0.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes |  |  |
| `op` | `Comparison` | yes | One of: `>=`, `<=`, `==`, `!=`, `>`, `<`. |  |
| `value` | `Amount` | yes | A number, or a game value or formula of game values worked out when the group is looked at ({"variable":"c"}: "the lock whose cell is c"). Not the object's own values: those are what is tested. |  |

### Spot

A test on where an object is: still (or no longer) where the scene placed it, or overlapping (or not) some object of the group `tag`.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `is` | `'home' \| 'away' \| 'on' \| 'off'` | yes | One of: `home`, `away`, `on`, `off`. |  |
| `tag` | `string` |  |  |  |

### Comparison

How a number is compared with a value: at least, at most, equal, not equal, more, less.

- `'>='`
- `'<='`
- `'=='`
- `'!='`
- `'>'`
- `'<'`

### TouchSettings

A touch-only CSS hit area; enabled only when configured. Never changes physical or navigation shapes.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `padding` | `number` |  | Extra CSS pixels on each side,0–64. Render/collision/navigation sizes do not change. |  |
| `minSize` | `number` |  | Minimum effective touch width and height in CSS pixels,0–128;44 when touch is present. |  |
| `priority` | `number` |  | Explicit assistance priority,−100–100; exact hits still win. |  |
| `enabled` | `boolean` |  | False disables this object's touch interaction, without changing its visibility or collision. |  |

### SweepSettings

Explicit gameplay sweep settings. An AABB query never creates damage or visual effects on its own.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `blockTag` | `string` |  | Stop at the first object of this group. |  |
| `hitTag` | `string` |  | Eligible objects passed as second to onHit; mover is first. |  |
| `pierce` | `boolean` |  | Continue through hitTag targets; blocking walls always stop. Default false. |  |
| `once` | `boolean` |  | Once per target per motion/attack/projectile, default true; at most64 remembered numeric IDs. |  |
| `onHit` | `string` |  | Scene called-rule to execute for a detected target. No damage is implicit. |  |
| `onBlock` | `string` |  | Scene called-rule to execute for the first stop. |  |
| `skin` | `number` |  | Safe world-unit separation at a stop,0–8 (default.25). |  |
| `initial` | `"hit" \| "ignore"` |  | Initial overlap reports fraction0/normal0 by default; ignore permits escape. |  |
| `mask` | `number` |  | Query category mask0–65535; independent of physical body collision filters. |  |
| `ignoreTags` | `string[]` |  |  |  |
| `includeSensors` | `boolean` |  |  |  |
| `maxHits` | `number` |  |  |  |

## Triggers

The `when` of a rule. "first" and "second" in its actions are the objects the trigger was about.

### tap
<a id="trigger-tap"></a>

**Fires each time the player taps the screen, anywhere but on a button: an object that some `tapObject` rule of the scene names, on the screen or in the world (a tap on a map pad that has its own tapObject rule does not fire this), a joystick, or a usable thing in the bag.** A panel's own background is not a button unless a tapObject rule names it.

In the editor: «صفحه لمس می‌شود» (group «لمس صفحه و دسته‌ی بازی»).

_No fields._

Example:

```json
{"type":"tap"}
```

Related: [tapObject](#trigger-tapobject), [pointer](#trigger-pointer), [swipe](#trigger-swipe), [holding](#trigger-holding), [padButton](#trigger-padbutton).

### tapObject
<a id="trigger-tapobject"></a>

**Fires each time the player taps an object of `target`, like a button.** That object is "first". With `key` (a KeyboardEvent code such as "KeyP" or "Escape"), pressing that key does the same, so an on-screen button also works from a keyboard: "ArrowUp"/"ArrowDown"/"ArrowLeft"/"ArrowRight" (or WASD) on a grid game's arrow buttons move by keyboard too. (`padButton` is a gamepad's; keyboard arrows go through here.) One tap goes to one object per rule (the top one), but to every rule whose target is under the finger; except that an object over the game that a tapObject rule names (`fixed`, or part of a `screen` that is open) takes the tap from everything of the world under it (a build card over a map pad does not also tap the pad). A button's text or icon with the button's tag is safe: still one tap per rule.

In the editor: «روی یک شیء زده می‌شود» (group «لمس صفحه و دسته‌ی بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء |
| `key` | `string` |  | One of: ``, `Escape`, `KeyP`, `Enter`, `Space`, `KeyE`, `KeyR`, `KeyM`, `Digit1`, `Digit2`, `Digit3`, `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `KeyW`, `KeyA`, `KeyS`, `KeyD`, `KeyZ`, `KeyU`. When absent: `""`. | دکمه‌ی صفحه‌کلید هم همین کار را بکند |
| `assist` | `number` |  |  | کمک انتخاب نزدیک (پیکسل واقعی صفحه) |

Example:

```json
{"type":"tapObject","target":{"by":"id","id":"player"}}
```

Related: [tap](#trigger-tap), [padButton](#trigger-padbutton), [pointer](#trigger-pointer), [swipe](#trigger-swipe), [holding](#trigger-holding).

### pointer
<a id="trigger-pointer"></a>

**A finger lifecycle event. target captures an eligible object on down and keeps that instance through up/cancel.** Without target, only fingers beginning outside controls count. pointer.x/y are world coordinates; pointer.screenX/Y are design-screen coordinates. A cancellation never counts as an up or swipe.

In the editor: «انگشت لمس می‌کند یا رها می‌شود» (group «لمس صفحه و دسته‌ی بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `phase` | `PointerPhase` | yes | One of: `down`, `move`, `up`, `cancel`. | چه زمانی |
| `target` | `Ref` |  | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | شیء آغاز لمس (اختیاری) |

Example:

```json
{"type":"pointer","phase":"up","target":{"by":"tag","tag":"charge"}}
```

Related: [tap](#trigger-tap), [tapObject](#trigger-tapobject), [swipe](#trigger-swipe), [holding](#trigger-holding), [padButton](#trigger-padbutton).

### swipe
<a id="trigger-swipe"></a>

**Fires when a finger slides across the screen in a direction.**

In the editor: «صفحه با انگشت کشیده می‌شود» (group «لمس صفحه و دسته‌ی بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `direction` | `'left' \| 'right' \| 'up' \| 'down'` | yes | One of: `left`, `right`, `up`, `down`. | به کدام طرف |

Example:

```json
{"type":"swipe","direction":"right"}
```

Related: [tap](#trigger-tap), [tapObject](#trigger-tapobject), [pointer](#trigger-pointer), [holding](#trigger-holding), [padButton](#trigger-padbutton).

### holding
<a id="trigger-holding"></a>

**Fires on every frame while the screen is being touched.**

In the editor: «تا وقتی صفحه لمس است» (group «لمس صفحه و دسته‌ی بازی»).

_No fields._

Example:

```json
{"type":"holding"}
```

Related: [tap](#trigger-tap), [tapObject](#trigger-tapobject), [pointer](#trigger-pointer), [swipe](#trigger-swipe), [padButton](#trigger-padbutton).

### padButton
<a id="trigger-padbutton"></a>

**A gamepad button is pressed: one by name, or any.** The stick counts as up, down, left and right.

In the editor: «یک دکمه‌ی دسته‌ی بازی زده می‌شود» (group «لمس صفحه و دسته‌ی بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `button` | `'any' \| 'a' \| 'b' \| 'x' \| 'y' \| 'lb' \| 'rb' \| 'lt' \| 'rt' \| 'back' \| 'start' \| 'up' \| 'down' \| 'left' \| 'right'` | yes | One of: `any`, `a`, `b`, `x`, `y`, `lb`, `rb`, `lt`, `rt`, `back`, `start`, `up`, `down`, `left`, `right`. | کدام دکمه |

Example:

```json
{"type":"padButton","button":"start"}
```

Related: [tapObject](#trigger-tapobject), [tap](#trigger-tap), [pointer](#trigger-pointer), [swipe](#trigger-swipe), [holding](#trigger-holding).

### inputDone
<a id="trigger-inputdone"></a>

**The player confirmed what they typed in a text-input box (Enter, or the keyboard's go button).** That box is "first".

In the editor: «بازیکن نوشته‌اش را تأیید می‌کند» (group «مقدارها و تبلیغ»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام جای نوشتن |

Example:

```json
{"type":"inputDone","target":{"by":"id","id":"player"}}
```

Related: [variable](#trigger-variable), [textEquals](#trigger-textequals), [reward](#trigger-reward).

### touch
<a id="trigger-touch"></a>

**Fires once when an object of `a` starts touching an object of `b`.** With `from`, only a touch from that side counts: "above" is `a` coming down onto `b`'s top (jumping on an enemy); "side" is any other touch.

In the editor: «دو شیء به هم می‌خورند» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `a` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | اولی |
| `b` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | دومی |
| `from` | `'above' \| 'side'` |  | One of: `above`, `side`. When absent: `""`. | از کدام طرف |
| `phase` | `'enter' \| 'stay' \| 'exit'` |  | One of: `enter`, `stay`, `exit`. When absent: `"enter"`. | مرحله‌ی هم‌پوشانی |
| `every` | `number` |  |  | فاصله‌ی تکرار تماس (ثانیه؛ فقط stay) |

Example:

```json
{"type":"touch","a":{"by":"tag","tag":"player"},"b":{"by":"tag","tag":"coin"}}
```

Related: [checkpoint](#action-checkpoint), [near](#trigger-near), [land](#trigger-land), [offscreen](#trigger-offscreen), [noneLeft](#trigger-noneleft), [dead](#trigger-dead).

### near
<a id="trigger-near"></a>

**Fires once when an object of `a` comes within `distance` of an object of `b`, centre to centre; with `leave`, when it goes farther away than that instead.** `a`'s object is "first", `b`'s "second".

In the editor: «یک شیء به شیء دیگر نزدیک می‌شود» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `a` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | اولی |
| `b` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | دومی |
| `distance` | `number` | yes | Editor range 10 to 2000, step 10. | فاصله |
| `leave` | `boolean` |  | When absent: `false`. | وقتی دور می‌شود، نه نزدیک |

Example:

```json
{"type":"near","a":{"by":"tag","tag":"enemy"},"b":{"by":"tag","tag":"player"},"distance":250}
```

Related: [swap](#action-swap), [touch](#trigger-touch), [land](#trigger-land), [offscreen](#trigger-offscreen), [noneLeft](#trigger-noneleft), [dead](#trigger-dead).

### interact
<a id="trigger-interact"></a>

**Fires when the player uses an object with the `interactable` behavior (its key, its prompt, or a tap on it).**

In the editor: «از چیزی استفاده می‌شود (در، اهرم، صندوق)» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء |

Example:

```json
{"type":"interact","target":{"by":"id","id":"player"}}
```

Related: [interactable](#behavior-interactable), [sequenceDone](#trigger-sequencedone), [tutorialDone](#trigger-tutorialdone), [attackPhase](#trigger-attackphase).

### land
<a id="trigger-land"></a>

**Fires when an object with a body comes down onto something.** It is "first"; what it landed on, if that was an object, is "second".

In the editor: «یک شیء روی چیزی فرود می‌آید» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء یا گروه |

Example:

```json
{"type":"land","target":{"by":"id","id":"player"}}
```

Related: [touch](#trigger-touch), [near](#trigger-near), [offscreen](#trigger-offscreen), [noneLeft](#trigger-noneleft), [dead](#trigger-dead).

### offscreen
<a id="trigger-offscreen"></a>

**Fires when an object that was on screen has completely left it.**

In the editor: «یک شیء از صفحه بیرون می‌رود» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء |

Example:

```json
{"type":"offscreen","target":{"by":"id","id":"player"}}
```

Related: [touch](#trigger-touch), [near](#trigger-near), [land](#trigger-land), [noneLeft](#trigger-noneleft), [dead](#trigger-dead).

### noneLeft
<a id="trigger-noneleft"></a>

**Fires at the moment the last object of a group is gone.**

In the editor: «دیگر هیچ شیئی از یک گروه نمانده» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء یا گروه |

Example:

```json
{"type":"noneLeft","target":{"by":"id","id":"player"}}
```

Related: [touch](#trigger-touch), [near](#trigger-near), [land](#trigger-land), [offscreen](#trigger-offscreen), [dead](#trigger-dead).

### dead
<a id="trigger-dead"></a>

**Fires when an object's health has been brought to zero.** That object is "first".

In the editor: «جان یک شیء تمام می‌شود» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء یا گروه |

Example:

```json
{"type":"dead","target":{"by":"id","id":"player"}}
```

Related: [touch](#trigger-touch), [near](#trigger-near), [land](#trigger-land), [offscreen](#trigger-offscreen), [noneLeft](#trigger-noneleft).

### hit
<a id="trigger-hit"></a>

**Fires when an object with physics crashes into another at `speed` pixels per second or more, measured head-on.** A gentle touch, or resting on it, does not count. `a`'s object is "first", `b`'s "second".

In the editor: «یک شیء محکم به چیزی می‌خورد» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `a` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | اولی |
| `b` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | به |
| `speed` | `number` | yes | Editor range 100 to 3000, step 50. | دست‌کم با این سرعت |

Example:

```json
{"type":"hit","a":{"by":"tag","tag":"enemy"},"b":{"by":"tag","tag":"ground"},"speed":600}
```

Related: [thrown](#trigger-thrown), [rest](#trigger-rest), [snap](#trigger-snap).

### thrown
<a id="trigger-thrown"></a>

**Fires when an object is let go from a sling with some speed.** That object is "first".

In the editor: «یک شیء پرتاب می‌شود» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء |

Example:

```json
{"type":"thrown","target":{"by":"id","id":"player"}}
```

Related: [hit](#trigger-hit), [rest](#trigger-rest), [snap](#trigger-snap).

### rest
<a id="trigger-rest"></a>

**Fires when an object with real physics that was moving has come to a stop.** That object is "first".

In the editor: «یک شیء از حرکت می‌ایستد» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء |

Example:

```json
{"type":"rest","target":{"by":"id","id":"player"}}
```

Related: [hit](#trigger-hit), [thrown](#trigger-thrown), [snap](#trigger-snap).

### snap
<a id="trigger-snap"></a>

**Fires when a joint of an object snaps under too much pull, or is cut.** The object with the joint is "first", what it was joined to "second".

In the editor: «اتصالی پاره می‌شود» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | اتصالِ کدام شیء |

Example:

```json
{"type":"snap","target":{"by":"id","id":"player"}}
```

Related: [hit](#trigger-hit), [thrown](#trigger-thrown), [rest](#trigger-rest).

### start
<a id="trigger-start"></a>

**Fires once, the moment the scene starts.**

In the editor: «صحنه شروع می‌شود» (group «زمان»).

_No fields._

Example:

```json
{"type":"start"}
```

Related: [every](#trigger-every), [eachEvery](#trigger-eachevery), [after](#trigger-after).

### every
<a id="trigger-every"></a>

**Fires again and again, every `seconds`.** An Amount, worked out again each time: a cooldown that upgrades make shorter.

In the editor: «هر چند ثانیه یک بار» (group «زمان»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `seconds` | `Amount` | yes |  | هر چند ثانیه |

Example:

```json
{"type":"every","seconds":1}
```

Related: [gameSpeed](#action-gamespeed), [afterimage](#behavior-afterimage), [start](#trigger-start), [eachEvery](#trigger-eachevery), [after](#trigger-after).

### eachEvery
<a id="trigger-eachevery"></a>

**Every `seconds`, for each object of a group on its own clock, counted from when that object appeared.** That object is "first".

In the editor: «هر چند ثانیه، برای هر شیء جدا» (group «زمان»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | برای هر کدام از |
| `seconds` | `Amount` | yes |  | هر چند ثانیه |

Example:

```json
{"type":"eachEvery","target":{"by":"id","id":"player"},"seconds":2}
```

Related: [gameSpeed](#action-gamespeed), [wait](#action-wait), [start](#trigger-start), [every](#trigger-every), [after](#trigger-after).

### after
<a id="trigger-after"></a>

**Fires once, `seconds` after the scene starts.**

In the editor: «چند ثانیه از شروع صحنه می‌گذرد» (group «زمان»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `seconds` | `number` | yes |  | بعد از چند ثانیه |

Example:

```json
{"type":"after","seconds":3}
```

Related: [start](#trigger-start), [every](#trigger-every), [eachEvery](#trigger-eachevery).

### message
<a id="trigger-message"></a>

**Fires when a rule of the scene sends this message (action `send`), a moment after it was sent.** "first" and "second" are those of the rule that sent it. Lets one set of actions be written once and used from many rules.

In the editor: «پیامی می‌رسد» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of a message (action send ↔ trigger message). | کدام پیام |

Example:

```json
{"type":"message","name":"باخت"}
```

Related: [send](#action-send), [value](#trigger-value), [line](#trigger-line).

### value
<a id="trigger-value"></a>

**Fires for an object when one of its own values comes to pass the test.** That object is "first".

In the editor: «مقدار یک شیء به حدی می‌رسد» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء یا گروه |
| `name` | `string` | yes | Is the name of one of an object's own values. | کدام مقدارش |
| `op` | `Comparison` | yes | One of: `>=`, `<=`, `==`, `!=`, `>`, `<`. | مقایسه |
| `value` | `number` | yes |  | با عدد |

Example:

```json
{"type":"value","target":{"by":"id","id":"player"},"name":"open","op":"==","value":1}
```

Related: [listAdd](#action-listadd), [message](#trigger-message), [line](#trigger-line).

### line
<a id="trigger-line"></a>

**Fires when `length` or more objects of a group stand side by side in a straight line with the same value of `name` (other than 0), once for each object in the line; that object is "first".** With an empty `name`, being side by side is enough.

In the editor: «چند شیء در یک خط ردیف می‌شوند» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | اشیای کدام گروه |
| `name` | `string` | yes | Is the name of one of an object's own values. | با مقدار یکسانِ |
| `length` | `number` | yes | Editor range 2 to 8, step 1. | چند تا پشت‌سرهم |
| `diagonal` | `boolean` | yes |  | خط اریب هم حساب شود |

Example:

```json
{"type":"line","target":{"by":"tag","tag":"gem"},"name":"kind","length":3,"diagonal":false}
```

Related: [message](#trigger-message), [value](#trigger-value).

### sequenceDone
<a id="trigger-sequencedone"></a>

**A sequence of the scene ended: all its steps done ("finished"), stopped, or gave up waiting ("timedOut"); "any" for each.**

In the editor: «یک دنباله تمام می‌شود» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes |  | کدام دنباله |
| `how` | `'any' \| 'finished' \| 'stopped' \| 'timedOut'` | yes | One of: `any`, `finished`, `stopped`, `timedOut`. | چطور |

Example:

```json
{"type":"sequenceDone","name":"boss-intro","how":"finished"}
```

Related: [interact](#trigger-interact), [tutorialDone](#trigger-tutorialdone), [attackPhase](#trigger-attackphase).

### tutorialDone
<a id="trigger-tutorialdone"></a>

**A tutorial ended: the player did every step ("completed"), skipped it, or "any" (not when the scene just ended).**

In the editor: «یک آموزش تمام می‌شود» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes |  | کدام آموزش |
| `how` | `'any' \| 'completed' \| 'skipped'` | yes | One of: `any`, `completed`, `skipped`. | چطور |

Example:

```json
{"type":"tutorialDone","name":"basics","how":"any"}
```

Related: [interact](#trigger-interact), [sequenceDone](#trigger-sequencedone), [attackPhase](#trigger-attackphase).

### variable
<a id="trigger-variable"></a>

**Fires at the moment one of the game's number values comes to pass the test, such as the score reaching 10.**

In the editor: «یک مقدار به حدی می‌رسد» (group «مقدارها و تبلیغ»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of one of the game's number values (project.variables). | کدام مقدار |
| `op` | `Comparison` | yes | One of: `>=`, `<=`, `==`, `!=`, `>`, `<`. | مقایسه |
| `value` | `number` | yes |  | با عدد |

Example:

```json
{"type":"variable","name":"score","op":">=","value":10}
```

Related: [jumper](#behavior-jumper), [textEquals](#trigger-textequals), [inputDone](#trigger-inputdone), [reward](#trigger-reward).

### textEquals
<a id="trigger-textequals"></a>

**Fires at the moment the comparison becomes true.**

In the editor: «یک مقدار متنی برابر می‌شود با…» (group «مقدارها و تبلیغ»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of one of the game's text values (project.textVariables). | کدام مقدار متنی |
| `text` | `string` | yes | Is a line of text; {name} shows a value. | چه متنی |

Example:

```json
{"type":"textEquals","name":"playerName","text":"Open the gate"}
```

Related: [variable](#trigger-variable), [inputDone](#trigger-inputdone), [reward](#trigger-reward).

### reward
<a id="trigger-reward"></a>

**Fires when the player has finished watching a rewarded ad.**

In the editor: «بازیکن تبلیغ جایزه‌ای را تا آخر دید» (group «مقدارها و تبلیغ»).

_No fields._

Example:

```json
{"type":"reward"}
```

Related: [variable](#trigger-variable), [textEquals](#trigger-textequals), [inputDone](#trigger-inputdone).

### useItem
<a id="trigger-useitem"></a>

**Fires when the player taps a thing they carry in a bag, to use it.** The bag is "first".

In the editor: «بازیکن وسیله‌ای را در کوله‌پشتی لمس می‌کند» (group «کوله‌پشتی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `item` | `string` | yes | Is the name of a value that is a thing the player carries (variable with `item`). | کدام وسیله |

Example:

```json
{"type":"useItem","item":"key"}
```

Related: [useItemOn](#trigger-useitemon).

### useItemOn
<a id="trigger-useitemon"></a>

**Fires when the player drags a thing out of the bag and lets go of it over an object of `target`, like a key onto a door.** That object is "first". Let go anywhere else, the thing flies back into the bag.

In the editor: «بازیکن وسیله‌ای را روی چیزی می‌کشد» (group «کوله‌پشتی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `item` | `string` | yes | Is the name of a value that is a thing the player carries (variable with `item`). | کدام وسیله |
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | روی کدام شیء |

Example:

```json
{"type":"useItemOn","item":"key","target":{"by":"id","id":"player"}}
```

Related: [useItem](#trigger-useitem).

### called
<a id="trigger-called"></a>

**A function: its actions run, at once, whenever an action `call` names it.** `in1`–`in3` are game values filled first with the numbers the call gives (`a1`–`a3`).

In the editor: «وقتی تابع اجرا می‌شود (تابع خودت)» (group «تابع و پرسش خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of a function (trigger called) or a question (trigger asked). | نام تابع |
| `in1` | `string` |  | Is the name of one of the game's number values (project.variables). When absent: `""`. | ورودی اول |
| `in2` | `string` |  | Is the name of one of the game's number values (project.variables). When absent: `""`. | ورودی دوم |
| `in3` | `string` |  | Is the name of one of the game's number values (project.variables). When absent: `""`. | ورودی سوم |

Example:

```json
{"type":"called","name":"addPoints","in1":"pick"}
```

Related: [call](#action-call), [forEach](#action-foreach), [asked](#trigger-asked).

### asked
<a id="trigger-asked"></a>

**A yes/no question: its own conditions are the answer (yes when every one holds), asked by a condition `check` in other rules.** Its actions are never done.

In the editor: «وقتی پرسیده می‌شود (پرسش خودت)» (group «تابع و پرسش خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of a question (trigger asked). | نام پرسش |
| `in1` | `string` |  | Is the name of one of the game's number values (project.variables). When absent: `""`. | ورودی اول |
| `in2` | `string` |  | Is the name of one of the game's number values (project.variables). When absent: `""`. | ورودی دوم |
| `in3` | `string` |  | Is the name of one of the game's number values (project.variables). When absent: `""`. | ورودی سوم |

Example:

```json
{"type":"asked","name":"ready","in1":""}
```

Related: [called](#trigger-called).

### tweenDone
<a id="trigger-tweendone"></a>

**Fires when a `tween` of an object of `target` has finished (after its last round).** That object is "first". With `label`, only the tween of that label counts.

In the editor: «تغییر نرم یک شیء تمام می‌شود» (group «تغییر نرم»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء یا گروه |
| `label` | `string` |  | Is a line of text; {name} shows a value. When absent: `""`. | فقط تغییری با این نام |

Example:

```json
{"type":"tweenDone","target":{"by":"id","id":"coin"},"label":""}
```

Related: [tween](#action-tween).

### attackPhase
<a id="trigger-attackphase"></a>

**Fires when an object of `target` with the `attack` behavior enters `phase`: "wait" (no slot free yet), "engage" (got a slot), "prepare", "telegraph" (its warning starts), "active" (it strikes), "recover", "cooldown" or "approach".** That object is "first".

In the editor: «مرحله‌ی حمله‌ی یک دشمن» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | کدام شیء یا گروه |
| `phase` | `'wait' \| 'engage' \| 'prepare' \| 'telegraph' \| 'active' \| 'recover' \| 'cooldown' \| 'approach'` | yes | One of: `wait`, `engage`, `prepare`, `telegraph`, `active`, `recover`, `cooldown`, `approach`. | کدام مرحله |

Example:

```json
{"type":"attackPhase","target":{"by":"tag","tag":"gunner"},"phase":"active"}
```

Related: [attack](#behavior-attack), [interact](#trigger-interact), [sequenceDone](#trigger-sequencedone), [tutorialDone](#trigger-tutorialdone).

## Conditions

**A test that decides whether a rule runs: one of the game's values (`name` `op` `value`), one of an object's own values (with `of`), whether an object is touching a group (`touching`), or a yes/no question of the game's own (`check`, a rule with the trigger `asked`).** 

A rule has `condition` (one, or null) and `also` (more, all of which must hold).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | The value tested: one of the game's values, or with `of` one of the object's own values. Unused ("") with `check` or `touching`. |  |
| `op` | `Comparison` | yes | One of: `>=`, `<=`, `==`, `!=`, `>`, `<`. |  |
| `value` | `Amount` | yes | A number, another variable, or a random number rolled each time. |  |
| `of` | `Target` |  | Whose value `name` is. Absent: `name` is one of the game's variables. |  |
| `check` | `string` |  | Asks a yes/no question the user made: a rule "when asked «check»" in the scene, whose own conditions are the answer (Phase 4). `name`, `op` and `value` are then not used. Its inputs are a1–a3. |  |
| `answer` | `boolean` |  | The answer that lets the rule run: yes (the default) or no. With `touching`: touching (yes) or not (no). |  |
| `touching` | `string` |  | Whether `of` (one object, or any of a group) is touching (overlapping) an object of this group right now (gap 8 of Night Survivors): "while an enemy touches the player". `name`, `op` and `value` are then not used. |  |
| `a1` | `Amount` |  | The numbers given to the question's inputs (in1–in3 of its rule `asked`), with `check`. |  |
| `a2` | `Amount` |  |  |  |
| `a3` | `Amount` |  |  |  |

A game value:

```json
{"name":"lives","op":">","value":0}
```

An object's own value (here: the object the trigger was about):

```json
{"name":"open","op":"==","value":1,"of":"first"}
```

Touching a group right now:

```json
{"name":"","op":"==","value":1,"of":{"by":"tag","tag":"player"},"touching":"enemy"}
```

Not touching (answer false):

```json
{"name":"","op":"==","value":1,"of":{"by":"tag","tag":"player"},"touching":"ground","answer":false}
```

A question (a rule "asked" with that name answers it):

```json
{"name":"","op":"==","value":1,"check":"alive"}
```

## Actions

The `then` (and `otherwise`) of a rule, done in order.

### playSound
<a id="action-playsound"></a>

**`sound` is one of the built-in SOUND_NAMES or the id of a sound asset.** `pitch`: semitones up (+) or down (−), -24 to 24, also a formula (a kill sound rising with the combo). `vary`: 0–100, how much each play differs a little in pitch and loudness (default: the game's audio.vary). `channel`: "effects" (default) or "ui" (buttons, menus: their own volume). `duck`: the music dips under it.

In the editor: «پخش صدا» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `sound` | `string` | yes | Is a built-in sound name, or the id of a sound asset. | کدام صدا |
| `volume` | `number` |  | Editor range 0 to 100, step 1. When absent: `100`. | بلندی صدا |
| `pitch` | `Amount` |  | Is an Amount: a number, {"variable":…}, {"formula":…}, …. When absent: `0`. | زیر و بمی (نیم‌پرده) |
| `vary` | `number` |  | Editor range 0 to 100, step 1. | تفاوت هر بار |
| `channel` | `'effects' \| 'ui'` |  | One of: `effects`, `ui`. When absent: `"effects"`. | از کدام بلندی |
| `duck` | `boolean` |  | When absent: `false`. | موسیقی زیرش آرام شود |

Example:

```json
{"type":"playSound","sound":"coin"}
```

Related: [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake), [focus](#action-focus).

### playMusic
<a id="action-playmusic"></a>

**Starts a sound asset looping as music in place of the scene's own; an empty `music` stops the music.** `fade`: seconds the old music fades out while this fades in (a game with meta.audio: 0.8 when left out).

In the editor: «عوض کردن موسیقی» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `music` | `string` | yes | Is the id of a sound asset or a built-in piece ("music:happy", …); "" for silence. | کدام موسیقی |
| `fade` | `number` |  | Editor range 0 to 4, step 0.1. | آرام عوض شود (ثانیه) |

Example:

```json
{"type":"playMusic","music":"ding"}
```

Related: [playSound](#action-playsound), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake), [focus](#action-focus).

### musicIntensity
<a id="action-musicintensity"></a>

**How intense the music is, 0 to 100 (2026-12-04): a built-in piece keeps its bass and chords always, brings its drums in from 34 and its tune from 67; music of one's own is filtered softer when low. 100 (the default) is the whole piece.** Changes over `seconds`.

In the editor: «شدت موسیقی» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `level` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | شدت (۰ تا ۱۰۰) |
| `seconds` | `number` |  | Editor range 0 to 8, step 0.1. When absent: `1`. | در چند ثانیه |

Example:

```json
{"type":"musicIntensity","level":100,"seconds":1}
```

Related: [vfx](#action-vfx), [feedback](#action-feedback), [remember](#action-remember), [undo](#action-undo), [sequence](#action-sequence), [tutorial](#action-tutorial).

### effect
<a id="action-effect"></a>

**A short, smooth change of looks. pop: swells and settles. grow: appears from nothing. shrink: dwindles away and is removed. fadeIn / fadeOut: appears or disappears gradually. dissolve: it crumbles away into specks of its own colour and is gone.**

In the editor: «جلوه‌ی نرم» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `kind` | `'pop' \| 'grow' \| 'shrink' \| 'fadeIn' \| 'fadeOut' \| 'dissolve'` | yes | One of: `pop`, `grow`, `shrink`, `fadeIn`, `fadeOut`, `dissolve`. | چه جلوه‌ای |
| `seconds` | `number` | yes | Editor range 0.1 to 3, step 0.1. | چقدر طول بکشد |

Example:

```json
{"type":"effect","target":{"by":"id","id":"player"},"kind":"pop","seconds":0.3}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake), [focus](#action-focus).

### burst
<a id="action-burst"></a>

**A puff of small pieces flying out from an object and fading.**

In the editor: «جرقه و تکه‌پرانی» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | از کدام شیء |
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ تکه‌ها |
| `count` | `Amount` | yes | Editor range 4 to 40, step 1. | چند تکه |

Example:

```json
{"type":"burst","target":{"by":"id","id":"player"},"color":"#ffd54a","count":16}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [floatText](#action-floattext), [shake](#action-shake), [focus](#action-focus).

### floatText
<a id="action-floattext"></a>

**Words or a number that pop up over an object and float away: "+30", "OUCH", "{score}".**

In the editor: «نوشته‌ی پران» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | بالای کدام شیء |
| `text` | `string` | yes | Is a line of text; {name} shows a value. | چه بنویسد |
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ |
| `size` | `number` | yes | Editor range 16 to 120, step 2. | اندازه |

Example:

```json
{"type":"floatText","target":{"by":"id","id":"player"},"text":"+10","color":"#ffe066","size":40}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [shake](#action-shake), [focus](#action-focus).

### shake
<a id="action-shake"></a>

**Shakes the whole screen for a moment.** `axis`: 'side' shakes only left and right (a hit from the side), 'up' only up and down (a heavy landing); absent for every way.

In the editor: «لرزش صفحه» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `strength` | `number` | yes | Editor range 2 to 40, step 1. | شدت |
| `axis` | `'both' \| 'side' \| 'up'` |  | One of: `both`, `side`, `up`. When absent: `"both"`. | به کدام طرف |

Example:

```json
{"type":"shake","strength":12}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [focus](#action-focus).

### focus
<a id="action-focus"></a>

**The camera glides to an object and stays on it for a while, then goes back to what it follows: for a moment that matters, or a little film between levels.**

In the editor: «دوربین روی یک شیء» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | روی کدام شیء |
| `seconds` | `number` | yes | Editor range 0.5 to 10, step 0.5. | چند ثانیه |

Example:

```json
{"type":"focus","target":{"by":"id","id":"player"},"seconds":2}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake).

### zoomPunch
<a id="action-zoompunch"></a>

**The view jumps in a little closer and settles back, for the weight of a big hit.** `amount` 1.1 is 10% closer.

In the editor: «ضربه‌ی دوربین» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `amount` | `number` | yes | Editor range 1.02 to 1.5, step 0.01. | چقدر جلو بپرد |
| `seconds` | `number` | yes | Editor range 0.1 to 1.5, step 0.05. | چه مدت |

Example:

```json
{"type":"zoomPunch","amount":1.12,"seconds":0.35}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake).

### shockwave
<a id="action-shockwave"></a>

**A ring that ripples out over the picture from an object, bending what is behind it, like the air after an explosion.**

In the editor: «موج انفجار» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `at` | `Target` | yes | Is a Target: "first", "second", or a Ref. | از کدام شیء |
| `size` | `number` | yes | Editor range 100 to 1200, step 20. | تا کجا برود |

Example:

```json
{"type":"shockwave","at":{"by":"id","id":"player"},"size":400}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake).

### vfx
<a id="action-vfx"></a>

**Plays a visual effect: a library preset (hit, hitHeavy, hitCritical, defeat, damage, block, dash, blink, impact, ability, powerUp, reward, combo, warning, bigImpact, dust, slash, slashHeavy, shockwave, spark) or one of the game's own `effects` by id.** Layered parts (rings, slashes, sparks, glows, a beam, a ghost, plus shake, hit-stop, flash, screen tint, sound, text) start together or after their delays with each timed part lasting at most 3 s after at most 2 s delay; particle emission plus life can span 8 s. Visual only: it touches nothing, changes no value, and is no hit area.
- `at`: where, the object's centre (or `place` "contact": the point of its edge nearest `toward`/`from`; "top", "bottom"). Without `at`, the point `x`, `y` of the world.
- Direction (sparks, slashes): `toward` (from `at` toward that object; a beam ends there), else `from` (away from that object: an impact facing away from the attacker), else `angle` (degrees, 0 right, 90 down), else the way `at` is moving, else the way it faces.
- `color` replaces the effect's colour ("main"); `scale` sizes it (a fixed number, not a formula: 1 as made; 0.2 to 4; the editor's slider 0.25 to 3); `style` picks a variant (clean, neon, retro, minimal, fantasy, pixel; default the game's `meta.vfx`).
- `follow`: rings, slashes and glows stay on the object as it moves.
- Started by a sequence step, it belongs to that sequence and goes the moment the sequence is stopped or restarted, unless `outlive`.

In the editor: «جلوه‌ی ضربه و حرکت» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `effect` | `string` | yes | One of: `hit`, `hitHeavy`, `hitCritical`, `defeat`, `damage`, `block`, `dash`, `blink`, `impact`, `ability`, `powerUp`, `reward`, `combo`, `warning`, `bigImpact`, `dust`, `slash`, `slashHeavy`, `shockwave`, `spark`. | کدام جلوه |
| `at` | `Target` |  | Is a Target: "first", "second", or a Ref. | روی کدام شیء |
| `x` | `number` |  |  |  |
| `y` | `number` |  |  |  |
| `place` | `'centre' \| 'contact' \| 'top' \| 'bottom'` |  | One of: `centre`, `contact`, `top`, `bottom`. |  |
| `toward` | `Target` |  | Is a Target: "first", "second", or a Ref. | رو به کدام شیء |
| `from` | `Target` |  |  |  |
| `angle` | `number` |  |  |  |
| `color` | `string` |  | Is a colour, "#rrggbb". When absent: `""`. | رنگ |
| `scale` | `number` |  | Editor range 0.25 to 3, step 0.25. When absent: `1`. | بزرگی |
| `style` | `VfxStyle` |  | One of: ``, `clean`, `neon`, `retro`, `minimal`, `fantasy`, `pixel`. When absent: `""`. | سبک |
| `follow` | `boolean` |  | When absent: `false`. | همراه شیء حرکت کند |
| `outlive` | `boolean` |  |  |  |

Example:

```json
{"type":"vfx","effect":"slash","at":"first","toward":"second","color":"#bdf3ff"}
```

Related: [musicIntensity](#action-musicintensity), [feedback](#action-feedback), [remember](#action-remember), [undo](#action-undo), [sequence](#action-sequence), [tutorial](#action-tutorial).

### slowMotion
<a id="action-slowmotion"></a>

**Time runs slower for a while (real seconds): 0.3 is a third of the speed; 0 freezes the game for a moment, a "hit stop".**

In the editor: «زمان آهسته» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `amount` | `number` | yes | Editor range 0 to 1, step 0.05. | سرعت زمان |
| `seconds` | `number` | yes | Editor range 0.03 to 5, step 0.01. | چه مدت |

Example:

```json
{"type":"slowMotion","amount":0.3,"seconds":1}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake).

### gameSpeed
<a id="action-gamespeed"></a>

**The whole game runs `speed` times as fast (0.25–4) until this is done again or a scene starts: 2 for a "2x" button, 1 back to normal.** Everything the game counts in time speeds up: walkers and routes, timers (`every`, `eachEvery`, `wait`), glides, shots, animations, particles, lifetimes. Taps, swipes, words and a scene change's fade stay at real time; slow motion and hit stops work on top of it. A formula may give the speed: {"formula":"spd"}.

In the editor: «سرعت بازی» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `speed` | `Amount` | yes | Editor range 0.25 to 4, step 0.25. | چند برابر |

Example:

```json
{"type":"gameSpeed","speed":2}
```

Related: [every](#trigger-every), [eachEvery](#trigger-eachevery), [wait](#action-wait), [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake).

### vibrate
<a id="action-vibrate"></a>

**Buzzes the phone briefly.** Does nothing where there is no vibration motor.

In the editor: «لرزش گوشی» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `ms` | `number` | yes | Editor range 10 to 500, step 10. | چقدر طول بکشد |

Example:

```json
{"type":"vibrate","ms":60}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake).

### feedback
<a id="action-feedback"></a>

**A moment of play answered as one: sound, particles, shake, flash, camera punch, hit-stop and vibration together, in proportion, under the game's `meta.feedback` profile ("responsive" when the game has none).** Asked twice for the same moment on the same object within 0.1 s, it answers once.

In the editor: «حس لحظه (همه‌ی جلوه‌ها با هم)» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `event` | `'jump' \| 'land' \| 'dash' \| 'attack' \| 'hit' \| 'damage' \| 'collect' \| 'interact' \| 'destroy' \| 'death' \| 'victory'` | yes | One of: `jump`, `land`, `dash`, `attack`, `hit`, `damage`, `collect`, `interact`, `destroy`, `death`, `victory`. | چه لحظه‌ای |
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | روی کدام شیء |
| `strength` | `number` |  | Editor range 0.25 to 2, step 0.25. When absent: `1`. | شدت |
| `color` | `string` |  | Is a colour, "#rrggbb". When absent: `""`. | رنگ جرقه‌ها |

Example:

```json
{"type":"feedback","event":"collect","target":{"by":"id","id":"player"}}
```

Related: [musicIntensity](#action-musicintensity), [vfx](#action-vfx), [remember](#action-remember), [undo](#action-undo), [sequence](#action-sequence), [tutorial](#action-tutorial).

### setSound
<a id="action-setsound"></a>

**Turns all sound and music on or off for the rest of the session.**

In the editor: «روشن یا خاموش کردن صدا» (group «صدا و جلوه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `on` | `boolean` | yes |  | صدا روشن باشد |

Example:

```json
{"type":"setSound","on":false}
```

Related: [playSound](#action-playsound), [playMusic](#action-playmusic), [effect](#action-effect), [burst](#action-burst), [floatText](#action-floattext), [shake](#action-shake).

### setColor
<a id="action-setcolor"></a>

**Paints a shape or text in another colour, or tints a picture.**

In the editor: «عوض کردن رنگ» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ تازه |

Example:

```json
{"type":"setColor","target":{"by":"id","id":"player"},"color":"#ff5a5f"}
```

Related: [setImage](#action-setimage), [setText](#action-settext), [resize](#action-resize), [setOpacity](#action-setopacity), [flash](#action-flash), [layer](#action-layer).

### setImage
<a id="action-setimage"></a>

**Shows another picture: the id of an image asset.** Any animation stops.

In the editor: «عوض کردن عکس» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `asset` | `string` | yes | Is the id of an image asset. | عکس تازه |

Example:

```json
{"type":"setImage","target":{"by":"id","id":"player"},"asset":"hero"}
```

Related: [setColor](#action-setcolor), [setText](#action-settext), [resize](#action-resize), [setOpacity](#action-setopacity), [flash](#action-flash), [layer](#action-layer).

### setText
<a id="action-settext"></a>

**Changes what a text object says; {name} in it shows a value.**

In the editor: «عوض کردن متن» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `text` | `string` | yes | Is a line of text; {name} shows a value. | متن تازه |

Example:

```json
{"type":"setText","target":{"by":"id","id":"scoreText"},"text":"Best {best}"}
```

Related: [setColor](#action-setcolor), [setImage](#action-setimage), [resize](#action-resize), [setOpacity](#action-setopacity), [flash](#action-flash), [layer](#action-layer).

### resize
<a id="action-resize"></a>

**Changes an object's size, and so the room it takes up, keeping its middle where it is.**

In the editor: «عوض کردن اندازه» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `width` | `Amount` | yes |  | پهنای تازه |
| `height` | `Amount` | yes |  | بلندی تازه |

Example:

```json
{"type":"resize","target":{"by":"id","id":"player"},"width":160,"height":160}
```

Related: [setColor](#action-setcolor), [setImage](#action-setimage), [setText](#action-settext), [setOpacity](#action-setopacity), [flash](#action-flash), [layer](#action-layer).

### setOpacity
<a id="action-setopacity"></a>

**1 is solid, 0 invisible (but still there).**

In the editor: «عوض کردن پررنگی» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `opacity` | `Amount` | yes | Editor range 0 to 1, step 0.05. | پررنگی |

Example:

```json
{"type":"setOpacity","target":{"by":"id","id":"player"},"opacity":0.5}
```

Related: [setColor](#action-setcolor), [setImage](#action-setimage), [setText](#action-settext), [resize](#action-resize), [flash](#action-flash), [layer](#action-layer).

### flash
<a id="action-flash"></a>

**The object glows in a colour for a moment and fades back, as when it is hit.**

In the editor: «درخشیدن یک لحظه‌ای» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ |
| `seconds` | `number` | yes | Editor range 0.05 to 2, step 0.05. | چقدر طول بکشد |

Example:

```json
{"type":"flash","target":{"by":"id","id":"player"},"color":"#ffffff","seconds":0.25}
```

Related: [setColor](#action-setcolor), [setImage](#action-setimage), [setText](#action-settext), [resize](#action-resize), [setOpacity](#action-setopacity), [layer](#action-layer).

### layer
<a id="action-layer"></a>

**Draws an object in front of, or behind, everything else in its layer.**

In the editor: «جلو یا عقب بردن شیء» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `to` | `'front' \| 'back'` | yes | One of: `front`, `back`. | کجا |

Example:

```json
{"type":"layer","target":{"by":"id","id":"player"},"to":"front"}
```

Related: [setColor](#action-setcolor), [setImage](#action-setimage), [setText](#action-settext), [resize](#action-resize), [setOpacity](#action-setopacity), [flash](#action-flash).

### setLook
<a id="action-setlook"></a>

**Changes the colour treatment of the whole picture for the rest of the scene.**

In the editor: «عوض کردن حال و هوای تصویر» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `look` | `Look` | yes | One of: `none`, `warm`, `cold`, `gray`, `old`, `night`, `dream`, `vivid`. | چه حال و هوایی |

Example:

```json
{"type":"setLook","look":"gray"}
```

Related: [setColor](#action-setcolor), [setImage](#action-setimage), [setText](#action-settext), [resize](#action-resize), [setOpacity](#action-setopacity), [flash](#action-flash).

### setDarkness
<a id="action-setdarkness"></a>

**Makes the scene darker or lighter over `seconds`, for nightfall or a light switch.**

In the editor: «تاریک و روشن کردن صحنه» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `amount` | `number` | yes | Editor range 0 to 1, step 0.05. | چقدر تاریک |
| `seconds` | `number` | yes | Editor range 0 to 10, step 0.5. | در چند ثانیه |

Example:

```json
{"type":"setDarkness","amount":0.8,"seconds":2}
```

Related: [setColor](#action-setcolor), [setImage](#action-setimage), [setText](#action-settext), [resize](#action-resize), [setOpacity](#action-setopacity), [flash](#action-flash).

### showAd
<a id="action-showad"></a>

**Shows a full-screen ad, if ads are on.**

In the editor: «نمایش تبلیغ تمام‌صفحه» (group «تبلیغ»).

_No fields._

Example:

```json
{"type":"showAd"}
```

Related: [showRewardedAd](#action-showrewardedad).

### showRewardedAd
<a id="action-showrewardedad"></a>

**Offers a rewarded ad; the "reward" trigger fires if the player watches it through.**

In the editor: «پیشنهاد تبلیغ جایزه‌ای» (group «تبلیغ»).

_No fields._

Example:

```json
{"type":"showRewardedAd"}
```

Related: [showAd](#action-showad).

### setValue
<a id="action-setvalue"></a>

**Changes one of an object's own values.**

In the editor: «تغییر مقدار یک شیء» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `name` | `string` | yes | Is the name of one of an object's own values. | کدام مقدارش |
| `op` | `'set' \| 'add' \| 'subtract' \| 'multiply'` | yes | One of: `set`, `add`, `subtract`, `multiply`. | چه کار |
| `amount` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | چقدر |

Example:

```json
{"type":"setValue","target":{"by":"id","id":"player"},"name":"open","op":"set","amount":1}
```

Related: [shuffle](#action-shuffle), [swap](#action-swap), [settle](#action-settle), [slideAll](#action-slideall), [step](#action-step).

### shuffle
<a id="action-shuffle"></a>

**Makes the objects swap places among themselves at random, like shuffling cards on a table.**

In the editor: «بُر زدن جای اشیا» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | اشیای کدام گروه |

Example:

```json
{"type":"shuffle","target":{"by":"id","id":"player"}}
```

Related: [setValue](#action-setvalue), [swap](#action-swap), [settle](#action-settle), [slideAll](#action-slideall), [step](#action-step).

### swap
<a id="action-swap"></a>

**Makes two objects change places.** With `near`, only if they are side by side on the grid. With `match` of 2 or more, the swap happens only if it puts one of the two into a line of that many objects of its group sharing the value `matchBy`; otherwise both stay where they were.

In the editor: «جا عوض کردن دو شیء» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `other` | `Target` | yes | Is a Target: "first", "second", or a Ref. | با کدام شیء |
| `near` | `boolean` | yes |  | فقط اگر کنار هم‌اند |
| `match` | `number` |  | Editor range 0 to 6, step 1. When absent: `0`. | فقط اگر خطی به این درازا بسازد |
| `matchBy` | `string` |  | Is the name of one of an object's own values. When absent: `""`. Only used with some values of the other fields. | هم‌نوع یعنی این مقدارشان یکی باشد |

Example:

```json
{"type":"swap","target":{"by":"id","id":"player"},"other":{"by":"id","id":"player"},"near":true}
```

Related: [near](#trigger-near), [setValue](#action-setvalue), [shuffle](#action-shuffle), [settle](#action-settle), [slideAll](#action-slideall), [step](#action-step).

### settle
<a id="action-settle"></a>

**For a board of pieces that lost some: the pieces of the group drop down their columns to close the gaps, and each column is topped up with new pieces made from `prefabs`, picked at random.** The board is the area the group's objects cover in the scene as it was built.

In the editor: «پایین ریختن و پر کردن صفحه» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | مهره‌های کدام گروه |
| `prefabs` | `string[]` | yes | Is ids of the scene's prefabs. | مهره‌های تازه از این‌ها |

Example:

```json
{"type":"settle","target":{"by":"id","id":"player"},"prefabs":["bullet"]}
```

Related: [setValue](#action-setvalue), [shuffle](#action-shuffle), [swap](#action-swap), [slideAll](#action-slideall), [step](#action-step).

### slideAll
<a id="action-slideall"></a>

**Every piece of a group slides as far as it can in one direction across the board (the cells covered by the objects of `boardTag`).** Two pieces that meet with the same value of `mergeBy` become one, whose value goes up by one. If anything moved, a new piece made from `prefab` appears on a free cell. This is the move of the game 2048.

In the editor: «سُر دادن همه‌ی مهره‌ها به یک طرف» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Ref` | yes | Is one object or a group: {"by":"id","id":…} or {"by":"tag","tag":…}. | مهره‌های کدام گروه |
| `direction` | `'left' \| 'right' \| 'up' \| 'down'` | yes | One of: `left`, `right`, `up`, `down`. | به کدام طرف |
| `boardTag` | `string` | yes | Is the name of a group (tag). | گروه خانه‌های صفحه |
| `mergeBy` | `string` | yes | Is the name of one of an object's own values. | دو تا با این مقدارِ یکسان یکی شوند |
| `prefab` | `string` | yes | Is the id of one of the scene's prefabs. | مهره‌ی تازه |

Example:

```json
{"type":"slideAll","target":{"by":"tag","tag":"tile"},"direction":"left","boardTag":"board","mergeBy":"level","prefab":"bullet"}
```

Related: [setValue](#action-setvalue), [shuffle](#action-shuffle), [swap](#action-swap), [settle](#action-settle), [step](#action-step).

### step
<a id="action-step"></a>

**Moves an object one cell over, unless an object of `blockTag` is in the way or the cell is outside the world.** An object of `pushTag` in the way is pushed one cell on, if the cell beyond it is free.

In the editor: «یک خانه جابه‌جا شدن» (group «جورچین و منطق»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `direction` | `'left' \| 'right' \| 'up' \| 'down'` | yes | One of: `left`, `right`, `up`, `down`. | به کدام طرف |
| `blockTag` | `string` | yes | Is the name of a group (tag). | از این گروه رد نشود |
| `pushTag` | `string` | yes | Is the name of a group (tag). | این گروه را هل بدهد |

Example:

```json
{"type":"step","target":{"by":"id","id":"player"},"direction":"right","blockTag":"ground","pushTag":"enemy"}
```

Related: [setValue](#action-setvalue), [shuffle](#action-shuffle), [swap](#action-swap), [settle](#action-settle), [slideAll](#action-slideall).

### checkpoint
<a id="action-checkpoint"></a>

**Remembers where an object is now as the place it comes back to, like touching a checkpoint flag.** In a side-view game the hero often jumps or falls past a flag without touching it: give the rule an invisible zone as tall as the level at the flag (a `touch` with the zone, not the flag picture), and put the hero back on the ground there.

In the editor: «ثبت ایست بازرسی» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |

Example:

```json
{"type":"checkpoint","target":"first"}
```

Related: [touch](#trigger-touch), [respawn](#action-respawn), [moveTo](#action-moveto), [cast](#action-cast), [glide](#action-glide), [tween](#action-tween), [moveBy](#action-moveby).

### respawn
<a id="action-respawn"></a>

**Puts an object back at its last checkpoint (or where the scene placed it), standing still.**

In the editor: «برگشتن به ایست بازرسی» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |

Example:

```json
{"type":"respawn","target":"first"}
```

Related: [checkpoint](#action-checkpoint), [moveTo](#action-moveto), [cast](#action-cast), [glide](#action-glide), [tween](#action-tween), [moveBy](#action-moveby).

### moveTo
<a id="action-moveto"></a>

**Puts an object at a point at once: top-left (text anchor) coordinates.** Default runtime space uses world units or current HUD/view units for fixed objects; space:"design" maps a fixed endpoint through its responsive anchor/third-shift. Runtime repositioning persists on resize; scene restart restores declarations.

In the editor: «بردن شیء به یک نقطه» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `x` | `Amount` | yes |  | فاصله از چپ |
| `y` | `Amount` | yes |  | فاصله از بالا |
| `space` | `'runtime' \| 'design'` |  | One of: `runtime`, `design`. When absent: `"runtime"`. | فضای مختصات |

Example:

```json
{"type":"moveTo","target":{"by":"id","id":"player"},"x":0,"y":0}
```

Related: [checkpoint](#action-checkpoint), [respawn](#action-respawn), [cast](#action-cast), [glide](#action-glide), [tween](#action-tween), [moveBy](#action-moveby).

### cast
<a id="action-cast"></a>

**Explicit point/box path query, without moving or implicit damage.** Endpoint x/y is the region center. onHit runs a scene called-rule (first=mover, second=target) with hit contact data before the next ordinary rule pass.

In the editor: «بررسی مسیر ضربه» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `x` | `Amount` | yes |  | پایان مسیر از چپ (مرکز) |
| `y` | `Amount` | yes |  | پایان مسیر از بالا (مرکز) |
| `shape` | `'point'\|'box'` |  | One of: `point`, `box`. When absent: `"point"`. | ناحیه‌ی ضربه |
| `sweep` | `SweepSettings` | yes |  | برخورد و نتیجه‌ی مسیر |

Example:

```json
{"type":"cast","target":"first","x":500,"y":600,"shape":"point","sweep":{"hitTag":"enemy","pierce":true}}
```

Related: [checkpoint](#action-checkpoint), [respawn](#action-respawn), [moveTo](#action-moveto), [glide](#action-glide), [tween](#action-tween), [moveBy](#action-moveby).

### glide
<a id="action-glide"></a>

**Moves an object smoothly to a point; `ease` is how it speeds up and slows down (smooth if absent).** Coordinates default to runtime (world for world objects, current HUD/view for fixed). `space:"design"` maps fixed endpoints through responsive anchors/third-shift and preserves that layout after resize.

In the editor: «حرکت نرم به یک نقطه» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `x` | `Amount` | yes |  | فاصله از چپ |
| `y` | `Amount` | yes |  | فاصله از بالا |
| `seconds` | `Amount` | yes | Editor range 0.1 to 5, step 0.1. | چقدر طول بکشد |
| `ease` | `Ease` |  | One of: `smooth`, `linear`, `in`, `out`, `bounce`, `elastic`, `back`. When absent: `"smooth"`. | چطور حرکت کند |
| `sweep` | `SweepSettings` |  |  | برخورد پیوسته (اختیاری) |
| `space` | `'runtime' \| 'design'` |  | One of: `runtime`, `design`. When absent: `"runtime"`. | فضای مختصات |

Example:

```json
{"type":"glide","target":{"by":"id","id":"player"},"x":0,"y":0,"seconds":0.5}
```

Related: [checkpoint](#action-checkpoint), [respawn](#action-respawn), [moveTo](#action-moveto), [cast](#action-cast), [tween](#action-tween), [moveBy](#action-moveby).

### moveBy
<a id="action-moveby"></a>

**Moves an object by a distance from where it is now.**

In the editor: «جابه‌جا کردن شیء به یک اندازه» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `dx` | `Amount` | yes |  | چقدر به راست |
| `dy` | `Amount` | yes |  | چقدر به پایین |

Example:

```json
{"type":"moveBy","target":{"by":"id","id":"player"},"dx":100,"dy":0}
```

Related: [checkpoint](#action-checkpoint), [respawn](#action-respawn), [moveTo](#action-moveto), [cast](#action-cast), [glide](#action-glide), [tween](#action-tween).

### moveRandom
<a id="action-moverandom"></a>

**Moves an object to a random place on the screen.**

In the editor: «بردن شیء به جای تصادفی» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |

Example:

```json
{"type":"moveRandom","target":{"by":"id","id":"player"}}
```

Related: [checkpoint](#action-checkpoint), [respawn](#action-respawn), [moveTo](#action-moveto), [cast](#action-cast), [glide](#action-glide), [tween](#action-tween).

### push
<a id="action-push"></a>

**Gives a push: sets the speed of an object with a body, in pixels per second.**

In the editor: «هل دادن شیء» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `vx` | `Amount` | yes |  | سرعت افقی |
| `vy` | `Amount` | yes |  | سرعت عمودی |

Example:

```json
{"type":"push","target":{"by":"id","id":"player"},"vx":0,"vy":-600}
```

Related: [damage](#action-damage), [checkpoint](#action-checkpoint), [respawn](#action-respawn), [moveTo](#action-moveto), [cast](#action-cast), [glide](#action-glide), [tween](#action-tween).

### jump
<a id="action-jump"></a>

**Makes objects with the jumper behavior jump now, at their jump speed, whether on the ground or not.**

In the editor: «پراندن شیء» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |

Example:

```json
{"type":"jump","target":{"by":"id","id":"player"}}
```

Related: [checkpoint](#action-checkpoint), [respawn](#action-respawn), [moveTo](#action-moveto), [cast](#action-cast), [glide](#action-glide), [tween](#action-tween).

### turn
<a id="action-turn"></a>

**Turns an object to an angle, or by an angle, in degrees clockwise.**

In the editor: «چرخاندن شیء» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `op` | `'set' \| 'add'` | yes | One of: `set`, `add`. | چه کار |
| `degrees` | `Amount` | yes | Editor range -360 to 360, step 5. | زاویه |

Example:

```json
{"type":"turn","target":{"by":"id","id":"player"},"op":"add","degrees":90}
```

Related: [checkpoint](#action-checkpoint), [respawn](#action-respawn), [moveTo](#action-moveto), [cast](#action-cast), [glide](#action-glide), [tween](#action-tween).

### tween
<a id="action-tween"></a>

**Changes a number smoothly over `seconds`, to or by `amount`, with an easing: an object's x, y, width, height, angle, opacity or scale, one of its own values, or a game value.** Once, a few times or for ever, and there and back if wanted (`yoyo`).

In the editor: «تغییر نرم یک عدد» (group «حرکت دادن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `property` | `TweenProperty` | yes | One of: `x`, `y`, `width`, `height`, `angle`, `opacity`, `scale`, `value`, `variable`. | کدام عدد |
| `value` | `string` |  | Is the name of one of an object's own values. When absent: `""`. Only used with some values of the other fields. | کدام مقدارِ شیء |
| `variable` | `string` |  | Is the name of one of the game's number values (project.variables). When absent: `""`. Only used with some values of the other fields. | کدام مقدار بازی |
| `mode` | `'to' \| 'by'` | yes | One of: `to`, `by`. | چطور |
| `amount` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | عدد |
| `seconds` | `Amount` | yes | Editor range 0.1 to 10, step 0.1. | چقدر طول بکشد |
| `ease` | `Ease` |  | One of: `smooth`, `linear`, `in`, `out`, `bounce`, `elastic`, `back`. When absent: `"smooth"`. | چطور تغییر کند |
| `times` | `number` |  | When absent: `1`. | چند بار |
| `yoyo` | `boolean` |  | When absent: `false`. | رفت و برگشت |
| `label` | `string` |  | Is a line of text; {name} shows a value. When absent: `""`. | یک نام برای این تغییر |

Example:

```json
{"type":"tween","target":{"by":"id","id":"player"},"property":"angle","variable":"score","value":"","mode":"by","amount":360,"seconds":1,"ease":"smooth","times":1,"yoyo":false,"label":""}
```

Related: [tweenDone](#trigger-tweendone), [checkpoint](#action-checkpoint), [respawn](#action-respawn), [moveTo](#action-moveto), [cast](#action-cast), [glide](#action-glide), [moveBy](#action-moveby).

### setEffect
<a id="action-seteffect"></a>

**Changes a setting of a visual effect during play, on an object, a layer or the whole scene, at once or over `seconds`; the effect is put there if it was not.**

In the editor: «عوض کردن یک جلوه» (group «ظاهر»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `place` | `'object' \| EffectPlace` | yes | One of: `object`, `all`, `sky`, `world`, `screen`. | روی چه چیزی |
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. Only used with some values of the other fields. | کدام شیء |
| `kind` | `EffectKind` | yes | One of: `blur`, `motionBlur`, `adjust`, `hue`, `grayscale`, `tint`, `outline`, `glow`, `shadow`, `bevel`, `emboss`, `pixelate`, `ascii`, `dots`, `hatch`, `crt`, `film`, `glitch`, `split`, `bulge`, `noise`, `bloom`, `rays`, `reflection`, `clouds`. | کدام جلوه |
| `setting` | `string` | yes | Is one of the settings of the effect named by `kind`. | کدام تنظیمش |
| `amount` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. Only used with some values of the other fields. | عدد تازه |
| `color` | `string` |  | Is a colour, "#rrggbb". When absent: `"#ffffff"`. Only used with some values of the other fields. | رنگ تازه |
| `seconds` | `number` |  | When absent: `0`. Only used with some values of the other fields. | در چند ثانیه |

Example:

```json
{"type":"setEffect","place":"all","target":{"by":"id","id":"player"},"kind":"blur","setting":"strength","amount":10,"seconds":0.3}
```

Related: [setColor](#action-setcolor), [setImage](#action-setimage), [setText](#action-settext), [resize](#action-resize), [setOpacity](#action-setopacity), [flash](#action-flash).

### setBehavior
<a id="action-setbehavior"></a>

**Changes a number (or yes/no) setting of one of an object's behaviors during play, such as a hero's `steer` speed after an upgrade.** Only those objects change: they get their own copy of their behaviors.

In the editor: «تغییر تنظیم یک رفتار» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `behavior` | `string` | yes | Is a behavior type, such as "steer". | کدام رفتار |
| `setting` | `string` | yes | Is one of the number settings of the behavior named by `behavior`. | کدام تنظیمش |
| `op` | `'set' \| 'add' \| 'multiply'` | yes | One of: `set`, `add`, `multiply`. | چه کار |
| `amount` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | چقدر |
| `group` | `string` |  |  |  |

Example:

```json
{"type":"setBehavior","target":{"by":"id","id":"player"},"behavior":"steer","setting":"speed","op":"multiply","amount":1.1}
```

Related: [steer](#behavior-steer), [destroy](#action-destroy), [spawn](#action-spawn), [shoot](#action-shoot), [show](#action-show), [hide](#action-hide), [damage](#action-damage).

### remember
<a id="action-remember"></a>

**Remembers the game as it is now, as one step `undo` can go back to: do it just before a move changes anything.** Kept: every value, text value and list that is not saved on the device (a best score stays), and, of the objects in `groups`, each one's place, shown or hidden, own values and frame. A new scene starts with nothing remembered.

In the editor: «به خاطر سپردن برای برگشت» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `groups` | `string[]` |  |  |  |
| `keep` | `number` |  |  |  |
| `count` | `string` |  | Is the name of one of the game's number values (project.variables). | تعداد قدم‌ها در این مقدار |

Example:

```json
{"type":"remember","groups":["stone","key"],"count":"undos"}
```

Related: [undo](#action-undo), [musicIntensity](#action-musicintensity), [vfx](#action-vfx), [feedback](#action-feedback), [sequence](#action-sequence), [tutorial](#action-tutorial).

### undo
<a id="action-undo"></a>

**Goes back one step remembered by `remember` (nothing if there is none), or with `clear` forgets them all (a restart).** The values, lists and objects are put back in that moment; the moves counter is a value too, so it goes back with them.

In the editor: «برگشت یک قدم» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `clear` | `boolean` |  |  | همه را فراموش کن |
| `count` | `string` |  | Is the name of one of the game's number values (project.variables). | تعداد قدم‌ها در این مقدار |

Example:

```json
{"type":"undo","count":"undos"}
```

Related: [remember](#action-remember), [musicIntensity](#action-musicintensity), [vfx](#action-vfx), [feedback](#action-feedback), [sequence](#action-sequence), [tutorial](#action-tutorial).

### openScreen
<a id="action-openscreen"></a>

**Shows every object of a screen over the game (the objects with that `screen`): a level-up choice, a shop during play.** With `pause` (true when left out), the game waits behind it; taps still act. "pause": false keeps it running.

In the editor: «باز کردن یک صفحه روی بازی» (group «صحنه و جریان بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `screen` | `string` | yes | Is the name of a screen over the game (objects with that `screen`). | کدام صفحه |
| `pause` | `boolean` |  | When absent: `true`. | بازی پشتش بایستد |

Example:

```json
{"type":"openScreen","screen":"levelup","pause":true}
```

Related: [pause](#action-pause), [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send).

### closeScreen
<a id="action-closescreen"></a>

**Hides a screen over the game again; a game paused for it goes on.**

In the editor: «بستن یک صفحه‌ی روی بازی» (group «صحنه و جریان بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `screen` | `string` | yes | Is the name of a screen over the game (objects with that `screen`). | کدام صفحه |

Example:

```json
{"type":"closeScreen","screen":"levelup"}
```

Related: [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send).

### kick
<a id="action-kick"></a>

**Adds to an object's speed (where "push" replaces it), in pixels per second: a kick, a gust, a shove.**

In the editor: «ضربه زدن به شیء» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `vx` | `Amount` | yes |  | به راست |
| `vy` | `Amount` | yes |  | به پایین |

Example:

```json
{"type":"kick","target":{"by":"id","id":"player"},"vx":300,"vy":-300}
```

Related: [spin](#action-spin), [blast](#action-blast), [cut](#action-cut), [setPhysics](#action-setphysics).

### spin
<a id="action-spin"></a>

**Sets how fast an object with real physics turns, in degrees per second; negative turns the other way.**

In the editor: «چرخاندن با فیزیک» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `speed` | `Amount` | yes | Editor range -1440 to 1440, step 10. | سرعت چرخش |

Example:

```json
{"type":"spin","target":{"by":"id","id":"player"},"speed":360}
```

Related: [particles](#behavior-particles), [kick](#action-kick), [blast](#action-blast), [cut](#action-cut), [setPhysics](#action-setphysics).

### cut
<a id="action-cut"></a>

**Cuts every joint of an object, as if the rope were cut or the bolt came out.**

In the editor: «بریدن اتصال» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |

Example:

```json
{"type":"cut","target":{"by":"id","id":"player"}}
```

Related: [kick](#action-kick), [spin](#action-spin), [blast](#action-blast), [setPhysics](#action-setphysics).

### setPhysics
<a id="action-setphysics"></a>

**Makes an object with real physics fall and tumble (moving) or hold firm where it is (still): a bridge giving way, a crate frozen in place.**

In the editor: «ثابت کردن یا رها کردن» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `kind` | `'moving' \| 'still'` | yes | One of: `moving`, `still`. | چه شود |

Example:

```json
{"type":"setPhysics","target":{"by":"id","id":"player"},"kind":"moving"}
```

Related: [kick](#action-kick), [spin](#action-spin), [blast](#action-blast), [cut](#action-cut).

### resetVariables
<a id="action-resetvariables"></a>

**Puts every variable that is not saved back to its starting value.**

In the editor: «همه‌ی مقدارها از نو» (group «امتیاز و مقدارها»).

_No fields._

Example:

```json
{"type":"resetVariables"}
```

Related: [setVariable](#action-setvariable), [setTextVariable](#action-settextvariable), [recordScore](#action-recordscore), [achieve](#action-achieve).

### recordScore
<a id="action-recordscore"></a>

**Puts a variable's value on the device's list of best scores.** Variables named top1, top2 and top3 show the list.

In the editor: «ثبت در جدول امتیاز» (group «امتیاز و مقدارها»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `variable` | `string` | yes | Is the name of one of the game's number values (project.variables). | کدام مقدار |

Example:

```json
{"type":"recordScore","variable":"score"}
```

Related: [setVariable](#action-setvariable), [setTextVariable](#action-settextvariable), [resetVariables](#action-resetvariables), [achieve](#action-achieve).

### achieve
<a id="action-achieve"></a>

**Unlocks an achievement: a gold banner says so the first time, and it stays unlocked on the device.**

In the editor: «دستاورد» (group «امتیاز و مقدارها»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is a line of text; {name} shows a value. | نام دستاورد |

Example:

```json
{"type":"achieve","name":"First win"}
```

Related: [setVariable](#action-setvariable), [setTextVariable](#action-settextvariable), [resetVariables](#action-resetvariables), [recordScore](#action-recordscore).

### destroy
<a id="action-destroy"></a>

**Removes objects from the game for good: a coin picked up, a shot that hit.**

In the editor: «حذف شیء» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |

Example:

```json
{"type":"destroy","target":"second"}
```

Related: [spawn](#action-spawn), [shoot](#action-shoot), [show](#action-show), [hide](#action-hide), [damage](#action-damage), [setBehavior](#action-setbehavior).

### show
<a id="action-show"></a>

**Shows objects that were hidden; they touch things again.**

In the editor: «نشان دادن شیء» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |

Example:

```json
{"type":"show","target":{"by":"id","id":"player"}}
```

Related: [destroy](#action-destroy), [spawn](#action-spawn), [shoot](#action-shoot), [hide](#action-hide), [damage](#action-damage), [setBehavior](#action-setbehavior).

### hide
<a id="action-hide"></a>

**Hides objects: not drawn, and touches nothing until it is shown; its values, timers and group stay (rules still read and set them).**

In the editor: «پنهان کردن شیء» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |

Example:

```json
{"type":"hide","target":{"by":"id","id":"player"}}
```

Related: [destroy](#action-destroy), [spawn](#action-spawn), [shoot](#action-shoot), [show](#action-show), [damage](#action-damage), [setBehavior](#action-setbehavior).

### damage
<a id="action-damage"></a>

**Takes hits off an object that has health.** With `push`, the object is also knocked away from the other object of the rule at that speed.

In the editor: «کم کردن جان شیء» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `target` | `Target` | yes | Is a Target: "first", "second", or a Ref. | کدام شیء |
| `amount` | `Amount` | yes |  | چقدر |
| `push` | `number` |  | Editor range 0 to 1500, step 50. When absent: `0`. | پس زدن |

Example:

```json
{"type":"damage","target":{"by":"id","id":"player"},"amount":1}
```

Related: [push](#action-push), [destroy](#action-destroy), [spawn](#action-spawn), [shoot](#action-shoot), [show](#action-show), [hide](#action-hide), [setBehavior](#action-setbehavior).

### shoot
<a id="action-shoot"></a>

**Fires copies of a prefab from an object. single: one, toward `direction` (degrees: -90 up, 90 down, 0 right). spread: `count` fanned over `spread` degrees. ring: `count` all the way round. aimed: like spread, but at the nearest object of `aimTag`.** The prefab's picture should point up; it is turned to fly the way it goes. Aimed only, for towers: `range` (pixels between centres) fires only at an object that near, and not at all when none is; `aimAt` "first" picks, of those, the one farthest along its `route` (nearest the end of the road), "last" the one least far, "nearest" (default) the nearest.

In the editor: «شلیک با الگو» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `from` | `Target` | yes | Is a Target: "first", "second", or a Ref. | از کدام شیء |
| `prefab` | `string` | yes | Is the id of one of the scene's prefabs. | چه چیزی |
| `pattern` | `'single' \| 'spread' \| 'ring' \| 'aimed'` | yes | One of: `single`, `spread`, `ring`, `aimed`. | الگو |
| `count` | `Amount` | yes | Editor range 1 to 24, step 1. Only used with some values of the other fields. | چند تا |
| `direction` | `Amount` | yes | Editor range -180 to 180, step 5. Only used with some values of the other fields. | به کدام طرف |
| `spread` | `Amount` | yes | Editor range 5 to 180, step 5. Only used with some values of the other fields. | باز شدن بادبزن |
| `speed` | `Amount` | yes | Editor range 100 to 2000, step 20. | سرعت |
| `aimTag` | `string` |  | Is the name of a group (tag). When absent: `""`. Only used with some values of the other fields. | هدف از این گروه |
| `range` | `Amount` |  | Only used with some values of the other fields. | برد (اختیاری) |
| `aimAt` | `'nearest' \| 'first' \| 'last'` |  | One of: `nearest`, `first`, `last`. When absent: `"nearest"`. Only used with some values of the other fields. | کدام هدف |

Example:

```json
{"type":"shoot","from":{"by":"id","id":"tower"},"prefab":"arrow","pattern":"aimed","count":1,"direction":0,"spread":10,"speed":600,"aimTag":"foe","range":220,"aimAt":"first"}
```

Related: [route](#behavior-route), [destroy](#action-destroy), [spawn](#action-spawn), [show](#action-show), [hide](#action-hide), [damage](#action-damage), [setBehavior](#action-setbehavior).

### nextScene
<a id="action-nextscene"></a>

**Goes to the scene after this one in the game's list of scenes; after the last, to the first.**

In the editor: «رفتن به صحنه‌ی بعد» (group «صحنه و جریان بازی»).

_No fields._

Example:

```json
{"type":"nextScene"}
```

Related: [goToScene](#action-gotoscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send), [wait](#action-wait).

### restartScene
<a id="action-restartscene"></a>

**Starts this scene again from the beginning.** The game's values keep what they have (resetVariables puts them back).

In the editor: «شروع دوباره‌ی همین صحنه» (group «صحنه و جریان بازی»).

_No fields._

Example:

```json
{"type":"restartScene"}
```

Related: [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send), [wait](#action-wait).

### saveGame
<a id="action-savegame"></a>

**Keeps the player's progress on the device: the scene they are in and every value.**

In the editor: «ذخیره‌ی بازی» (group «صحنه و جریان بازی»).

_No fields._

Example:

```json
{"type":"saveGame"}
```

Related: [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [loadGame](#action-loadgame), [send](#action-send), [wait](#action-wait).

### send
<a id="action-send"></a>

**Sends a message to the rules of the scene that wait for it (trigger `message`).**

In the editor: «فرستادن پیام» (group «صحنه و جریان بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of a message (action send ↔ trigger message). | کدام پیام |

Example:

```json
{"type":"send","name":"باخت"}
```

Related: [message](#trigger-message), [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [wait](#action-wait).

### pause
<a id="action-pause"></a>

**Freezes the game.** Only taps still act, so a rule can resume it.

In the editor: «مکث بازی» (group «صحنه و جریان بازی»).

_No fields._

Example:

```json
{"type":"pause"}
```

Related: [openScreen](#action-openscreen), [resume](#action-resume), [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send).

### resume
<a id="action-resume"></a>

**Lets the game go on after `pause`.**

In the editor: «ادامه‌ی بازی بعد از مکث» (group «صحنه و جریان بازی»).

_No fields._

Example:

```json
{"type":"resume"}
```

Related: [pause](#action-pause), [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send).

### setGravity
<a id="action-setgravity"></a>

**Changes the pull of gravity for the rest of the scene; a negative number makes things fall upward.**

In the editor: «تغییر جاذبه» (group «صحنه و جریان بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `amount` | `Amount` | yes |  | جاذبه |

Example:

```json
{"type":"setGravity","amount":-2400}
```

Related: [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send).

### zoom
<a id="action-zoom"></a>

**Zooms the camera smoothly: 2 shows everything twice as big, 0.5 shows twice as much of the world.**

In the editor: «نزدیک و دور کردن دوربین» (group «صحنه و جریان بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `amount` | `number` | yes | Editor range 0.25 to 4, step 0.05. | چقدر نزدیک |
| `seconds` | `number` | yes | Editor range 0 to 3, step 0.1. | چقدر طول بکشد |

Example:

```json
{"type":"zoom","amount":1.5,"seconds":0.5}
```

Related: [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send).

### setVariable
<a id="action-setvariable"></a>

**Changes one of the game's number values: set, add, subtract, multiply or divide; "max" keeps the larger of the old value and the amount (a best score).** Dividing by zero changes nothing.

In the editor: «تغییر یک مقدار» (group «امتیاز و مقدارها»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of one of the game's number values (project.variables). | کدام مقدار |
| `op` | `'set' \| 'add' \| 'subtract' \| 'max' \| 'multiply' \| 'divide'` | yes | One of: `set`, `add`, `subtract`, `max`, `multiply`, `divide`. | چه کار |
| `amount` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | چقدر |

Example:

```json
{"type":"setVariable","name":"score","op":"add","amount":1}
```

Related: [setTextVariable](#action-settextvariable), [resetVariables](#action-resetvariables), [recordScore](#action-recordscore), [achieve](#action-achieve).

### setTextVariable
<a id="action-settextvariable"></a>

**Sets a text value to a text, kept as written: {names} in it are NOT filled in here.** To show values, put {name} in the text object itself (a visual text "{mins}:{tens}{ones}" shows the three numbers as they are now).

In the editor: «تغییر مقدار متنی» (group «امتیاز و مقدارها»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of one of the game's text values (project.textVariables). | کدام مقدار متنی |
| `text` | `string` | yes | Is a line of text; {name} shows a value. | چه متنی |

Example:

```json
{"type":"setTextVariable","name":"playerName","text":"Open the gate"}
```

Related: [setVariable](#action-setvariable), [resetVariables](#action-resetvariables), [recordScore](#action-recordscore), [achieve](#action-achieve).

### spawn
<a id="action-spawn"></a>

**Creates a prefab at the position of another object: its centre on that object's centre (a prefab 88 wide made at an object 100 wide at x 2200 gets x 2206).** With `ahead`, it appears just in front of the object, on the side it faces, and faces the same way: a sword's swing, a shot.

In the editor: «ساختن یک شیء» (group «اشیا»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `prefab` | `string` | yes | Is the id of one of the scene's prefabs. | چه چیزی |
| `at` | `Place` | yes | Is a Place: a Target, "tap" (where the screen was touched) or "offscreen". | کجا |
| `ahead` | `boolean` |  | When absent: `false`. Only used with some values of the other fields. | جلوی آن، به طرفی که نگاه می‌کند |
| `count` | `Amount` |  | When absent: `1`. | چند تا |
| `limit` | `number` |  | When absent: `0`. | حداکثر چند تا از آن با هم |
| `margin` | `number` |  | With "inView" or "inScene": how far in from the edges (px). When absent: `0`. Only used with some values of the other fields. | فاصله از لبه‌ها |
| `maxAlive` | `number` |  | At most this many alive (and shown) at once of `countTags` (default: the prefab's groups), counting what other spawners and spawns made earlier in the same frame; more are not made (B1). | حداکثر چند تا زنده با هم |
| `countTags` | `string[]` |  |  |  |
| `awayFrom` | `string` |  | At least `minDistance` px (edge to edge) from every object of the group `awayFrom` (the player). Is the name of a group (tag). | دور از گروه |
| `minDistance` | `number` |  | Only used with some values of the other fields. | دست‌کم چند پیکسل دور از آن گروه |
| `apart` | `number` |  | At least this far (edge to edge, px) from every object sharing a group with the prefab. | فاصله از هم‌گروه‌هایش |
| `maxNearby` | `number` |  | At most `maxNearby` of its own kind with their middles within `nearbyRadius` px (300) of its middle. | حداکثر چند هم‌گروه در اطراف |
| `nearbyRadius` | `number` |  | When absent: `300`. Only used with some values of the other fields. | اطراف یعنی تا چند پیکسل |
| `clearOf` | `string` |  | Never overlapping any object of this group (walls, water), even with ifNoRoom "anyway". Is the name of a group (tag). | روی این گروه ساخته نشود |
| `tries` | `number` |  | Places tried before giving up (1–50, default 12). When absent: `12`. | چند جا را امتحان کند |
| `ifNoRoom` | `'skip' \| 'anyway'` |  | When no place passes: "skip" (default: nothing is made, and the lab says why) or "anyway" (the try breaking the fewest of minDistance/apart/maxNearby; never past maxAlive, never inside clearOf). One of: `skip`, `anyway`. When absent: `"skip"`. | اگر جایی پیدا نشد |
| `scatter` | `number` |  | Each try moves the place up to this many px from where it would be. | پخش کردن |

Example:

```json
{"type":"spawn","prefab":"bullet","at":{"by":"id","id":"player"}}
```

Related: [destroy](#action-destroy), [shoot](#action-shoot), [show](#action-show), [hide](#action-hide), [damage](#action-damage), [setBehavior](#action-setbehavior).

### goToScene
<a id="action-gotoscene"></a>

**With `arriveAt`, a door into a room: in the new scene, the objects of group `bring` (the player, "بازیکن", if empty) are put at the first object of group `arriveAt`, standing on its bottom edge.**

In the editor: «رفتن به صحنه‌ی دیگر» (group «صحنه و جریان بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `scene` | `string` | yes | Is the id of a scene. | کدام صحنه |
| `arriveAt` | `string` |  | Is the name of a group (tag). When absent: `""`. | کنار کدام در برسد |
| `bring` | `string` |  | Is the name of a group (tag). When absent: `""`. Only used with some values of the other fields. | چه کسی آن‌جا ظاهر شود |

Example:

```json
{"type":"goToScene","scene":"level-1"}
```

Related: [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send), [wait](#action-wait).

### loadGame
<a id="action-loadgame"></a>

**Goes back to the saved progress, if there is any; otherwise goes to `scene`, as for a new game.**

In the editor: «ادامه‌ی بازی ذخیره‌شده» (group «صحنه و جریان بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `scene` | `string` | yes | Is the id of a scene. | اگر چیزی ذخیره نشده، برو به |

Example:

```json
{"type":"loadGame","scene":"level-1"}
```

Related: [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [send](#action-send), [wait](#action-wait).

### blast
<a id="action-blast"></a>

**Throws every object with physics within `radius` of a place away from it, harder the closer it is, like a bomb.**

In the editor: «انفجار» (group «فیزیک واقعی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `at` | `Target` | yes | Is a Target: "first", "second", or a Ref. | از کجا |
| `strength` | `number` | yes | Editor range 100 to 5000, step 50. | قدرت |
| `radius` | `number` | yes | Editor range 50 to 1200, step 10. | تا چه فاصله‌ای |

Example:

```json
{"type":"blast","at":{"by":"id","id":"player"},"strength":1500,"radius":300}
```

Related: [kick](#action-kick), [spin](#action-spin), [cut](#action-cut), [setPhysics](#action-setphysics).

### give
<a id="action-give"></a>

**Puts things into the player's bag (adds to the item's count).** With `from`, their picture flies from that object into its place in the bag.

In the editor: «دادن وسیله به کوله‌پشتی» (group «کوله‌پشتی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `item` | `string` | yes | Is the name of a value that is a thing the player carries (variable with `item`). | کدام وسیله |
| `amount` | `number` | yes |  | چند تا |
| `from` | `Target` |  | Is a Target, or nothing. | عکسش از کجا پرواز کند |

Example:

```json
{"type":"give","item":"key","amount":1,"from":"second"}
```

Related: [take](#action-take).

### take
<a id="action-take"></a>

**Takes things out of the player's bag; never fewer than none are left.**

In the editor: «برداشتن وسیله از کوله‌پشتی» (group «کوله‌پشتی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `item` | `string` | yes | Is the name of a value that is a thing the player carries (variable with `item`). | کدام وسیله |
| `amount` | `number` | yes |  | چند تا |

Example:

```json
{"type":"take","item":"key","amount":1}
```

Related: [give](#action-give).

### say
<a id="action-say"></a>

**A character speaks: a box at the bottom of the screen with their name and the words appearing letter by letter.** The game waits until the player taps; the actions after it run then, so several in a row are a conversation.

In the editor: «حرف زدن (گفت‌وگو)» (group «گفت‌وگو»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `speaker` | `string` | yes | Is a line of text; {name} shows a value. | چه کسی می‌گوید |
| `text` | `string` | yes | Is a line of text; {name} shows a value. | چه می‌گوید |
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ نام و قاب |

Example:

```json
{"type":"say","speaker":"Knight","text":"Hello!","color":"#ffd23f"}
```


### wait
<a id="action-wait"></a>

**Pauses this rule: the actions after it run `seconds` later.** `first` and `second` still mean the same objects then (in an `eachEvery` rule, the same one of the group); if one was destroyed meanwhile, the actions on it do nothing. Only the actions after it in the same list wait: the rule's sub-rules, and the rules after it, run at once.

In the editor: «کمی صبر کن» (group «صحنه و جریان بازی»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `seconds` | `Amount` | yes |  | چند ثانیه |

Example:

```json
{"type":"wait","seconds":1}
```

Related: [gameSpeed](#action-gamespeed), [eachEvery](#trigger-eachevery), [goToScene](#action-gotoscene), [nextScene](#action-nextscene), [restartScene](#action-restartscene), [saveGame](#action-savegame), [loadGame](#action-loadgame), [send](#action-send).

### call
<a id="action-call"></a>

**Runs a function now: the rule with the trigger `called` of that name, its inputs given `a1`–`a3`.**

In the editor: «اجرای تابع» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes | Is the name of a function (trigger called) or a question (trigger asked). | کدام تابع |
| `a1` | `Amount` |  | Is an Amount: a number, {"variable":…}, {"formula":…}, …. When absent: `0`. | برای ورودی اول |
| `a2` | `Amount` |  | Is an Amount: a number, {"variable":…}, {"formula":…}, …. When absent: `0`. | برای ورودی دوم |
| `a3` | `Amount` |  | Is an Amount: a number, {"variable":…}, {"formula":…}, …. When absent: `0`. | برای ورودی سوم |

Example:

```json
{"type":"call","name":"reset"}
```

Related: [called](#trigger-called), [repeat](#action-repeat), [listAdd](#action-listadd), [listRemove](#action-listremove), [listGet](#action-listget), [listSet](#action-listset), [listCount](#action-listcount).

### listAdd
<a id="action-listadd"></a>

**Puts a number (`value`) or, in a list of text, a text (`text`) at the end or the start of a list.**

In the editor: «گذاشتن در فهرست» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `list` | `string` | yes | Is the name of one of the game's lists. | کدام فهرست |
| `value` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | چه عددی (فهرست عددی) |
| `text` | `string` | yes | Is a line of text; {name} shows a value. | چه متنی (فهرست متنی) |
| `at` | `'end' \| 'start'` |  | One of: `end`, `start`. When absent: `"end"`. | کجای فهرست |

Example:

```json
{"type":"listAdd","list":"names","value":0,"text":"Cleo","at":"end"}
```

Related: [value](#trigger-value), [call](#action-call), [repeat](#action-repeat), [listRemove](#action-listremove), [listGet](#action-listget), [listSet](#action-listset), [listCount](#action-listcount).

### listRemove
<a id="action-listremove"></a>

**Takes the first, the last, item number `at`, or every item out of a list.**

In the editor: «برداشتن از فهرست» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `list` | `string` | yes | Is the name of one of the game's lists. | کدام فهرست |
| `which` | `'first' \| 'last' \| 'at' \| 'all'` | yes | One of: `first`, `last`, `at`, `all`. | کدام |
| `at` | `Amount` |  | Is an Amount: a number, {"variable":…}, {"formula":…}, …. When absent: `1`. Only used with some values of the other fields. | شماره‌ی چندم |

Example:

```json
{"type":"listRemove","list":"deck","which":"first","at":1}
```

Related: [call](#action-call), [repeat](#action-repeat), [listAdd](#action-listadd), [listGet](#action-listget), [listSet](#action-listset), [listCount](#action-listcount).

### listGet
<a id="action-listget"></a>

**Puts item number `at` of a list (counted from 1) into a value; an item that is not there gives 0 or empty text.**

In the editor: «خواندن از فهرست» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `list` | `string` | yes | Is the name of one of the game's lists. | کدام فهرست |
| `at` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | شماره‌ی چندم |
| `into` | `string` | yes | Is the name of one of the game's values, of numbers or of text. | در کدام مقدار بگذارد |

Example:

```json
{"type":"listGet","list":"deck","at":1,"into":"score"}
```

Related: [call](#action-call), [repeat](#action-repeat), [listAdd](#action-listadd), [listRemove](#action-listremove), [listSet](#action-listset), [listCount](#action-listcount).

### listCount
<a id="action-listcount"></a>

**Puts how many items a list has into a number value.**

In the editor: «شمردن فهرست» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `list` | `string` | yes | Is the name of one of the game's lists. | کدام فهرست |
| `into` | `string` | yes | Is the name of one of the game's number values (project.variables). | در کدام مقدار |

Example:

```json
{"type":"listCount","list":"deck","into":"score"}
```

Related: [call](#action-call), [repeat](#action-repeat), [listAdd](#action-listadd), [listRemove](#action-listremove), [listGet](#action-listget), [listSet](#action-listset).

### forEach
<a id="action-foreach"></a>

**For each item of a list in turn, puts it into `into` and runs a function (`name`, a rule with the trigger `called`).**

In the editor: «برای هر چیزِ فهرست» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `list` | `string` | yes | Is the name of one of the game's lists. | کدام فهرست |
| `into` | `string` | yes | Is the name of one of the game's values, of numbers or of text. | در کدام مقدار بگذارد |
| `name` | `string` | yes | Is the name of a function (trigger called) or a question (trigger asked). | کدام تابع را اجرا کند |

Example:

```json
{"type":"forEach","list":"deck","into":"score","name":"reset"}
```

Related: [called](#trigger-called), [call](#action-call), [repeat](#action-repeat), [listAdd](#action-listadd), [listRemove](#action-listremove), [listGet](#action-listget), [listSet](#action-listset).

### listSet
<a id="action-listset"></a>

**Puts a number or a text in place of item `at` (gap 7 of Night Survivors).**

In the editor: «عوض کردن یک چیزِ فهرست» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `list` | `string` | yes | Is the name of one of the game's lists. | کدام فهرست |
| `at` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | شماره‌ی چندم |
| `value` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | چه عددی (فهرست عددی) |
| `text` | `string` | yes | Is a line of text; {name} shows a value. | چه متنی (فهرست متنی) |

Example:

```json
{"type":"listSet","list":"deck","at":2,"value":7,"text":""}
```

Related: [call](#action-call), [repeat](#action-repeat), [listAdd](#action-listadd), [listRemove](#action-listremove), [listGet](#action-listget), [listCount](#action-listcount).

### listShuffle
<a id="action-listshuffle"></a>

**Puts a list's items in a random order (gap 6): its first few are then a few different ones at random.**

In the editor: «بُر زدن فهرست» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `list` | `string` | yes | Is the name of one of the game's lists. | کدام فهرست |

Example:

```json
{"type":"listShuffle","list":"deck"}
```

Related: [call](#action-call), [repeat](#action-repeat), [listAdd](#action-listadd), [listRemove](#action-listremove), [listGet](#action-listget), [listSet](#action-listset).

### repeat
<a id="action-repeat"></a>

**Runs a function `times` times, the round's number (from 1) put into `into` first (gap 6): a loop.**

In the editor: «چند بار اجرای تابع» (group «تابع و فهرست خودت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `times` | `Amount` | yes | Is an Amount: a number, {"variable":…}, {"formula":…}, …. | چند بار |
| `into` | `string` | yes | Is the name of one of the game's number values (project.variables). | شماره‌ی دور را در کدام مقدار بگذارد |
| `name` | `string` | yes | Is the name of a function (trigger called) or a question (trigger asked). | کدام تابع را اجرا کند |

Example:

```json
{"type":"repeat","times":3,"into":"score","name":"reset"}
```

Related: [call](#action-call), [listAdd](#action-listadd), [listRemove](#action-listremove), [listGet](#action-listget), [listSet](#action-listset), [listCount](#action-listcount).

### sequence
<a id="action-sequence"></a>

**Starts, restarts or stops one of the scene's sequences.** Starting one that runs does what its `again` says (default: nothing). Its steps act on the objects of the rule that started it ("first", "second").

In the editor: «شروع یا توقف یک دنباله» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes |  | کدام دنباله |
| `op` | `'start' \| 'restart' \| 'stop'` | yes | One of: `start`, `restart`, `stop`. | چه کار |

Example:

```json
{"type":"sequence","name":"boss-intro","op":"start"}
```

Related: [musicIntensity](#action-musicintensity), [vfx](#action-vfx), [feedback](#action-feedback), [remember](#action-remember), [undo](#action-undo), [tutorial](#action-tutorial).

### tutorial
<a id="action-tutorial"></a>

**Starts a tutorial of the scene (not if this player already finished or skipped it), replays it even so, skips it while it shows (its `finish` still runs), or forgets that it was seen (it shows again on the next play).**

In the editor: «آموزش: شروع، دوباره، رد کردن» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `name` | `string` | yes |  | کدام آموزش |
| `op` | `'start' \| 'replay' \| 'skip' \| 'forget'` | yes | One of: `start`, `replay`, `skip`, `forget`. | چه کار |

Example:

```json
{"type":"tutorial","name":"basics","op":"replay"}
```

Related: [musicIntensity](#action-musicintensity), [vfx](#action-vfx), [feedback](#action-feedback), [remember](#action-remember), [undo](#action-undo), [sequence](#action-sequence).

## Behaviors

An object's `behaviors`: what it does by itself while the game runs. Every behavior may have `onlyIn` (works only while the object's value `state` is one of those numbers).

### jumper
<a id="behavior-jumper"></a>

**Jumps.** Needs a body, or it would never come down.

In the editor: «پرش» (group «کنترل با انگشت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `jumpSpeed` | `number` | yes | Editor range 300 to 2000, step 10. | قدرت پرش |
| `maxJumps` | `number` | yes | 1 for a single jump, 2 to allow a double jump. Editor range 1 to 3, step 1. | تعداد پرش پشت‌سرهم |
| `on` | `'tap' \| 'button' \| 'none'` | yes | tap: any touch on the screen. button: a touch on an object of `buttonTag`. none: only a rule makes it jump. One of: `tap`, `button`, `none`. | چطور بپرد |
| `buttonTag` | `string` | yes | Is the name of a group (tag). Only used with some values of the other fields. | گروه دکمه‌ی پرش |
| `variable` | `boolean` |  | Letting go early cuts the jump short, so a quick touch is a hop and a held one a full jump. When absent: `false`. Only used with some values of the other fields. | با نگه داشتن، بلندتر بپرد |
| `feel` | `'classic' \| 'pro'` |  | How the jump's arc feels (2026-11-30). "classic" (or left out): one pull all the way. "pro", as in the best platform games: it hangs for a moment at the top (half the pull near the peak), falls faster than it rose, and never falls faster than a top speed; a jump is easier to aim and feels lighter and surer. One of: `classic`, `pro`. When absent: `"classic"`. | حس پرش |
| `coyote` | `number` |  | Seconds after walking off an edge in which a jump still works ("coyote time"). Absent: 0.1. Editor range 0 to 0.3, step 0.01. When absent: `0.1`. | مهلت پرش بعد از لبه |
| `buffer` | `number` |  | Seconds a jump press is remembered before landing, so an early press still jumps ("jump buffer"). Absent: 0.12. Editor range 0 to 0.3, step 0.01. When absent: `0.12`. | یادآوری فشار زودهنگام |
| `cut` | `number` |  | With `variable`: the share of upward speed kept when the press ends early (0.3 short hop … 0.8 barely cut). Absent: 0.45. Editor range 0.2 to 1, step 0.05. When absent: `0.45`. Only used with some values of the other fields. | کوتاه شدن پرش با ول کردن |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"jumper","jumpSpeed":1100,"maxJumps":2,"on":"tap","buttonTag":"","variable":true}
```

Related: [variable](#trigger-variable), [walker](#behavior-walker), [moves](#behavior-moves), [steer](#behavior-steer), [followFinger](#behavior-followfinger), [draggable](#behavior-draggable).

### walker
<a id="behavior-walker"></a>

**Moves left and right.**

In the editor: «حرکت چپ و راست» (group «کنترل با انگشت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `speed` | `number` | yes | Editor range 50 to 1000, step 10. | سرعت |
| `control` | `'halves' \| 'buttons' \| 'auto'` | yes | halves: hold the left or right half of the screen. buttons: hold objects of the two groups. auto: always moves right. One of: `halves`, `buttons`, `auto`. | چطور کنترل شود |
| `leftTag` | `string` | yes | Is the name of a group (tag). Only used with some values of the other fields. | گروه دکمه‌ی چپ |
| `rightTag` | `string` | yes | Is the name of a group (tag). Only used with some values of the other fields. | گروه دکمه‌ی راست |
| `ease` | `number` |  | Seconds to reach full speed and to stop; 0 or absent is instant. Used when `accel`/`decel` are absent. Editor range 0 to 1, step 0.05. When absent: `0`. | نرمی شروع و ایست |
| `accel` | `number` |  | Seconds from standing to full speed (overrides `ease` for starting). Editor range 0 to 1, step 0.01. When absent: `0`. | زمان رسیدن به سرعت کامل |
| `decel` | `number` |  | Seconds from full speed to a stop when no direction is held (overrides `ease` for stopping). Editor range 0 to 1, step 0.01. When absent: `0`. | زمان ایستادن |
| `turn` | `number` |  | Seconds to swing from full speed one way to full speed the other (a quick turnaround feels responsive). Absent: accel + decel. Editor range 0 to 1, step 0.01. When absent: `0`. | زمان برگشتن |
| `air` | `number` |  | Air control: the share of the ground acceleration available while airborne, 0 (none) to 1 (as on the ground). Absent: 1. Editor range 0 to 1, step 0.05. When absent: `1`. | کنترل در هوا |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"walker","speed":320,"control":"buttons","leftTag":"leftButton","rightTag":"rightButton","ease":0}
```

Related: [jumper](#behavior-jumper), [moves](#behavior-moves), [steer](#behavior-steer), [followFinger](#behavior-followfinger), [draggable](#behavior-draggable).

### moves
<a id="behavior-moves"></a>

**A platform hero's special moves, on top of walking and jumping. wallJump: pressed against a wall in the air it slides down slowly, and a jump kicks it off the wall. dash: a quick burst the way it faces, on a button of `dashTag` (or Shift or X). climbTag: climbs objects of this group (ladders, vines) with up and down (the jump button and `poundTag`'s button, or the arrows). pound: in the air, a button of `poundTag` (or the down arrow) drives it straight down hard; the landing shakes the ground.**

In the editor: «حرکت‌های ویژه: پرش از دیوار، تیز رفتن، نردبان، کوبیدن» (group «کنترل با انگشت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `crouch` | `boolean` |  | On the ground, holding down (the down button or arrow) it crouches: lower, slower, and under low gaps. When absent: `false`. | نشستن |
| `wallJump` | `boolean` | yes |  | پرش از دیوار |
| `dash` | `boolean` | yes |  | تیز رفتن (دش) |
| `dashTag` | `string` |  | Is the name of a group (tag). When absent: `""`. Only used with some values of the other fields. | گروه دکمه‌ی تیز رفتن |
| `climbTag` | `string` |  | Is the name of a group (tag). When absent: `""`. | از این گروه بالا برود (نردبان) |
| `pound` | `boolean` | yes |  | کوبیدن به زمین |
| `poundTag` | `string` |  | Is the name of a group (tag). When absent: `""`. | گروه دکمه‌ی پایین (کوبیدن و پایین رفتن از نردبان) |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"moves","wallJump":true,"dash":true,"dashTag":"dashButton","climbTag":"ladder","pound":false,"poundTag":""}
```

Related: [jumper](#behavior-jumper), [walker](#behavior-walker), [steer](#behavior-steer), [followFinger](#behavior-followfinger), [draggable](#behavior-draggable).

### steer
<a id="behavior-steer"></a>

**Moves in any direction under the player's control, for games seen from above.** With a body, walls stop it.

In the editor: «حرکت در چهار جهت» (group «کنترل با انگشت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `speed` | `number` | yes | Editor range 50 to 1000, step 10. | سرعت |
| `control` | `'stick' \| 'buttons' \| 'swipe' \| 'tilt'` | yes | stick: a finger dragged anywhere steers, with a joystick drawn on screen where it lands (nothing else to add). buttons: holding objects of the four groups. swipe: a swipe sets the way, and it keeps going that way. tilt: tilting the phone (item 6), more for a steeper tilt. With every control, the arrow keys steer too (a test play holds ArrowLeft, ArrowUp...). One of: `stick`, `buttons`, `swipe`, `tilt`. | چطور کنترل شود |
| `upTag` | `string` | yes | Is the name of a group (tag). Only used with some values of the other fields. | گروه دکمه‌ی بالا |
| `downTag` | `string` | yes | Is the name of a group (tag). Only used with some values of the other fields. | گروه دکمه‌ی پایین |
| `leftTag` | `string` | yes | Is the name of a group (tag). Only used with some values of the other fields. | گروه دکمه‌ی چپ |
| `rightTag` | `string` | yes | Is the name of a group (tag). Only used with some values of the other fields. | گروه دکمه‌ی راست |
| `face` | `boolean` |  | Turns the object to point the way it is going. When absent: `false`. | رو به جهت حرکت بچرخد |
| `roll` | `boolean` |  | A dodge roll: a quick dash the way it is going, during which nothing can hurt it. On a button of `rollTag`, or Shift or X. When absent: `false`. | غلت زدن برای فرار |
| `rollTag` | `string` |  | Is the name of a group (tag). When absent: `""`. Only used with some values of the other fields. | گروه دکمه‌ی غلت |
| `ease` | `number` |  | Seconds to get up to speed and to stop (2026-12-01): a smooth start and stop instead of jumping to full speed at once. Left out or 0: at once (games made before). New ones: 0.08. Editor range 0 to 0.5, step 0.02. When absent: `0`. | نرمی راه افتادن و ایستادن |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"steer","speed":320,"control":"stick","upTag":"","downTag":"","leftTag":"","rightTag":"","face":true}
```

Related: [setBehavior](#action-setbehavior), [jumper](#behavior-jumper), [walker](#behavior-walker), [moves](#behavior-moves), [followFinger](#behavior-followfinger), [draggable](#behavior-draggable).

### followFinger
<a id="behavior-followfinger"></a>

**Moves toward wherever the player's finger is.**

In the editor: «دنبال کردن انگشت» (group «کنترل با انگشت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `speed` | `number` | yes | Editor range 100 to 3000, step 50. | سرعت |
| `axis` | `'both' \| 'x' \| 'y'` | yes | One of: `both`, `x`, `y`. | جهت حرکت |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"followFinger","speed":1200,"axis":"both"}
```

Related: [jumper](#behavior-jumper), [walker](#behavior-walker), [moves](#behavior-moves), [steer](#behavior-steer), [draggable](#behavior-draggable).

### draggable
<a id="behavior-draggable"></a>

**Can be dragged around with a finger.**

In the editor: «قابل کشیدن» (group «کنترل با انگشت»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"draggable"}
```

Related: [jumper](#behavior-jumper), [walker](#behavior-walker), [moves](#behavior-moves), [steer](#behavior-steer), [followFinger](#behavior-followfinger).

### interactable
<a id="behavior-interactable"></a>

**Something the player can use when close (2026-12-04): a door, a lever, a chest, a sign, a person.** When an object of the `by` group (the player) is within `distance` of it, and it is the nearest such thing, a small prompt shows above it ("E  Open" with a keyboard, a tappable "Open" on a phone). Pressing the key (E or Enter by default), tapping the prompt or tapping the object fires the `interact` trigger for it, with the player as "second". `once`: it can be used one time only. What it does (open, give, talk) is the rules' work, so any state change is possible.

In the editor: «قابل استفاده از نزدیک (در، اهرم، صندوق)» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `prompt` | `string` | yes | The word on the prompt, in the game's language: "Open", "Pull", "Talk". Is a line of text; {name} shows a value. | نوشته‌ی راهنما (انگلیسی) |
| `distance` | `number` | yes | How near (centre to centre, pixels) the player must be. Editor range 40 to 400, step 10. | از چه فاصله‌ای |
| `by` | `string` | yes | The group whose objects can use it (the player). Is the name of a group (tag). | چه کسی می‌تواند (گروه) |
| `key` | `string` |  | The key that uses it (a KeyboardEvent code); E and Enter when left out. One of: ``, `KeyF`, `KeyX`, `ArrowUp`, `Space`. When absent: `""`. | دکمه‌ی صفحه‌کلید |
| `once` | `boolean` |  | Usable one time only; the prompt is not shown after. When absent: `false`. | فقط یک بار |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"interactable","prompt":"Open","distance":140,"by":"player"}
```

Related: [interact](#trigger-interact), [attack](#behavior-attack), [signpost](#behavior-signpost), [streak](#behavior-streak), [afterimage](#behavior-afterimage).

### mover
<a id="behavior-mover"></a>

**Moves at a steady speed, like a bullet, a falling item or scrolling scenery.**

In the editor: «حرکت یکنواخت» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `vx` | `number` | yes | Pixels per second; negative is left or up. Editor range -1500 to 1500, step 10. | سرعت افقی |
| `vy` | `number` | yes | Editor range -1500 to 1500, step 10. | سرعت عمودی |
| `speedVariable` | `string` | yes | Name of a variable to multiply the speed by, or empty. Lets a whole game speed up together. Is the name of one of the game's number values (project.variables). | سرعت ضرب شود در |
| `atEdge` | `'nothing' \| 'remove' \| 'wrap'` | yes | What happens when it has left the screen. One of: `nothing`, `remove`, `wrap`. | وقتی از صفحه بیرون رفت |
| `sweep` | `SweepSettings` |  | Optional explicit continuous AABB collision/hit policy. | برخورد پیوسته (اختیاری) |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"mover","vx":0,"vy":400,"speedVariable":"","atEdge":"remove"}
```

Related: [homing](#behavior-homing), [patrol](#behavior-patrol), [route](#behavior-route), [chase](#behavior-chase), [guard](#behavior-guard), [launch](#behavior-launch).

### homing
<a id="behavior-homing"></a>

**Turns toward the nearest object of a group as it flies, like a homing missile, keeping its speed.** Picture pointing up.

In the editor: «تعقیب هدف (موشک)» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `targetTag` | `string` | yes | Is the name of a group (tag). | به طرف این گروه |
| `turn` | `number` | yes | How fast it can turn, in degrees per second. Editor range 20 to 720, step 10. | تندی چرخش |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"homing","targetTag":"enemy","turn":180}
```

Related: [mover](#behavior-mover), [patrol](#behavior-patrol), [route](#behavior-route), [chase](#behavior-chase), [guard](#behavior-guard), [launch](#behavior-launch).

### patrol
<a id="behavior-patrol"></a>

**Moves back and forth from where it was placed to `distance` further along its axis (right or down) and back; it does not go to the other side.**

In the editor: «رفت و برگشت» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `axis` | `'x' \| 'y'` | yes | One of: `x`, `y`. | جهت |
| `distance` | `number` | yes | Editor range 10 to 1200, step 10. | مسافت |
| `speed` | `number` | yes | Editor range 10 to 800, step 10. | سرعت |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"patrol","axis":"x","distance":200,"speed":120}
```

Related: [guard](#behavior-guard), [mover](#behavior-mover), [homing](#behavior-homing), [route](#behavior-route), [chase](#behavior-chase), [launch](#behavior-launch).

### route
<a id="behavior-route"></a>

**Travels from one marker object to the next: every object of a group, in the order of their names.**

In the editor: «رفتن روی مسیر» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `tag` | `string` | yes | Is the name of a group (tag). | گروه نشانه‌های مسیر |
| `speed` | `number` | yes | Editor range 10 to 1000, step 10. | سرعت |
| `end` | `'loop' \| 'back' \| 'stop'` | yes | At the last marker: start again from the first, go back the way it came, or stay there. One of: `loop`, `back`, `stop`. | در آخر مسیر |
| `start` | `'first' \| 'nearest'` |  | Where a walker begins: at the first marker (the default), or `nearest`: on the stretch of road nearest to where it is, heading for the marker after it (a monster made in the middle of the road, such as a boss's child, walks on instead of going back to the start). Only when it starts; a route changed later keeps its progress. One of: `first`, `nearest`. When absent: `"first"`. | از کجا شروع کند |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"route","tag":"waypoint","speed":200,"end":"loop"}
```

Related: [shoot](#action-shoot), [mover](#behavior-mover), [homing](#behavior-homing), [patrol](#behavior-patrol), [chase](#behavior-chase), [guard](#behavior-guard), [launch](#behavior-launch).

### chase
<a id="behavior-chase"></a>

**Moves toward the nearest object of a group.**

In the editor: «تعقیب» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `spread` | `number` |  | Kept this far from the others of its kind (same groups) that chase too (gap 11), centre to centre, so they do not stack on one point; 0 or absent: no. Right for a few allies hunting the same foes (clones, pets): it keeps them apart from each other only, so they still reach their targets. Objects wider than `spread` may still overlap. Editor range 0 to 200, step 5. When absent: `0`. | از هم‌گروه‌هایش فاصله بگیرد (روش قدیمی) |
| `space` | `number` |  | Room kept from every other chaser with `space` (of any group: enemies and allies alike), edge to edge, in px (milestone 2, B2): size-aware and smooth, for a crowd of enemies. Not for allies that chase enemies with `space`: they would keep their distance from the very foes they hunt. 0 or absent: no. Editor range 0 to 200, step 2. When absent: `0`. | فاصله از بقیه‌ی دشمن‌ها (لبه تا لبه) |
| `stopAt` | `number` |  | Stops this far from its target, edge to edge, in px (and backs off a little if closer): a shooter keeping its distance. 0 or absent: goes all the way. Editor range 0 to 1000, step 10. When absent: `0`. Only used with some values of the other fields. | در این فاصله از هدف بایستد |
| `targetTag` | `string` | yes | Is the name of a group (tag). | دنبال این گروه برود |
| `speed` | `number` | yes | Editor range 10 to 1000, step 10. | سرعت |
| `axis` | `'both' \| 'x' \| 'y'` |  | Follows in both directions, or only sideways, or only up and down (like the other bat in a tennis game). One of: `both`, `x`, `y`. When absent: `"both"`. | در کدام جهت |
| `range` | `number` |  | Only notices the target within this distance, in pixels; 0 or absent is any distance. Editor range 0 to 2000, step 10. When absent: `0`. | فقط از این فاصله نزدیک‌تر |
| `away` | `boolean` |  | Runs away from the target instead of toward it. When absent: `false`. | به‌جای دنبال کردن، فرار کند |
| `avoidTag` | `string` |  | Finds a way around the objects of this group (walls) instead of heading straight at the target; empty for straight. Is the name of a group (tag). When absent: `""`. Only used with some values of the other fields. | دیوارهای این گروه را دور بزند |
| `fit` | `boolean` |  | Size-aware navigation (milestone 2, B2), with `avoidTag`: only ways its own width and height fit through, shared by every chaser of its size, straightened where safe, and it never steers its box into a wall. Big enemies go round by wide passages, small ones take the narrow. A door opened or closed is seen within a step. Off or absent: the old path finding (a grid of cells its own size). When absent: `false`. Only used with some values of the other fields. | فقط از راه‌هایی که خودش جا می‌شود |
| `ifNoWay` | `'closest' \| 'wait'` |  | With `fit`, when no way its size fits leads to the target: "closest" (default) goes to the reachable place nearest the target and waits there; "wait" stays where it is. Either way it never presses into a wall, and it moves on as soon as a way opens. The lab says why (`nav.reason`). One of: `closest`, `wait`. When absent: `"closest"`. Only used with some values of the other fields. | اگر راهی به اندازه‌اش نبود |
| `sight` | `boolean` |  | Only notices the target while it can see it: nothing of the wall group (`avoidTag`, or else the group its body cannot pass through) lies on the straight line between them. Out of sight, it goes to where it last saw the target, looks there for two seconds, and gives up. When absent: `false`. Only used with some values of the other fields. | فقط وقتی ببیند |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"chase","targetTag":"player","speed":150,"spread":40}
```

Related: [mover](#behavior-mover), [homing](#behavior-homing), [patrol](#behavior-patrol), [route](#behavior-route), [guard](#behavior-guard), [launch](#behavior-launch).

### attack
<a id="behavior-attack"></a>

**Attacks the nearest object of `targetTag` in turns, with a warning first.** Within `reach` px (edge to edge) it asks for one of the target's attack slots (the scene's `attackSlots[slot]`, unlimited if absent; `attackSlots.total` caps all kinds together). With a slot: `prepare` s, `telegraph` s (it flashes `warnColor`; its aim is fixed now, so the player can still dodge), `active` s (value `attacking` is 1; with `lunge` it dashes at the fixed aim at that speed), `recover` s, then the slot is free and it rests `cooldown` s. Without a slot it waits `waitAt` px away. Each phase fires the trigger `attackPhase`. With `wallTag` it asks for a slot, and fixes its aim, only with a clear straight line (centre to centre) to the target, and at the moment of striking it checks the line to the fixed aim again: blocked, it cancels the strike (`ifBlocked` "cancel", default) or strikes anyway ("strike"). The aim never follows the target during the warning. If the target is destroyed or hidden during an attack, the attack is cancelled and its slot freed. wallTag checks visibility; opt in to sweep.blockTag to stop a non-Planck lunge at a wall. It does not change projectile collision. A telegraph under 0.25 s is hard for a person to react to.

In the editor: «حمله با نوبت و هشدار» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `targetTag` | `string` | yes | Is the name of a group (tag). | به کدام گروه حمله کند |
| `reach` | `number` | yes | Editor range 0 to 800, step 5. | از چه فاصله‌ای حمله را شروع کند |
| `slot` | `string` |  | Is a line of text; {name} shows a value. When absent: `"attack"`. | نوع نوبت |
| `prepare` | `number` |  | Editor range 0 to 3, step 0.05. When absent: `0`. | آماده شدن (پیش از هشدار) |
| `telegraph` | `number` | yes | Editor range 0 to 3, step 0.05. | هشدار پیش از حمله |
| `indicator` | `'auto' \| 'direction' \| 'none'` |  | One of: `auto`, `direction`, `none`. When absent: `"auto"`. | نشانهٔ جهت هشدار |
| `active` | `number` | yes | Editor range 0.05 to 3, step 0.05. | خود حمله |
| `recover` | `number` |  | Editor range 0 to 3, step 0.05. When absent: `0`. | بازگشت (بعد از حمله، بی‌دفاع) |
| `cooldown` | `number` | yes | Editor range 0 to 10, step 0.1. | استراحت بعد از حمله |
| `lunge` | `number` |  | Editor range 0 to 1500, step 10. When absent: `0`. | یورش به سمت هدف |
| `sweep` | `SweepSettings` |  |  | برخورد پیوسته‌ی یورش (اختیاری) |
| `waitAt` | `number` |  | Editor range 0 to 1000, step 10. When absent: `0`. | فاصله‌ی انتظار نوبت |
| `warnColor` | `string` |  | Is a colour, "#rrggbb". When absent: `"#ff3b30"`. | رنگ چشمک هشدار |
| `priority` | `number` |  | When absent: `0`. | اولویت نوبت |
| `wallTag` | `string` |  | Is the name of a group (tag). When absent: `""`. | از پشت این گروه حمله نکند |
| `ifBlocked` | `'cancel' \| 'strike'` |  | One of: `cancel`, `strike`. When absent: `"cancel"`. | اگر لحظه‌ی زدن دیوار جلویش بود |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"attack","targetTag":"player","reach":40,"slot":"melee","prepare":0.15,"telegraph":0.6,"active":0.25,"recover":0.4,"cooldown":1.2,"lunge":320,"waitAt":180,"warnColor":"#ff3b30"}
```

Related: [attackPhase](#trigger-attackphase), [interactable](#behavior-interactable), [signpost](#behavior-signpost), [streak](#behavior-streak), [afterimage](#behavior-afterimage).

### guard
<a id="behavior-guard"></a>

**A guard's mind, whole (2026-11-30, asked for by an agent making a ninja game): it patrols, looks out in a cone that walls cut short, grows suspicious of what it half sees, hunts what it is sure of, searches where it last saw it, and goes back to its post.** The cone is drawn on the ground, its colour telling its mood.
- `targetTag`: whom it looks for (the player's group); `wallTag`: what it cannot see through or walk through.
- `range` and `angle`: how far, and how wide (degrees), it sees; very near, it senses all round.
- `patrol`: "x" or "y" back and forth `distance` (each way) at `speed`, or "still" looking at `look` (degrees, 0 right, 90 down), turning its head to and fro when `turns`.
- `notice`: seconds of being seen before it is sure (less when near); `chaseSpeed` (0: a lookout that never moves, only keeps its eye on them), `searchSeconds`.
- `alertMessage` (sent once as it becomes sure, with the guard as "first" and the player as "second"), `lostMessage` (sent as it gives up), `callRadius` (guards this near become sure with it).
- `angle` 360: it sees all round (a lamp that lights a room: stand in its light and it sees you).
- A takedown (2026-12-01, the owner: "like Assassin's Creed"): `takedownTag` names a button. While the player is within `takedownReach` of a guard that has not seen them (not hunting, and the player not in its cone), the buttons of that group are shown (and hidden otherwise) and a mark is drawn on the guard; a tap grabs it: the player is put at its back, time slows, and after a moment the guard falls. `takedownMessage` is sent as it is grabbed, with the guard as "first" and the player as "second" (for points, a sound). (2026-12-01, "longer, and then something clear"): it is held a moment, struggling, the ground darkens and the view closes in; then a slash (drawn across it, with a sound and a frozen instant) and it topples and fades. The message is sent at the slash.
- `hideTag`: things that hide the player from it (tall grass, a smoke cloud): it cannot see into or through them. One that has seen the player can be taken down too while the player is hidden.
- `noiseTag` and `hearing`: an object of that group appearing within `hearing` of it (a thrown stone, a whistle) is heard: unless hunting, it goes to look (mood "investigate"), searches there, then goes back.

In the editor: «نگهبان» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `targetTag` | `string` | yes | Is the name of a group (tag). | دنبال این گروه بگردد |
| `wallTag` | `string` |  | Is the name of a group (tag). When absent: `""`. | دیوارها |
| `range` | `number` | yes | Editor range 60 to 1200, step 10. | تا کجا می‌بیند |
| `angle` | `number` | yes | Editor range 20 to 360, step 5. | پهنای دید |
| `patrol` | `'still' \| 'x' \| 'y'` | yes | One of: `still`, `x`, `y`. | گشت |
| `distance` | `number` |  | Editor range 20 to 1200, step 10. When absent: `200`. Only used with some values of the other fields. | مسافت گشت |
| `speed` | `number` | yes | Editor range 20 to 600, step 10. | سرعت گشت |
| `look` | `number` |  | Editor range 0 to 350, step 10. When absent: `0`. Only used with some values of the other fields. | به کدام طرف نگاه کند |
| `turns` | `boolean` |  | When absent: `false`. Only used with some values of the other fields. | سرش را به چپ و راست بچرخاند |
| `notice` | `number` | yes | Editor range 0 to 3, step 0.1. | چقدر طول بکشد تا مطمئن شود |
| `chaseSpeed` | `number` | yes | Editor range 0 to 900, step 10. | سرعت تعقیب |
| `searchSeconds` | `number` | yes | Editor range 0 to 10, step 0.5. | چقدر بگردد |
| `alertMessage` | `string` |  | Is the name of a message (action send ↔ trigger message). When absent: `""`. | وقتی مطمئن شد، این پیام را بفرستد |
| `lostMessage` | `string` |  | Is the name of a message (action send ↔ trigger message). When absent: `""`. | وقتی بی‌خیال شد، این پیام را بفرستد |
| `callRadius` | `number` |  | Editor range 0 to 1200, step 20. When absent: `0`. | نگهبان‌های نزدیک را خبر کند |
| `showCone` | `boolean` |  | When absent: `true`. | مخروط دید دیده شود |
| `takedownTag` | `string` |  | Is the name of a group (tag). When absent: `""`. | دکمه‌ی از پشت گرفتن |
| `takedownReach` | `number` |  | Editor range 40 to 300, step 10. When absent: `120`. Only used with some values of the other fields. | از چه فاصله‌ای بشود گرفت |
| `takedownMessage` | `string` |  | Is the name of a message (action send ↔ trigger message). When absent: `""`. Only used with some values of the other fields. | وقتی از پا درآمد، این پیام را بفرستد |
| `hideTag` | `string` |  | Is the name of a group (tag). When absent: `""`. | جاهایی که بازیکن در آن پنهان است |
| `noiseTag` | `string` |  | Is the name of a group (tag). When absent: `""`. | صداهایی که می‌شنود |
| `hearing` | `number` |  | Editor range 50 to 1500, step 25. When absent: `450`. Only used with some values of the other fields. | تا کجا می‌شنود |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"guard","targetTag":"player","wallTag":"wall","range":360,"angle":70,"patrol":"x","distance":200,"speed":110,"notice":0.6,"chaseSpeed":260,"searchSeconds":3,"alertMessage":"spotted"}
```

Related: [patrol](#behavior-patrol), [mover](#behavior-mover), [homing](#behavior-homing), [route](#behavior-route), [chase](#behavior-chase), [launch](#behavior-launch).

### launch
<a id="behavior-launch"></a>

**Starts moving the moment it appears, like a ball being served.** Works with a body.

In the editor: «شروع با سرعت» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `vx` | `number` | yes | Editor range -1500 to 1500, step 10. Only used with some values of the other fields. | سرعت افقی |
| `vy` | `number` | yes | Editor range -1500 to 1500, step 10. Only used with some values of the other fields. | سرعت عمودی |
| `toward` | `'fixed' \| 'tap' \| 'group'` |  | fixed: the speeds above. tap: toward where the screen was last touched. group: toward the nearest object of `targetTag`. One of: `fixed`, `tap`, `group`. When absent: `"fixed"`. | به کدام طرف |
| `targetTag` | `string` |  | Is the name of a group (tag). When absent: `""`. Only used with some values of the other fields. | به طرف این گروه |
| `speed` | `number` |  | Speed used when aiming at a touch or a group. Editor range 50 to 2000, step 10. When absent: `600`. Only used with some values of the other fields. | سرعت |
| `face` | `boolean` |  | Turns the object to point the way it is going, like an arrow. When absent: `false`. | رو به جهت حرکت بچرخد |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"launch","vx":300,"vy":-300,"toward":"fixed","targetTag":"","speed":600,"face":false}
```

Related: [mover](#behavior-mover), [homing](#behavior-homing), [patrol](#behavior-patrol), [route](#behavior-route), [chase](#behavior-chase), [guard](#behavior-guard).

### wave
<a id="behavior-wave"></a>

**Sways smoothly from side to side (or up and down) on top of any other movement.**

In the editor: «حرکت موجی» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `axis` | `'x' \| 'y'` | yes | One of: `x`, `y`. | جهت |
| `distance` | `number` | yes | How far it sways to each side. Editor range 5 to 400, step 5. | تا چه فاصله‌ای |
| `seconds` | `number` | yes | Time for one full sway. Editor range 0.2 to 10, step 0.1. | هر تاب چند ثانیه |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"wave","axis":"y","distance":40,"seconds":2}
```

Related: [mover](#behavior-mover), [homing](#behavior-homing), [patrol](#behavior-patrol), [route](#behavior-route), [chase](#behavior-chase), [guard](#behavior-guard).

### attach
<a id="behavior-attach"></a>

**Stays stuck to the nearest object of a group, at a fixed offset: a health bar, a hat, a weapon.**

In the editor: «چسبیدن به شیء دیگر» (group «حرکت خودکار»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `targetTag` | `string` | yes | Is the name of a group (tag). | به این گروه بچسبد |
| `offsetX` | `number` | yes |  | فاصله‌ی افقی |
| `offsetY` | `number` | yes |  | فاصله‌ی عمودی |
| `followAngle` | `boolean` |  | A bone (flagship Phase C): it also turns with the object it is attached to, keeping its place on it as that turns, so parts nest (shoulder → upper arm → forearm), each one's own turn (its animation) on top. When absent: `false`. | با چرخیدن آن بچرخد (استخوان) |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"attach","targetTag":"player","offsetX":0,"offsetY":-40}
```

Related: [mover](#behavior-mover), [homing](#behavior-homing), [patrol](#behavior-patrol), [route](#behavior-route), [chase](#behavior-chase), [guard](#behavior-guard).

### signpost
<a id="behavior-signpost"></a>

**A sign beside the player showing the way to the nearest object of a group (a goal off the screen).** Hidden while that object is within `hideWithin`, or when there is none.

In the editor: «نشانه‌ی راه» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `fromTag` | `string` | yes | Is the name of a group (tag). | کنار کدام گروه |
| `toTag` | `string` | yes | Is the name of a group (tag). | راهِ کدام گروه را نشان دهد |
| `distance` | `number` | yes | How far from the `fromTag` object it stays, in the direction of the goal. | فاصله از آن |
| `hideWithin` | `number` | yes | Hidden while the goal is at most this far away. | وقتی این‌قدر نزدیک است پنهان شود |
| `turn` | `boolean` |  | Turns towards the goal (for an arrow picture that looks right). When absent: `false`. | به آن طرف بچرخد |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"signpost","fromTag":"player","toTag":"totem","distance":230,"hideWithin":520}
```

Related: [interactable](#behavior-interactable), [attack](#behavior-attack), [streak](#behavior-streak), [afterimage](#behavior-afterimage).

### body
<a id="behavior-body"></a>

**Gives the object weight and makes it stop at objects of one group.**

In the editor: «جسم فیزیکی» (group «فیزیک و دوربین»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `gravity` | `boolean` | yes | Whether the scene's gravity pulls it down. | جاذبه رویش اثر کند |
| `solidTag` | `string` | yes | The group it cannot pass through; empty for none. Is the name of a group (tag). | از این گروه رد نشود |
| `bounce` | `number` | yes | 0 stops dead on impact, 1 bounces back at full speed. Editor range 0 to 1, step 0.05. | برگشت بعد از برخورد |
| `edges` | `'none' \| 'stop' \| 'bounce' \| 'wrap'` | yes | What the edges of the world do: nothing, act as walls, bounce it back like a ball, or let it out one side and in the other. One of: `none`, `stop`, `bounce`, `wrap`. | لبه‌های دنیا |
| `oneWay` | `boolean` |  | Passes up through its solid group from below and only lands on it from above, like a jump-through platform. When absent: `false`. | سکوها یک‌طرفه باشند |
| `friction` | `number` |  | How quickly it slows down by itself, 0 to 1: on the ground for an object with gravity, always for one without (seen from above). Not felt while the player is steering it. Editor range 0 to 1, step 0.05. When absent: `0`. | اصطکاک |
| `pushable` | `boolean` |  | Others with a body that cannot pass through it push it along, like a crate, if there is room behind it. When absent: `false`. | با هل دادن جابه‌جا شود |
| `roll` | `boolean` |  | Turns as it moves sideways, like a rolling ball. Best with "round". When absent: `false`. | موقع حرکت بچرخد |
| `bumpTag` | `string` |  | Bumps into objects of this group instead of passing through them: the two are pushed apart, each by its share (half each when both have a body, all of it when the other has none), and never into a wall. Crowds of enemies that do not pile up, a player that monsters cannot walk through. Empty for none. Is the name of a group (tag). When absent: `""`. | به این گروه بخورد و در آن فرو نرود |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"body","gravity":true,"solidTag":"ground","bounce":0,"edges":"none","oneWay":false}
```

Related: [physics](#behavior-physics), [joint](#behavior-joint), [field](#behavior-field), [camera](#behavior-camera).

### physics
<a id="behavior-physics"></a>

**Real physics, worked out by a rigid-body engine: the object falls, tumbles, rolls, stacks on others and knocks them over, and is met by its true shape (a box, a circle, a ramp's triangle, turned however it is turned).** Every object with physics meets every other; objects without it are met only if they are in `solidTag`, and then they stand firm like walls.

In the editor: «فیزیک واقعی» (group «فیزیک و دوربین»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `propeller` | `number` |  | Horizontal acceleration (px/s²) from the player's throttle while floating in water. Editor range 0 to 3000, step 50. When absent: `0`. Only used with some values of the other fields. | رانش ملخ در آب |
| `bullet` | `boolean` |  | Native Planck continuous-body flag; does not reinterpret external teleports. When absent: `false`. | جسم پرسرعت (برخورد پیوسته‌ی واقعی) |
| `kind` | `'moving' \| 'still'` | yes | moving: gravity and knocks move it. still: it never moves by itself (a floor, a wall, a spinning bar); rules and other behaviors may still move it, and it shoves what it meets. One of: `moving`, `still`. | حرکت می‌کند؟ |
| `solidTag` | `string` | yes | Also meets the objects of this group that have no physics of their own, such as the ground or a tile map. Empty for none. Is the name of a group (tag). Only used with some values of the other fields. | روی این گروه هم بایستد |
| `bounce` | `number` | yes | 0 lands dead, 1 bounces back as high as it came from. Editor range 0 to 1, step 0.05. Only used with some values of the other fields. | برگشت بعد از برخورد |
| `friction` | `number` | yes | 0 slides like ice, 1 grips like rubber. Editor range 0 to 1, step 0.05. Only used with some values of the other fields. | زبری |
| `weight` | `number` |  | How heavy it is for its size: 1 is ordinary, more pushes others harder and is harder to push. Editor range 0.1 to 10, step 0.1. When absent: `1`. Only used with some values of the other fields. | سنگینی |
| `rotates` | `boolean` |  | Whether it may tip over and turn. Off keeps it upright, for a character. When absent: `true`. Only used with some values of the other fields. | بتواند بچرخد و واژگون شود |
| `gravity` | `boolean` |  | Whether the scene's gravity pulls on it. Off is space, or a table seen from above. When absent: `true`. Only used with some values of the other fields. | جاذبه رویش اثر کند |
| `slowdown` | `number` |  | How quickly it slows down by itself in the air (or on a table seen from above), 0 to 1. Editor range 0 to 1, step 0.05. When absent: `0`. Only used with some values of the other fields. | کند شدن خودبه‌خود |
| `edges` | `boolean` |  | The edges of the world are walls to it. When absent: `false`. Only used with some values of the other fields. | لبه‌های دنیا دیوار باشند |
| `drag` | `'none' \| 'grab' \| 'sling'` |  | What a finger can do to it. grab: pick it up and carry it, as if on a string. sling: pull it back and let go to throw it, the further the pull the harder the throw; it can be thrown again once it has stopped. One of: `none`, `grab`, `sling`. When absent: `"none"`. Only used with some values of the other fields. | با انگشت |
| `power` | `number` |  | With `sling`: how hard a full pull throws it. Editor range 2 to 20, step 0.5. When absent: `8`. Only used with some values of the other fields. | قدرت پرتاب |
| `reload` | `boolean` |  | With `sling`: it waits in the air where it was placed until thrown, and comes back there to be thrown again once it has stopped or left the world. Off, it falls where it was put and can be pulled again wherever it stops. When absent: `true`. Only used with some values of the other fields. | در تیرکمان منتظر بماند و برگردد |
| `surfaceSpeed` | `number` |  | A still object only: what rests on it is carried along its top at this speed, like a conveyor belt; negative is to the left. Pixels per second. Editor range -600 to 600, step 10. When absent: `0`. Only used with some values of the other fields. | تسمه‌ی نقاله |
| `oneWay` | `boolean` |  | A still object only: moving things pass up through it from below and land on it from above, like a jump-through platform. When absent: `false`. Only used with some values of the other fields. | از زیر بشود ردش شد |
| `material` | `Material` |  | What it is made of. Anything but "custom" sets its grip, bounce and weight the way that material really is (ice slides, rubber bounces, metal is heavy) and gives it the sound of that material when it hits something. One of: `custom`, `wood`, `stone`, `metal`, `ice`, `rubber`, `glass`. When absent: `"custom"`. | جنس |
| `breaks` | `number` |  | Shatters into pieces when it is hit at least this hard (pixels per second). 0 never breaks. Editor range 0 to 2000, step 50. When absent: `0`. | بشکند با ضربه‌ی |
| `passTag` | `string` |  | Passes through the objects of this group without meeting them: a player's own shots, enemies that walk through each other. Empty for none. Is the name of a group (tag). When absent: `""`. | از این گروه رد شود |
| `shape` | `BodyShape` |  | The shape it meets others with. auto: a circle if it is round, a ramp's triangle, otherwise its box. outline: the outline of its picture, so a rock or a creature touches where it is drawn and not at the corners of its box. capsule: a box with round ends, for a character or a log that should not catch on edges. triangle (pointing up) and hexagon are cut to the box. One of: `auto`, `outline`, `capsule`, `triangle`, `hexagon`. When absent: `"auto"`. | شکل برخورد |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"physics","kind":"moving","solidTag":"ground","bounce":0.2,"friction":0.5,"weight":1,"rotates":true,"gravity":true,"slowdown":0,"edges":true,"drag":"none","power":8,"reload":true}
```

Related: [body](#behavior-body), [joint](#behavior-joint), [field](#behavior-field), [camera](#behavior-camera).

### joint
<a id="behavior-joint"></a>

**Joins an object with physics to the nearest object of a group, which is given physics of its own (as a still one) if it has none. hinge: they share one point and each can turn about it, like a wheel or a door. rope: they can come together but never get further apart than they started. spring: they are pulled back to the distance they started at, with a bounce. weld: they stay stuck together as one.**

In the editor: «اتصال» (group «فیزیک و دوربین»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `kind` | `'hinge' \| 'rope' \| 'spring' \| 'weld' \| 'slider' \| 'wheel' \| 'gear'` | yes | Besides the four above: slider: it slides along a straight line through its middle and nothing else, like a lift or a piston. wheel: a wheel on a springy axle, which turns freely and gives a little over bumps. gear: this object's own hinge and the target's hinge (or slider) turn together, like teeth that mesh: the bigger one turns slower, and in the other direction (the same direction with `belt`, like a bicycle chain). A gear meshed with a slider pushes it along, like a rack. One of: `hinge`, `rope`, `spring`, `weld`, `slider`, `wheel`, `gear`. | چه جور اتصالی |
| `targetTag` | `string` | yes | Is the name of a group (tag). | به نزدیک‌ترین شیء این گروه |
| `at` | `'self' \| 'other' \| 'between'` |  | Where a hinge's or weld's pin is: the middle of this object (a wheel), of the other (a pendulum on a nail), or halfway between (the links of a chain or a bridge). One of: `self`, `other`, `between`. When absent: `"self"`. Only used with some values of the other fields. | میخ کجا باشد |
| `motor` | `number` |  | Hinge and wheel: turns this object by itself, in degrees per second. Slider: moves it along its line, in pixels per second. 0 for none. Editor range -800 to 800, step 10. When absent: `0`. Only used with some values of the other fields. | موتور |
| `limit` | `number` |  | Hinge only: how far it may turn each way from where it started, in degrees, like a door that opens only so far. 0 for no limit. Editor range 0 to 180, step 5. When absent: `0`. Only used with some values of the other fields. | تا کجا بچرخد |
| `axis` | `number` |  | Slider only: the direction of its line, in degrees: 0 left and right, 90 up and down. Editor range -90 to 90, step 5. When absent: `0`. Only used with some values of the other fields. | جهت ریل |
| `range` | `number` |  | Slider only: how far it may go each way, in pixels; with a motor it goes back and forth between the two ends. 0 for no limit. Editor range 0 to 1500, step 10. When absent: `0`. Only used with some values of the other fields. | تا کجا برود |
| `strength` | `number` |  | How much it can hold before it snaps, in times this object's own weight; 0 never snaps. Editor range 0 to 50, step 0.5. When absent: `0`. | استحکام |
| `drive` | `'always' \| 'player'` |  | Hinge and wheel: who runs the motor. always: it never stops. player: only while the player holds the right of the screen or the right arrow (forward), or the left (backward), like a car's pedal; let go and it rolls freely. One of: `always`, `player`. When absent: `"always"`. Only used with some values of the other fields. | چه کسی موتور را روشن می‌کند |
| `belt` | `boolean` |  | Gear only: the two turn the same way, as if joined by a belt or chain, instead of the other way like meshed teeth. When absent: `false`. Only used with some values of the other fields. | هم‌جهت بچرخند، مثل زنجیر دوچرخه |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"joint","kind":"hinge","targetTag":"anchor","at":"self","motor":0}
```

Related: [body](#behavior-body), [physics](#behavior-physics), [field](#behavior-field), [camera](#behavior-camera).

### field
<a id="behavior-field"></a>

**Pushes objects with real physics while they are inside this object's area. wind: in one direction, like wind or a fan. water: holds them up, so light things float and heavy ones sink, and slows them down. magnet: pulls them toward its middle (a negative strength pushes them away).**

In the editor: «منطقه‌ی نیرو: باد، آب، آهن‌ربا، سیاره و جاذبه» (group «فیزیک و دوربین»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `kind` | `'wind' \| 'water' \| 'magnet' \| 'planet' \| 'gravity'` | yes | gravity: inside it the scene's gravity is replaced by this one (direction and strength); 0 strength floats, -90 falls upward. One of: `wind`, `water`, `magnet`, `planet`, `gravity`. | چه نیرویی |
| `direction` | `number` | yes | Wind and gravity: the way it pulls, in degrees: 0 right, 90 down, -90 up, 180 left. Editor range -180 to 180, step 5. Only used with some values of the other fields. | به کدام طرف |
| `strength` | `number` | yes | Wind and magnet: how hard, in pixels per second squared. Water: how strongly it holds things up; 1 floats things of ordinary weight. Editor range 0 to 4, step 0.1. Only used with some values of the other fields. | چقدر نگه دارد |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"field","kind":"wind","direction":-90,"strength":3000}
```

Related: [body](#behavior-body), [physics](#behavior-physics), [joint](#behavior-joint), [camera](#behavior-camera).

### camera
<a id="behavior-camera"></a>

**The camera keeps this object in the middle of the screen, within the scene's world.**

In the editor: «دوربین دنبالش بیاید» (group «فیزیک و دوربین»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `lock` | `'free' \| 'up' \| 'right'` |  | up: the view only ever climbs, so falling behind it means falling out of the game. right: likewise, sideways. One of: `free`, `up`, `right`. When absent: `"free"`. | دوربین برنگردد |
| `smooth` | `number` |  | 0 or absent keeps the object dead centre; up to 1 lets the view trail behind and catch up softly. Editor range 0 to 1, step 0.05. When absent: `0`. | نرمی دنبال کردن |
| `roomTag` | `string` |  | Rooms: the view stays inside the object of this group that the followed object is in (usually hidden boxes, one per room), and moves on to the next room when it goes there. Empty or absent: the whole world. Is the name of a group (tag). When absent: `""`. | دوربین از اتاق بیرون نرود |
| `deadZone` | `number` |  | A box around the middle of the view, this many pixels each way, in which the followed thing moves without the camera moving: small steps and hops do not shake the view (flagship Phase F). Editor range 0 to 300, step 10. When absent: `0`. | جای آزاد وسط صفحه |
| `lookAhead` | `number` |  | How far the view looks ahead of the way it is going, in pixels, gliding there as it turns. Editor range 0 to 400, step 10. When absent: `0`. | جلوتر را نشان بدهد |
| `settle` | `boolean` |  | A platformer camera: up and down it follows only when the thing stands on something (or leaves the dead zone). When absent: `false`. | بالا و پایین فقط روی زمین |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"camera","lock":"free","smooth":0.3}
```

Related: [body](#behavior-body), [physics](#behavior-physics), [joint](#behavior-joint), [field](#behavior-field).

### spawner
<a id="behavior-spawner"></a>

**Creates prefabs at random intervals.** A new object's left edge is at the spawner's x and its bottom edge at the spawner's y, each shifted by a random amount up to `spreadX` and `spreadY`. A spawner may also follow the spawning rules (milestone 2, B1, see SpawnRules): where its objects may appear and how many at once.

In the editor: «ساخت خودکار» (group «ساختن و از بین رفتن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `prefabs` | `string[]` | yes | Ids of prefabs to pick from at random. Is ids of the scene's prefabs. | چه چیزهایی بسازد |
| `minInterval` | `number` | yes | Editor range 0.2 to 10, step 0.1. | کمترین فاصله |
| `maxInterval` | `number` | yes | Editor range 0.2 to 10, step 0.1. | بیشترین فاصله |
| `spreadX` | `number` |  | Editor range 0 to 720, step 10. When absent: `0`. | پراکندگی افقی |
| `spreadY` | `number` |  | Editor range 0 to 720, step 10. When absent: `0`. | پراکندگی عمودی |
| `everyDistance` | `number` |  | If above zero, a new object is created each time the camera has travelled this many pixels, instead of on a timer. With the spawner fixed to the screen, this fills a world endlessly as the player moves through it. Editor range 0 to 1000, step 10. When absent: `0`. | به‌جای زمان، با حرکت دوربین بساز |
| `maxAlive` | `number` |  | At most this many alive (and shown) at once of `countTags` (default: the prefab's groups), counting what other spawners and spawns made earlier in the same frame; more are not made (B1). | حداکثر چند تا زنده با هم |
| `countTags` | `string[]` |  |  |  |
| `awayFrom` | `string` |  | At least `minDistance` px (edge to edge) from every object of the group `awayFrom` (the player). Is the name of a group (tag). | دور از گروه |
| `minDistance` | `number` |  | Only used with some values of the other fields. | دست‌کم چند پیکسل دور از آن گروه |
| `apart` | `number` |  | At least this far (edge to edge, px) from every object sharing a group with the prefab. | فاصله از هم‌گروه‌هایش |
| `maxNearby` | `number` |  | At most `maxNearby` of its own kind with their middles within `nearbyRadius` px (300) of its middle. | حداکثر چند هم‌گروه در اطراف |
| `nearbyRadius` | `number` |  | When absent: `300`. Only used with some values of the other fields. | اطراف یعنی تا چند پیکسل |
| `clearOf` | `string` |  | Never overlapping any object of this group (walls, water), even with ifNoRoom "anyway". Is the name of a group (tag). | روی این گروه ساخته نشود |
| `tries` | `number` |  | Places tried before giving up (1–50, default 12). When absent: `12`. | چند جا را امتحان کند |
| `ifNoRoom` | `'skip' \| 'anyway'` |  | When no place passes: "skip" (default: nothing is made, and the lab says why) or "anyway" (the try breaking the fewest of minDistance/apart/maxNearby; never past maxAlive, never inside clearOf). One of: `skip`, `anyway`. When absent: `"skip"`. | اگر جایی پیدا نشد |
| `scatter` | `number` |  | Each try moves the place up to this many px from where it would be. | پخش کردن |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"spawner","prefabs":["bullet"],"minInterval":1,"maxInterval":2,"spreadX":0,"spreadY":0,"everyDistance":0}
```

Related: [lifetime](#behavior-lifetime).

### lifetime
<a id="behavior-lifetime"></a>

**Disappears on its own after a while.**

In the editor: «عمر کوتاه» (group «ساختن و از بین رفتن»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `seconds` | `number` | yes | Editor range 0.1 to 30, step 0.1. | چند ثانیه بماند |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"lifetime","seconds":2}
```

Related: [spawner](#behavior-spawner).

### animate
<a id="behavior-animate"></a>

**An animation made of keys on a timeline: between one key and the next the object moves, turns, grows and fades smoothly. loop: starts over; bounce: plays forward and back; once: stops on the last key.** It adds to wherever the object is, so it can walk and bob at once. Not for objects with real physics.

In the editor: «انیمیشن (خط زمان)» (group «جلوه‌ی ظاهری»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `keys` | `AnimKey[]` | yes |  |  |
| `pivot` | `{ x: number; y: number }` |  | The point it turns and grows about, as shares of its box (0.5, 0.5 is its middle; 0.5, 0 the middle of its top, like a shoulder). For cut-out characters. |  |
| `repeat` | `'loop' \| 'bounce' \| 'once'` | yes | One of: `loop`, `bounce`, `once`. | تکرار |
| `ease` | `'linear' \| 'smooth'` | yes | One of: `linear`, `smooth`. | حرکت بین کلیدها |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"animate","repeat":"loop","ease":"smooth","keys":[{"t":0,"x":0,"y":0,"angle":0,"scale":1,"opacity":1},{"t":1,"x":0,"y":-24,"angle":0,"scale":1,"opacity":1},{"t":2,"x":0,"y":0,"angle":0,"scale":1,"opacity":1}]}
```

Related: [particles](#behavior-particles), [light](#behavior-light), [rotate](#behavior-rotate), [pulse](#behavior-pulse), [blink](#behavior-blink), [trail](#behavior-trail).

### particles
<a id="behavior-particles"></a>

**A steady stream of small particles coming from the object: fire and smoke rise from it, rain and snow fall from across its whole width, sparkles twinkle over it, bubbles drift up, confetti bursts out.** Looks only: nothing can touch them.

In the editor: «ذرات: آتش، دود، باران…» (group «جلوه‌ی ظاهری»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `preset` | `ParticlePreset` | yes | One of: `fire`, `smoke`, `rain`, `snow`, `sparkle`, `bubbles`, `confetti`, `embers`, `leaves`, `dust`, `magic`, `hearts`, `steam`, `electric`, `portal`, `waterfall`, `fireflies`, `stars`, `drip`, `sparks`, `petals`, `feathers`, `poison`, `frost`, `glitter`, `coins`, `ash`, `rainbow`, `splash`, `sand`. | چه جور ذره‌ای |
| `onGroundMove` | `boolean` |  | Emit during play only while travelling across a supporting surface. When absent: `false`. | فقط هنگام حرکت روی زمین |
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ |
| `rate` | `number` | yes | Particles per second. Editor range 1 to 120, step 1. | چند تا در ثانیه |
| `size` | `number` | yes | Size of one particle, in pixels. Editor range 2 to 60, step 1. | اندازه‌ی هر ذره |
| `speed` | `number` | yes | 1 is the stream's own speed, 2 twice as fast. Editor range 0.2 to 3, step 0.1. | سرعت |
| `curves` | `{ size?: VfxCurve; alpha?: VfxCurve; speed?: VfxCurve; spin?: VfxCurve; color?: VfxColorCurve }` |  | Lifetime curves (milestone 2, D1): each replaces the preset's own change of that property over a particle's life. `size`: a multiple of `size` (from 1 to 0: shrinks away); `alpha`: 0 to 1; `speed`: a multiple of its starting speed (from 1 to 0.2: slows down); `spin`: degrees a second; `color`: from one colour to another. Each is a number, or {"from", "to", "mid"?, "ease"?} with eases linear, in, out, inOut, back; any point may be a random [low, high] range, picked once per particle. No code: plain numbers only. |  |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"particles","preset":"fire","color":"#ff9100","rate":40,"size":16,"speed":1}
```

Related: [spin](#action-spin), [animate](#behavior-animate), [light](#behavior-light), [rotate](#behavior-rotate), [pulse](#behavior-pulse), [blink](#behavior-blink), [trail](#behavior-trail).

### light
<a id="behavior-light"></a>

**Lights up a circle around the object when the scene is dark (`Scene.darkness`), optionally in a colour and flickering like a flame.**

In the editor: «نور» (group «جلوه‌ی ظاهری»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `radius` | `number` | yes | How far the light reaches, in pixels. Editor range 30 to 800, step 10. | تا کجا روشن کند |
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ نور |
| `flicker` | `boolean` | yes |  | مثل شعله بلرزد |
| `shadowTag` | `string` |  | Objects of this group (walls, pillars) block the light and cast shadows behind them; their own faces toward it are lit. Empty for none. Is the name of a group (tag). When absent: `""`. | سایه‌ی این گروه بیفتد |
| `shadowLength` | `number` |  | How far behind a wall its shadow reaches, in pixels; past it the light goes on (item 5). 0 or absent: as far as the light. Editor range 0 to 800, step 10. When absent: `0`. Only used with some values of the other fields. | سایه تا کجا برود |
| `shadowSoftness` | `number` |  | How soft the edges of the shadows are, in pixels of blur (item 5). 0 or absent: sharp. Editor range 0 to 40, step 1. When absent: `0`. Only used with some values of the other fields. | نرمی لبه‌ی سایه |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"light","radius":220,"color":"#ffffff","flicker":false,"shadowSoftness":8}
```

Related: [animate](#behavior-animate), [particles](#behavior-particles), [rotate](#behavior-rotate), [pulse](#behavior-pulse), [blink](#behavior-blink), [trail](#behavior-trail).

### rotate
<a id="behavior-rotate"></a>

**Spins around its center.** Looks only; the collision box does not turn.

In the editor: «چرخش» (group «جلوه‌ی ظاهری»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `speed` | `number` | yes | Degrees per second. Editor range -720 to 720, step 10. | سرعت چرخش |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"rotate","speed":90}
```

Related: [animate](#behavior-animate), [particles](#behavior-particles), [light](#behavior-light), [pulse](#behavior-pulse), [blink](#behavior-blink), [trail](#behavior-trail).

### pulse
<a id="behavior-pulse"></a>

**Grows and shrinks gently, to draw the eye to a button or a prize.**

In the editor: «تپش» (group «جلوه‌ی ظاهری»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `amount` | `number` | yes | How much bigger it gets: 0.2 is a fifth larger. Editor range 0.05 to 0.6, step 0.05. | چقدر بزرگ شود |
| `seconds` | `number` | yes | Editor range 0.2 to 5, step 0.1. | هر تپش چند ثانیه |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"pulse","amount":0.15,"seconds":1}
```

Related: [animate](#behavior-animate), [particles](#behavior-particles), [light](#behavior-light), [rotate](#behavior-rotate), [blink](#behavior-blink), [trail](#behavior-trail).

### blink
<a id="behavior-blink"></a>

**Fades in and out.**

In the editor: «چشمک زدن» (group «جلوه‌ی ظاهری»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `seconds` | `number` | yes | Time for one fade out and back. Editor range 0.2 to 5, step 0.1. | هر چشمک چند ثانیه |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"blink","seconds":1}
```

Related: [animate](#behavior-animate), [particles](#behavior-particles), [light](#behavior-light), [rotate](#behavior-rotate), [pulse](#behavior-pulse), [trail](#behavior-trail).

### trail
<a id="behavior-trail"></a>

**Leaves a fading trail of dots behind it, like rocket smoke.** Looks only.

In the editor: «دنباله» (group «جلوه‌ی ظاهری»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ |
| `size` | `number` | yes | Diameter of each dot. Editor range 4 to 60, step 1. | اندازه‌ی نقطه‌ها |
| `rate` | `number` | yes | Dots per second. Editor range 5 to 60, step 1. | چند نقطه در ثانیه |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"trail","color":"#ffffff","size":18,"rate":30}
```

Related: [animate](#behavior-animate), [particles](#behavior-particles), [light](#behavior-light), [rotate](#behavior-rotate), [pulse](#behavior-pulse), [blink](#behavior-blink).

### streak
<a id="behavior-streak"></a>

**A ribbon of light following the object (a dash, a thrown blade, a comet): wide at the object, narrowing and fading over `seconds`.** `when`: "always", "moving" (faster than 20 px/s), "fast" (faster than `speed` px/s) or "dashing" (during a `dash`). The same look at any frame rate (a sample every `minDistance` px). A jump further than 260 px in one step (a teleport) starts a new ribbon instead of drawing a line across the screen. When the object is hidden or stops, no new ribbon is drawn and the old one fades; when it is destroyed, the ribbon fades and is let go. Visual only: nothing touches it.

In the editor: «نوار نور پشت سر» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `color` | `string` | yes | Is a colour, "#rrggbb". | رنگ |
| `endColor` | `string` |  | Is a colour, "#rrggbb". When absent: `""`. | رنگ انتها |
| `width` | `number` | yes | Editor range 2 to 80, step 1. | پهنا |
| `seconds` | `number` | yes | Editor range 0.05 to 1, step 0.05. | درازا (ثانیه) |
| `when` | `'always' \| 'moving' \| 'fast' \| 'dashing'` |  | One of: `always`, `moving`, `fast`, `dashing`. When absent: `"moving"`. | کی |
| `speed` | `number` |  | Editor range 100 to 2000, step 50. When absent: `400`. Only used with some values of the other fields. | از چه سرعتی |
| `blend` | `VfxBlend` |  | One of: `add`, `normal`. When absent: `"add"`. | درخشان (روی هم روشن‌تر) |
| `minDistance` | `number` |  |  |  |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"streak","color":"#7fe7ff","endColor":"#2a6cff","width":18,"seconds":0.25,"when":"moving","blend":"add"}
```

Related: [interactable](#behavior-interactable), [attack](#behavior-attack), [signpost](#behavior-signpost), [afterimage](#behavior-afterimage).

### afterimage
<a id="behavior-afterimage"></a>

**Afterimages: copies of the object left behind it as it moves, each fading over `fade` seconds; one every `every` seconds while `when` holds (as streak: "always", "moving", "fast", "dashing"), at most `count` at once.** A picture's copies show the frame it had (its animation); a shape's copy is its shape; anything else, a plain box. `color` tints them ("" keeps the object's colours); `alpha` is how strong each starts. Drawn behind the object. Visual only: never an object of the game, nothing touches them, no rule sees them.

In the editor: «سایه‌های پشت سر» (group «بقیه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `every` | `number` | yes | Editor range 0.02 to 0.3, step 0.01. | هر چند ثانیه یکی |
| `fade` | `number` | yes | Editor range 0.05 to 1, step 0.05. | چقدر بماند |
| `count` | `number` | yes | Editor range 1 to 12, step 1. | حداکثر چندتا |
| `color` | `string` |  | Is a colour, "#rrggbb". When absent: `""`. | رنگ (خالی: رنگ خودش) |
| `alpha` | `number` |  | Editor range 0.1 to 1, step 0.05. When absent: `0.5`. | پررنگی |
| `when` | `'always' \| 'moving' \| 'fast' \| 'dashing'` |  | One of: `always`, `moving`, `fast`, `dashing`. When absent: `"moving"`. | کی |
| `speed` | `number` |  | Editor range 100 to 2000, step 50. When absent: `400`. Only used with some values of the other fields. | از چه سرعتی |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"afterimage","every":0.04,"fade":0.25,"count":6,"color":"#7fe7ff","alpha":0.5,"when":"dashing"}
```

Related: [every](#trigger-every), [interactable](#behavior-interactable), [attack](#behavior-attack), [signpost](#behavior-signpost), [streak](#behavior-streak).

### scrollImage
<a id="behavior-scrollimage"></a>

**The object's picture repeats to fill it and slides steadily, for moving ground or sky.** Needs an image.

In the editor: «تصویر روان» (group «جلوه‌ی ظاهری»). Needs an object with a picture.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `vx` | `number` | yes | Editor range -1500 to 1500, step 10. | سرعت افقی |
| `vy` | `number` | yes | Editor range -1500 to 1500, step 10. | سرعت عمودی |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"scrollImage","vx":-200,"vy":0}
```

Related: [animate](#behavior-animate), [particles](#behavior-particles), [light](#behavior-light), [rotate](#behavior-rotate), [pulse](#behavior-pulse), [blink](#behavior-blink).

### slider
<a id="behavior-slider"></a>

**Makes this object a slider knob that the finger moves along an object of `trackTag`: it sets a game value from `min` to `max`, or the volume of the sounds or the music.**

In the editor: «دستگیره‌ی اسلایدر» (group «منو و دکمه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `trackTag` | `string` | yes | Is the name of a group (tag). | ریلش (گروه) |
| `sets` | `'value' \| 'effects' \| 'music'` | yes | One of: `value`, `effects`, `music`. | چه چیزی را تنظیم کند |
| `variable` | `string` | yes | Is the name of one of the game's number values (project.variables). Only used with some values of the other fields. | کدام مقدار |
| `min` | `number` | yes | Only used with some values of the other fields. | کمترین (سمت چپ) |
| `max` | `number` | yes | Only used with some values of the other fields. | بیشترین (سمت راست) |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"slider","trackTag":"track","sets":"value","variable":"score","min":0,"max":100}
```

Related: [layout](#behavior-layout).

### layout
<a id="behavior-layout"></a>

**Lays the objects of group `tag` out in the middle of this object (a panel), in a row or a column with even gaps: menu buttons, level choices.**

In the editor: «چیدن در ردیف یا ستون» (group «منو و دکمه»).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `tag` | `string` | yes | Is the name of a group (tag). | اشیای کدام گروه |
| `direction` | `'row' \| 'column'` | yes | One of: `row`, `column`. | چطور |
| `gap` | `number` | yes | Editor range 0 to 200, step 2. | فاصله |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"layout","tag":"menuButton","direction":"column","gap":24}
```

Related: [slider](#behavior-slider).

### custom
<a id="behavior-custom"></a>

**One of the game's custom behaviors (item 3 of the 2026-11-27 roadmap): `behavior` is the id of a `CustomBehavior` in `project.customBehaviors`.** Its rules run for this object, with "this object" meaning it; `settings` are this object's own numbers for the behavior's settings (one left out keeps the behavior's own).

In the editor: «رفتار خودت».

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `behavior` | `string` | yes |  |  |
| `settings` | `Record<string, number>` |  |  |  |
| `onlyIn` | `number[]` |  | Works only while the object's own value `state` is one of these numbers; absent: always. |  |

Example:

```json
{"type":"custom","behavior":"bob","settings":{"height":40}}
```


## Visuals

An object's `visual`: how it is drawn.

### terrain
<a id="visual-terrain"></a>

**Ground drawn as a hilly surface across the object's box: `heights` are how far down the surface is at evenly spaced points.**

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `color` | `string` | yes |  |  |
| `heights` | `number[]` | yes | Surface heights measured down from the top, at equally spaced x positions, in fractions of the box. |  |

Example:

```json
{"kind":"terrain","color":"#5d8c3a","heights":[0.3,0.2,0.4,0.25]}
```

### rect
<a id="visual-rect"></a>

**A box in a colour, with round corners (`radius`), shading and an outline if wanted.**

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `color` | `string` | yes |  |  |
| `radius` | `number` |  |  |  |
| `shade` | `boolean` |  | Lit from above: lighter at the top, darker at the bottom, with a soft shine, so it looks solid instead of flat. |  |
| `outline` | `string \| null` |  | A line around it in this colour; null or absent for none. |  |

Example:

```json
{"kind":"rect","color":"#43a047","radius":12,"shade":true}
```

### ellipse
<a id="visual-ellipse"></a>

**An ellipse in a colour (a circle in a square box).**

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `color` | `string` | yes |  |  |
| `shade` | `boolean` |  |  |  |
| `outline` | `string \| null` |  |  |  |

Example:

```json
{"kind":"ellipse","color":"#ffd54a","outline":"#b8860b"}
```

### image
<a id="visual-image"></a>

**A picture (an image asset), animated if wanted: frames in turn, and poses for moving, being in the air and being hurt.**

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `asset` | `string` | yes | Key into GameProject.assets. |  |
| `frames` | `string[]` |  | More images shown in turn after `asset`, making an animation. All should be the same size. |  |
| `fps` | `number` |  | Animation speed, in images per second. |  |
| `moveFrames` | `string[]` |  | Pictures shown instead while the object is moving sideways, such as a run cycle. |  |
| `airFrames` | `string[]` |  | Pictures shown instead while an object with a body is off the ground, such as a jump pose. |  |
| `hurtFrames` | `string[]` |  | Shown briefly after damage, before movement poses. |  |
| `faces` | `{ down: string[]; up: string[]; left: string[]; right: string[] }` |  | Seen from above (no gravity): one set of pictures for each way it can face. The first of a set is it standing, the whole set is it walking that way; it keeps facing the way it last went. Used instead of `frames`, `moveFrames` and `flip`. Character sheets seen from above come with these four columns. |  |
| `flip` | `boolean` |  | Mirrors the picture when the object moves left, so a character drawn facing right always faces where it is going. |  |
| `frameBy` | `string` |  | Instead of animating, shows the picture whose number is this value of the object: 0 the first, 1 the next. A card shows its back at 0 and its face at 1. The pictures are `asset` then `frames`: with {"asset":"back","frames":["face"]}, 0 is "back" and 1 is "face" (do not repeat `asset` in `frames`). |  |
| `once` | `boolean` |  | Plays the animation through once and holds its last picture, like an explosion. |  |
| `crop` | `{ x: number; y: number; w: number; h: number }` |  | Shows only this part of the picture, as fractions of it (0 to 1): a piece of something broken, one picture of a sheet. |  |
| `repeat` | `'x' \| 'y'` |  | Repeats the picture to fill the object instead of stretching it: sideways (fitted to the height) or downward (fitted to the width). One of: `x`, `y`. |  |
| `calm` | `boolean` |  | A decorative idle animation: with reduced motion on, only the first picture shows (presentation recipes set this). |  |
| `blend` | `number` |  | Seconds over which one animation fades into the next (resting → running → jumping) instead of a hard cut. |  |
| `grow` | `number` |  | Draws the picture this many times larger than the object, around its centre (1 to 3, default 1). Only the picture grows: the collision box, hitboxInset and every distance rule keep the object's own size. Presentation uses it so a 56-unit character still reads on a phone. |  |
| `slice` | `{ left: number; top: number; right: number; bottom: number }` |  | Nine-slice, for panels and buttons: this many pixels of the picture on each side keep their size (the corners never blur or stretch); the edges stretch one way and the middle both ways. |  |

Example:

```json
{"kind":"image","asset":"hero","flip":true}
```

### text
<a id="visual-text"></a>

**Words on the screen; {name} in them shows a value as the game runs.** The object's x is the start, middle or end of the letters by `align`; its y their top. Its width and height are 0.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `text` | `string` | yes | May contain {variable} names, replaced with their values while the game runs (a text value's text too). Formats: {name:time} shows a number of seconds as a clock, minutes and seconds (65 → "1:05", 180 → "3:00"); {name:int} drops what follows the decimal point. A name of the object's own value comes first. A line break: \n in the JSON string ("TWO\nLINES"); each line keeps to `align`, and the text grows down from its y. |  |
| `color` | `string` | yes |  |  |
| `size` | `number` | yes |  |  |
| `weight` | `'normal' \| 'bold'` |  | One of: `normal`, `bold`. |  |
| `font` | `(typeof FONTS)[number]` |  | One of FONTS instead of the game's own font, e.g. a title in Kenney Future. One of: `Fredoka`, `Bangers`, `Press Start 2P`, `Kenney Future`, `DM Sans`. |  |
| `align` | `'left' \| 'center' \| 'right'` |  | Which point of the text sits at the object's x: its start, middle or end. One of: `left`, `center`, `right`. |  |
| `outline` | `string \| null` |  | Color of a line drawn around the letters, so text stays readable over any background; null for none. |  |
| `shadow` | `boolean` |  | A soft shadow under the letters. |  |

Example:

```json
{"kind":"text","text":"Score {score}","color":"#ffffff","size":48,"align":"center","outline":"#000000"}
```

### bar
<a id="visual-bar"></a>

**A bar that fills in proportion to a variable, such as health or progress.** The object's size is the full bar.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `variable` | `string` | yes |  |  |
| `max` | `number` | yes | The value at which the bar is full. |  |
| `maxVariable` | `string` |  | Full at this game value instead of `max` (gap 12 of Night Survivors): a health bar full at maxHp. |  |
| `color` | `string` | yes |  |  |
| `back` | `string` | yes | Color of the empty part. |  |

Example:

```json
{"kind":"bar","variable":"lives","max":3,"color":"#43a047","back":"#1b3a4b"}
```

### tiles
<a id="visual-tiles"></a>

**A level painted on a grid, like a tilemap.** Each filled cell becomes a solid block during play; side-by-side cells of one kind are joined into one long block so that a big level stays light on a weak phone. The object's width and height are the grid's: columns × cell and rows × cell.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `cell` | `number` | yes | Side of one cell, in pixels. |  |
| `rows` | `string[]` | yes | One string per row, top to bottom. Each character is a key of `kinds`; "." is an empty cell. |  |
| `kinds` | `Record<string, TileKind>` | yes | What each character paints, keyed by that one character. |  |

**TileKind**: What one character of a tile map paints. A cell stops a body only through its groups: the map object's own `tags` plus the kind's `tags`, matched against the body's `solidTag`. So water or lava drawn in the map, which the hero must fall into, goes in a second map object whose own groups are not the hero's solid group (and its kind's tags name the danger, or an invisible box under the surface does).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `autotile` | `string[]` |  | Autotile: sixteen pictures, one for each way its neighbours can be filled, index = top 1 + right 2 + bottom 4 + left 8 (a filled cell of any kind counts): 0 a block alone, 15 the middle, 5 a column, 10 a row… A missing one uses `asset`. Like Kenney's terrain sets (block, top, top_left, center, …). |  |
| `joins` | `string[]` |  | The kinds (their keys in this map) an autotile set joins up with, as if they were its own; others give it an edge, so stone set into grass shows its own border. Not said: every filled cell joins (flagship Phase E). |  |
| `name` | `string` | yes | Shown in the editor only. |  |
| `color` | `string` | yes |  |  |
| `asset` | `string` |  | A picture drawn in each cell instead of the colour. |  |
| `tags` | `string[]` | yes | Groups every cell of this kind belongs to, on top of the map's own groups. |  |
| `separate` | `boolean` |  | Each cell stays an object of its own, for coins or bricks that are taken away one at a time. |  |
| `slope` | `'rise' \| 'fall'` |  | Each cell is a ramp. Ramps are always separate. One of: `rise`, `fall`. |  |
| `style` | `TileStyle` |  | What the cells are made of, drawn with texture and light; 'flat' or absent for the plain colour. One of: `flat`, `grass`, `dirt`, `stone`, `brick`, `wood`, `ice`, `metal`, `sand`, `snow`, `water`, `lava`, `shade`. |  |

Example:

```json
{"kind":"tiles","cell":64,"rows":["....","#..#","####"],"kinds":{"#":{"name":"Ground","color":"#6d4c41","tags":["ground"],"style":"grass"}}}
```

### bag
<a id="visual-bag"></a>

**The player's bag: a row of places, each showing one thing they carry (a variable with `item`) with its picture and, above one, how many.** Things fill the places in the order they were picked up. Laid out across the object if it is wider than tall, otherwise down it. Tapping a thing fires `useItem`.

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `slots` | `number` | yes | How many places it has; things beyond them wait until one is free. |  |

Example:

```json
{"kind":"bag","slots":4}
```

### input
<a id="visual-input"></a>

**A box the player types into (item 6 of the 2026-11-27 roadmap): a name, an answer, a code.** What is typed goes into a text value as it is typed; Persian runs right to left on its own. The trigger "the player confirms what they typed" fires on Enter (or the phone keyboard's go button).

| field | type | required | what it is | in the editor |
|---|---|---|---|---|
| `variable` | `string` | yes | The text value it shows and fills. |  |
| `placeholder` | `string` | yes | Shown faintly while it is empty, such as «اسمت را بنویس». |  |
| `size` | `number` | yes |  |  |
| `color` | `string` | yes |  |  |
| `background` | `string` | yes |  |  |
| `maxLength` | `number` |  | The most letters it takes; 0 or absent for no limit. |  |

Example:

```json
{"kind":"input","variable":"playerName","placeholder":"Your name","size":40,"color":"#000000","background":"#ffffff","maxLength":12}
```

## Amounts and formulas

Wherever a field takes an Amount, any of these may go:

| kind | shape | what it is | example |
|---|---|---|---|
| number | `number` | A fixed number. | `5` |
| variable | `{ variable: string }` | The value one of the game's number values has now. | `{"variable":"score"}` |
| random | `{ random: [number, number] }` | A whole number picked at random between the two limits (both may come), each time it is used. | `{"random":[1,6]}` |
| count | `{ count: string; where?: ValueCheck }` | How many objects of a group there are right now; with `where`, only those whose own value passes the test. | `{"count":"enemy"}` |
| value | `{ value: string; of: Target }` | One of an object's own values. | `{"value":"open","of":"first"}` |
| sensor | `{ sensor: 'tiltX' \| 'tiltY' }` | How far the phone is tilted (item 6), from -1 to 1: to the left and right (x), or toward and away (y). | `{"sensor":"tiltX"}` |
| pointer | `{ pointer: PointerField }` | Event pointer number; x/y in world units, screenX/Y in design-screen units, duration in seconds. | `{"pointer":"x"}` |
| hit | `{ hit: HitField }` | Numeric contact data in a sweep callback; no current hit gives0. | `{"hit":"fraction"}` |
| formula | `{ formula: string }` | Worked out from values, e.g. "(6 + 3 * up.wand) * might": the names of the game's values, `first.`/`second.`/`self.` values of the rule's objects, numbers, + - * / %, comparisons (1 or 0) and functions such as min, max, round and random (src/runtime/formula.ts). | `{"formula":"score * 2 + lives"}` |

Formulas (`{"formula": "…"}`): operators `+` `-` `*` `/` `%` `<` `<=` `>` `>=` `==` `!=`; functions `min`, `max`, `abs`, `round`, `floor`, `ceil`, `sqrt`, `sin`, `cos`, `angle`, `dist`, `clamp`, `random`, `pick`. Names are the game's values; `first.hp`, `second.x` and `self.speed` read objects of the rule; `lvl[pick]` is `lvl.3` when pick is 3.

## Names the engine knows

- **sounds**: `jump`, `coin`, `hit`, `win`, `lose`, `click`, `pop`, `laser`, `boom`, `powerup`, `bounce`, `tick`, `knock`, `clang`, `thud`, `shatter`, `squeak`, `slash`, `whoosh`, `puff`, `splash`, `ripple`, `drip`, `bubble`, `chime`, `sparkle`, `bell`, `tap`, `pluck`, `bonk`, `servo`, `beep`, `zap`, `rustle`, `crunch`, `magic`
- **music**: `music:happy`, `music:adventure`, `music:calm`, `music:tense`, `music:mystery`, `music:dungeon`, `music:orbit`, `music:forest`
- **skies**: `none`, `day`, `sunset`, `night`, `space`, `underwater`, `forest`, `desert`, `city`, `cave`, `snow`, `dusk`, `dawn`, `mist`, `twilight`
- **weathers**: `none`, `rain`, `storm`, `snow`, `leaves`, `embers`, `fog`, `sand`
- **looks**: `none`, `warm`, `cold`, `gray`, `old`, `night`, `dream`, `vivid`
- **retros**: `none`, `pixel`, `crt`, `film`
- **tileStyles**: `flat`, `grass`, `dirt`, `stone`, `brick`, `wood`, `ice`, `metal`, `sand`, `snow`, `water`, `lava`, `shade`
- **eases**: `smooth`, `linear`, `in`, `out`, `bounce`, `elastic`, `back`
- **fonts**: `Fredoka`, `Bangers`, `Press Start 2P`, `Kenney Future`, `DM Sans`
- **effects**: `blur (strength: 0–30, 6)`, `motionBlur (x: -100–100, 30; y: -100–100, 0)`, `adjust (brightness: 0–3, 1.2; contrast: 0–3, 1; saturation: 0–3, 1; gamma: 0.1–3, 1)`, `hue (hue: -180–180, 90; saturation: -1–1, 0; lightness: -1–1, 0)`, `grayscale (no settings)`, `tint (color: a colour, #ff3b3b; alpha: 0–1, 0.35)`, `outline (thickness: 1–12, 3; color: a colour, #ffffff)`, `glow (distance: 2–40, 14; strength: 0–8, 2.5; color: a colour, #ffe066)`, `shadow (distance: 0–40, 8; blur: 0–10, 3; alpha: 0–1, 0.5; color: a colour, #000000)`, `bevel (thickness: 1–12, 3; rotation: 0–360, 45)`, `emboss (strength: 0–20, 5)`, `pixelate (size: 2–40, 8)`, `ascii (size: 4–30, 8)`, `dots (scale: 0.3–3, 1; angle: 0–10, 5)`, `hatch (no settings)`, `crt (curvature: 0–10, 1; lineWidth: 0–5, 1; noise: 0–1, 0.1)`, `film (sepia: 0–1, 0.3; noise: 0–1, 0.3; scratch: -1–1, 0.5)`, `glitch (slices: 2–30, 8; offset: 0–200, 40)`, `split (amount: 0–30, 6)`, `bulge (radius: 10–800, 200; strength: -1–1, 0.6)`, `noise (noise: 0–1, 0.4)`, `bloom (threshold: 0–1, 0.5; bloomScale: 0–3, 1; brightness: 0–3, 1)`, `rays (angle: -60–60, 30; gain: 0–1, 0.5; lacunarity: 0–5, 2.5)`, `reflection (boundary: 0–1, 0.6)`, `clouds (strength: 0–1, 0.5; noiseScale: 1–30, 10)`
