#!/usr/bin/env node
// Tools for an agent (or a person) making a game for Bazisaz as a project file. See AGENTS-GAMES.md.
//
//   node scripts/game.mjs preflight                              verify that the built editor and player really work
//   node scripts/game.mjs playtest <file.json> --out <folder> [--scene play4] [--set level=20,char=2] [--seed 7] [--picture-scale 2]     persistent lab: JSON-line operations on stdin; records and screenshots in folder; --scene/--set start there (a fixture start, recorded as such)
//        [--script <data-only-test.json>] [--layout design|phone-landscape|phone-portrait] [--fps 60|30|20|15] [--adaptive-graphics]
//   node scripts/game.mjs new <genre|blank> <file.json>        start from a finished genre game, or an empty one
//   node scripts/game.mjs check <file.json> [--restricted]      what stops it from running; what the editor warns about;
//                                                               --restricted: also refuse pictures/sounds not from the library
//   node scripts/game.mjs shots <file.json> [--out dir] [--seconds 2]
//                                                               a picture of every scene, on a design-shaped and a tall phone
//   node scripts/game.mjs run <file.json> [--scene <name|id>] [--seconds 10] [--hold ArrowRight,Space]
//                             [--tap x,y] [--tap-every 0.5]     plays it without a screen and says what happened
//   node scripts/game.mjs levels <file.json> <scene name|id> <count> [--seed 7] [--out file.json]
//                                                               harder levels after a scene, as the editor's level maker makes them
//   node scripts/game.mjs library [pictures|parts] [--search "a gate"]
//                                                               the pictures (Kenney's pack found by what you want) and parts
//   node scripts/game.mjs picture <file.json> <picture id>      stores a library picture in the game; prints the visual to use
//   node scripts/game.mjs sounds [--search "kill"]              built-in effects and music, and Kenney's recordings, by intent
//   node scripts/game.mjs sound <file.json> <kenney:id|arcade:id> stores a recording (Kenney's or the curated library's)
//   node scripts/game.mjs audio-profile <file.json> <profile> [--music] [--set hit=arcade:neon-hit,...]
//                                                               puts an audio profile on the game (mix + moment sounds)
//   node scripts/game.mjs encounter <file.json> <gentle|fair|intense> --enemy <group> --player <group> [--scene id]
//   node scripts/game.mjs effects [name] [--style neon] [--game file.json]
//                                                               the visual-effects library (presets, styles, part kinds), or
//                                                               one preset (or the game's effect) in full, in a style
//   node scripts/game.mjs vfx-style <file.json> <clean|neon|retro|minimal|fantasy|pixel|none>
//                                                               the game's effects style: its moments then play the library's effects
//                                                               (a rule's own vfx of the same kind on the same object replaces the moment's)
//   node scripts/game.mjs style <file.json> <classic|minimal> [--out file.json]
//                                                               the whole game in a style: its pictures drawn again, minimal skies...
//   node scripts/game.mjs part <file.json> <scene name|id> <part id> [--at x,y]
//                                                               adds a ready-made part (score, hearts, pause menu, buttons...)
//   node scripts/game.mjs assets <file.json> --ids a,b [--fields metadata,palette,provenance]
//   node scripts/game.mjs art <file.json> <pack.json> [--out file.json]
//   node scripts/game.mjs art-library [pack-id] [--view side] [--words "space shooter"]   the CC0 picture and sound packs to build from (docs/agents/art-library.md)
//   node scripts/game.mjs art-library find [words] [--pack id] [--view side] [--kind picture|sound] [--limit 40]   files by name (no words: all of --pack)
//   node scripts/game.mjs art-library sheet <art-library/pack/folder> [--out sheet.png] [--from 0] [--max 48]     a labelled picture of them, to look at
//   node scripts/game.mjs batch <file.json> <operations.json> [--dry-run] [--out file.json]
//                                                               atomic declared edits; JSON result, no write on failure
//   node scripts/game.mjs solve <file.json> <plan.json> [--set room=3] [--seconds 300] [--max-states 100000] [--no-dead-ends] [--json]   a puzzle's fewest moves, by the game's own rules (docs/agents/solve.md)
//   node scripts/game.mjs route <file.json> <route.json> [--scene id] [--hero id] [--set a=1] [--seconds 180] [--pictures dir] [--json]   a side-view level played by a route of steps (docs/agents/route.md)
//   node scripts/game.mjs autoplay <file.json> [plan.json] [--seconds 300] [--seed 7] [--skill 0.8] [--set a=1,b=2] [--scene id] [--pictures dir] [--values-out end.json] [--json]
//                                                               a ready-made player plays it from a few-line plan (docs/agents/autoplay.md)
//                                                               and says how it went: won/lost when, what took the health, values over time
//   node scripts/game.mjs replay <file.json> <recording.json> [--mode exact|compatible|experimental] [--mark m1 [--window 180]]
//                                                               M3.C: play a human recording again; with --mark, the state there
//        [--propose out.regression.json --assert '[{"path":"variables.oil","op":">","value":0}]' --expected .. --failing ..]
//   node scripts/game.mjs export-web <file.json> --out <game.zip> [--recording] [--check]
//   node scripts/game.mjs present <file.json> [req.json] [--suggest "a boat on a river"] [--dry-run]
//                                                              M4.A: one call gives the game its look and sound (theme, drawn identities, audio)
//   node scripts/game.mjs environment <file.json> <req.json> [--dry-run]   (req: {"scene":"Play","kind":"river|meadow|space|city|cave|arena","theme":"candy-cartoon"})
//                                                              a drawn background and decor for a scene
//   node scripts/game.mjs dress <file.json> [--out f.json] [--dry-run] [--theme id]   M4.B: ONE call gives the whole game a finished look (characters, enemies, shots, ground, buttons, cards, sound); never changes rules or hitboxes. export-web does it on a copy when every object is still a plain shape (--plain turns that off)
//   node scripts/game.mjs inspect-presentation <file.json>     plain stand-ins, flat scenes, default sounds: evidence + cheapest fix
//                                                               web export; --recording: opt-in recording TEST build (asks first)
//   node scripts/game.mjs design <file.json> [--plan plan.json] [--save]
//                                                               advisory design review (facts, plan, concerns, Lab checks, human
//                                                               questions; no score, never blocks); --save stores the plan in meta.design
//   node scripts/game.mjs structure [--genre one-touch] [--input hold] [--movement ..] [--objective collect]
//                                                               starting structure for a brief: genre skill, recipes, combinations
//   node scripts/game.mjs repairs [<file.json>] [--message "<a check line>"] [--diagnostic batch.op] [--field ..] [--block ..]
//                             [--symptom "sky null"] [--id <repair>] [--expand] [--inactive] [--history] [--format-version 3]
//                                                               verified repairs of known mistakes (never applied); with a file,
//                                                               for each problem check finds in it, or the query for that
//                                                               game's format version; --history also shows records for
//                                                               another version (labelled, not applicable)
//   node scripts/game.mjs controller <file.json> <scene name|id> <object id> <precise|action|adventure|heavy|topdown>
//                                                               how the player moves: writes a profile's values into its walker,
//                                                               jumper and steer (acceleration, stop, turn, air control, coyote,
//                                                               jump buffer, jump cut); `controller --list` explains each
//
// Needs `npm install` and `npm run build` first (it plays the built player and editor in headless Chrome).
import { standardAudit } from '../server/standard.mjs';
import { wantsDress } from '../server/dresspolicy.mjs';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { isKitAsset, expandRoles, expandOps, kitIds, kitLines, loadKit, pickKit, roleNames } from '../server/kits.mjs';
import { kitDress } from '../server/kitdress.mjs';
import { basename, resolve } from 'node:path';
import { CONTROLLER_PROFILES, controllerProfilesText, withControllerProfile } from '../server/authoring.mjs';
import { soundsText } from '../server/sounds.mjs';
import { suggestStructure } from '../server/learning.mjs';
import { findRepairs } from '../server/repairs.mjs';
import { markContext, proposeRegression, RECORDING_LIMITS, replayRecording, runRegression, validateRecording } from './recording.mjs';
import { blankGame, Engine, GENRES, isBuilt, NOT_BUILT, sceneOf } from './gametools.mjs';

const [command, ...rest] = process.argv.slice(2);
const SWITCHES = new Set(['restricted', 'dry-run', 'adaptive-graphics', 'no-profiling', 'help', 'list', 'save', 'expand', 'inactive', 'history']);
const flags = {};
const args = [];
for (let i = 0; i < rest.length; i++) {
  // Switches never take a value, so `check --restricted game.json` keeps game.json as the file (M3.B: Wispherd's report).
  if (rest[i].startsWith('--') && SWITCHES.has(rest[i].slice(2))) flags[rest[i].slice(2)] = 'yes';
  else if (rest[i].startsWith('--')) flags[rest[i].slice(2)] = rest[i + 1]?.startsWith('--') || rest[i + 1] === undefined ? 'yes' : rest[++i];
  else args.push(rest[i]);
}
function fail(message) {
  console.error(message);
  process.exit(1);
}
function usage(code = 1) {
  const lines = readFileSync(new URL(import.meta.url), 'utf8').split(/\r?\n/).slice(1);
  const end = lines.findIndex((line) => !line.startsWith('//'));
  const all = lines.slice(0, end).map((line) => line.replace(/^\/\/ ?/, ''));
  // A known command used wrongly: only its own lines, saying what it needs (not the whole help, whose last line is
  // about building and misled an agent who had only left out --out).
  let known = false;
  try { known = Boolean(command && Object.hasOwn(commands, command)); } catch { /* called before the command list exists */ }
  const own = code !== 0 && known ? all.filter((line) => line.includes(`game.mjs ${command} `)) : [];
  if (own.length) { console.error(`${command}: a file or a flag is missing or wrong. It is used like this:\n${own.join('\n')}`); process.exit(code); }
  const message = all.join('\n');
  if (code === 0) console.log(message);
  else console.error(message);
  process.exit(code);
}
function built() {
  if (!isBuilt()) fail(NOT_BUILT);
}
function load(file) {
  if (!file) usage();
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) fail(`No file at ${path}`);
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(`${file} is not JSON: ${error.message}`);
  }
  // M4.B-Final: {"visual":{"role":"enemy.fast"}} becomes a picture from the game's art kit (the file format never changes).
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.scenes)) {
    try {
      const made = expandRoles(parsed, typeof flags.kit === 'string' ? flags.kit : undefined);
      if (made.count) { rolesExpanded.set(file, made.count); return made.project; }
    } catch (error) { fail(`${file}: ${error.message}`); }
  }
  return parsed;
}
const rolesExpanded = new Map();
function save(file, project) {
  writeFileSync(resolve(process.cwd(), file), JSON.stringify(project, null, 1));
}
/** The engine (headless Chrome with the built editor) for one command, closed after it. */
async function withEngine(job) {
  built();
  const engine = new Engine();
  try {
    return await job(engine);
  } finally {
    await engine.close();
  }
}

async function cmdPreflight() {
  const report = await withEngine((engine) => engine.preflight());
  console.log(`Browser transport: ${report.transport}`);
  for (const name of ['editor', 'player']) {
    const result = report[name];
    console.log(`${result.ok ? 'PASS' : 'FAIL'} ${name}: ${result.url}${result.error ? '\n  ' + result.error : ''}`);
  }
  if (!report.editor.ok || !report.player.ok) process.exitCode = 1;
  else console.log('The editor and player are ready.');
}

/** A new game picks an art kit from its short description (or --kit) and prints its name, the roles and one example (<= 15 lines). */
function chosenKit(description) {
  const kit = pickKit({ meta: { name: description ?? '' }, scenes: [] }, typeof flags.kit === 'string' ? flags.kit : undefined);
  return kit;
}
async function cmdNew() {
  const [kind, file, description] = args;
  if (!kind || !file) usage();
  const kit = chosenKit(description);
  if (kind === 'blank') {
    const project = blankGame(basename(file).replace(/\.json$/i, '') || 'Game');
    project.meta.kit = kit.id;
    save(file, project);
    console.log(`Wrote an empty game to ${file}.`);
    return console.log(kitLines(kit).join('\n'));
  }
  // "tower" is a tower-climbing platformer; a tower defense starts from its base game (gap 1 of the Shrine Guard trial).
  if (/defen[cs]e|^td$/i.test(kind)) fail(`"new" has no tower defense. Start from the base game examples/base-games/shrine-guard/ (docs/agents/base-games.md) and read_guide genre-tower-defense.`);
  if (!GENRES.includes(kind)) fail(`No such genre "${kind}". The genres are: ${GENRES.join(', ')} ("tower" is a tower-climbing platformer) (or "blank"). Base games to start from: docs/agents/base-games.md.`);
  const project = await withEngine((engine) => engine.genre(kind));
  project.meta.kit = kit.id;
  save(file, project);
  console.log(`Wrote the ${kind} game to ${file}: ${project.scenes.length} scenes (${project.scenes.map((s) => s.name).join(', ')}).${kind === 'tower' ? ' (A tower-climbing platformer; for a tower defense start from examples/base-games/shrine-guard/.)' : ''}`);
  console.log(`Its pictures are drawn shapes: one call, node scripts/game.mjs dress ${file}, gives every object a picture from the ${kit.id} kit. For new objects write {"visual":{"role":"enemy.fast"}} (roles: ${roleNames(kit).join(' ')}).`);
}

async function cmdCheck() {
  const project = load(args[0]);
  const restricted = Boolean(flags.restricted);
  const [result, origins] = await withEngine(async (engine) => [await engine.agent('check', project), restricted ? await engine.agent('provenance', project) : []]);
  const foreign = origins.filter((a) => (a.origin === 'foreign' || a.origin === 'changed') && !isKitAsset(a.key, project.assets?.[a.key]));
  if (foreign.length) {
    console.log('Restricted mode: these pictures or sounds are not from the library or Kenney\'s pack (use `picture` instead):');
    for (const a of foreign) console.log(`  - ${a.key}: ${a.note}`);
  }
  if (result.problems.length || foreign.length) {
    if (!result.problems.length) process.exit(1);
    console.log('It cannot run:');
    for (const p of result.problems) console.log(`  - ${p}`);
    process.exit(1);
  }
  // M4.B-Final: roles written in the file become real pictures here, so what the agent sees is what runs.
  if (rolesExpanded.has(args[0])) { save(args[0], project); console.log(`Saved ${rolesExpanded.get(args[0])} role picture${rolesExpanded.get(args[0]) > 1 ? 's' : ''} as normal image visuals in ${args[0]}.`); }
  const plain = await plainGameplay(project);
  if (result.warnings.length) {
    console.log('It runs. The editor warns:');
    for (const w of result.warnings) console.log(`  - [${w.scene}] ${w.text}`);
  } else console.log(plain.length ? 'It runs. The editor has no warnings.' : 'It runs, and the editor has no warnings.');
  if (plain.length) {
    console.log(`Still a plain shape (it looks unfinished on a phone): ${plain.length}`);
    for (const p of plain.slice(0, 8)) console.log(`  - [${p.scene}] ${p.id}: use {"visual":{"role":"${p.role}"}}`);
    console.log(`Fix in one call: node scripts/game.mjs dress ${args[0]}  (kit: ${project.meta?.kit ?? 'chosen from the game'})`);
  }
  const std = standardAudit(project, await withEngine((e) => e.agent('cast', project)));
  console.log(`Standard (automatic): ${std.met} of ${std.total} met.`);
  for (const f of std.failed) console.log(`  - ${f.id}: ${f.fix}${f.detail ? ` [${f.detail}]` : ''}  (from: ${f.source})`);
  await checkPicture(project);
  if (result.quality?.length) {
    console.log('Quality notes (not errors; how it will likely feel, with how sure the check is):');
    for (const n of result.quality) console.log(`  - [${n.confidence}] ${n.en} Fix: ${n.fix}`);
  }
  // M4.A: one short line when the look or sound is still a placeholder (never an error; silenced by meta.presentation.intent "abstract").
  const look = await withEngine((engine) => engine.agent('inspectPresentation', project));
  if (look?.findings?.length && !project.meta?.kit) {
    const ids = [...new Set(look.findings.map((f) => f.id))].slice(0, 4).join(', ');
    console.log(`Look and sound: ${look.findings.length} finding${look.findings.length > 1 ? 's' : ''} (${ids}). Fix: node scripts/game.mjs dress ${args[0]}  (or present ${args[0]} --suggest "<what the game is>"; details: node scripts/game.mjs inspect-presentation ${args[0]}).`);
  }
}

const ENEMY_ROLE = { grunt: 'enemy.basic', swarmer: 'enemy.fast', brute: 'enemy.heavy', spitter: 'enemy.shooter' };
async function plainGameplay(project) {
  const cast = await withEngine((e) => e.agent('cast', project));
  const out = [];
  for (const e of cast.entries) {
    const role = e.role === 'player' ? 'hero' : e.role === 'enemy' && e.identity !== 'lookalike' ? (ENEMY_ROLE[e.identity] ?? 'enemy.basic') : e.role === 'projectile' ? 'shot' : e.role === 'pickup' ? 'pickup' : null;
    if (!role) continue;
    const sc = project.scenes.find((s) => s.id === e.scene);
    const o = sc && [...sc.objects, ...sc.prefabs].find((x) => x.id === e.id);
    // Invisible helpers (a hit area, an anchor, a wall foot: opacity 0 or hidden) are not unfinished art.
    if (o && o.visual.kind !== 'image' && o.visible !== false && (o.opacity ?? 1) > 0 && o.visual.color !== 'transparent' && !(o.behaviors ?? []).some((b) => b.type === 'spawner')) out.push({ scene: e.scene, id: e.id, role });
  }
  return out;
}
/** One picture of every scene on a tall phone, so the agent can look at what the player will see. */
async function checkPicture(project) {
  try {
    const shots = await withEngine((e) => e.shots(project, { seconds: 1, shapes: ['tall'] }));
    const ok = shots.filter((s) => s.png);
    if (!ok.length) return;
    const sheet = await withEngine((e) => e.sheet(ok.map((s) => s.png), { height: 640 }));
    const path = resolve(process.cwd(), args[0].replace(/\.json$/i, '') + '-check.png');
    writeFileSync(path, sheet);
    console.log(`LOOK AT THIS PICTURE before you finish: ${path}  (every scene on a tall phone: ${ok.map((s) => s.name).join(', ')}). Does the player stay visible, does the text fit, do the pictures match the game?`);
  } catch (error) { console.log(`(no check picture: ${String(error.message ?? error).slice(0, 120)})`); }
}

async function cmdShots() {
  const file = args[0];
  const project = load(file);
  const out = resolve(process.cwd(), flags.out ?? `${file.replace(/\.json$/i, '')}-shots`);
  mkdirSync(out, { recursive: true });
  const pictures = await withEngine((engine) => engine.shots(project, { seconds: Number(flags.seconds ?? 2) }));
  let failed = false;
  for (const shot of pictures) {
    if (!shot.png) {
      console.log(`${shot.name}: does not start: ${shot.refused}`);
      failed = true;
      continue;
    }
    const path = resolve(out, `${String(shot.index + 1).padStart(2, '0')}-${shot.name.replace(/[^\p{L}\p{N}]+/gu, '-')}-${shot.shape}.png`);
    writeFileSync(path, shot.png);
    console.log(`${path}${shot.errors.length ? `   errors: ${shot.errors.slice(0, 3).join(' | ')}` : ''}`);
    if (shot.errors.length) failed = true;
  }
  if (failed) process.exit(1);
}

async function cmdRun() {
  const project = load(args[0]);
  const scene = flags.scene ? sceneOf(project, flags.scene) : null;
  if (flags.scene && !scene) fail(`No scene called "${flags.scene}". The scenes are: ${project.scenes.map((s) => s.name).join(', ')}`);
  const plan = {
    seconds: Number(flags.seconds ?? 10),
    scene: scene?.id,
    hold: flags.hold ? flags.hold.split(',') : [],
    tap: flags.tap ? flags.tap.split(',').map(Number) : null,
    tapEvery: flags['tap-every'] ? Number(flags['tap-every']) : 0,
  };
  const report = await withEngine((engine) => engine.run(project, plan));
  if (report.refused) fail(`It does not start: ${report.refused}`);
  // Long runs say a lot: the first and last changes are kept.
  const lines = report.log.length > 80 ? [...report.log.slice(0, 40), `   ... ${report.log.length - 80} more ...`, ...report.log.slice(-40)] : report.log;
  for (const line of lines) console.log(line);
  console.log(`End: ${JSON.stringify(report.end)}`);
  if (report.errors.length) {
    console.log(`Errors in the page:\n  ${report.errors.slice(0, 5).join('\n  ')}`);
    process.exit(1);
  }
}

async function cmdLevels() {
  const [file, which, count] = args;
  if (!file || !which || !count) usage();
  const project = load(file);
  const scene = sceneOf(project, which);
  if (!scene) fail(`No scene called "${which}". The scenes are: ${project.scenes.map((s) => s.name).join(', ')}`);
  const made = await withEngine((engine) => engine.agent('levels', project, scene.id, Number(count), Number(flags.seed ?? 7)));
  const out = flags.out ?? file;
  save(out, made.project);
  console.log(`Wrote ${out}: ${made.project.scenes.length} scenes.`);
  for (const c of made.changes) console.log(`  ${c}`);
}

async function cmdStyle() {
  const [file, style] = args;
  if (!file || !['classic', 'minimal'].includes(style)) usage();
  const made = await withEngine((engine) => engine.agent('restyle', load(file), style));
  if (made.error) fail(made.error);
  const out = flags.out ?? file;
  save(out, made.project);
  console.log(`Wrote ${out} in the ${style} style.`);
}

async function cmdLibrary() {
  const which = args[0] ?? 'all';
  const [lib, found] = await withEngine(async (engine) => [await engine.agent('library'), flags.search ? await engine.agent('searchPictures', flags.search) : null]);
  if (which !== 'parts') {
    console.log(`KENNEY PICTURES (CC0; id — family: what it is; states)${flags.search ? ` for "${flags.search}"` : ''}:`);
    const pack = found ? found.map((id) => lib.pack.find((e) => e.id === id)) : lib.pack;
    for (const e of pack) console.log(`  ${e.id} — ${e.family}${e.kind !== 'frame' ? ` (${e.kind})` : ''}: ${e.about}${e.states ? `  states: ${Object.entries(e.states).map(([k, v]) => `${k}=${v}`).join(', ')}` : ''}`);
    if (found) return;
    console.log('PICTURES (id, natural size, category, animated?, Persian name):');
    for (const p of lib.pictures) {
      console.log(`  ${p.id.padEnd(18)} ${`${p.width}x${p.height}`.padEnd(9)} ${p.category.padEnd(10)} ${p.animated ? 'animated' : '        '}  ${p.name}`);
    }
  }
  if (which !== 'pictures') {
    console.log('PARTS (id: Persian title — what it adds, in Persian):');
    for (const p of lib.parts) console.log(`  ${p.id}: ${p.title} — ${p.about}`);
  }
}

/** Runs one of the editor's agent calls, which may throw (an unknown id): its message comes back instead. */
const agentCall = (name, ...input) => withEngine((engine) => engine.agent(name, ...input));

async function cmdPicture() {
  const [file, id] = args;
  if (!file || !id) usage();
  const made = await agentCall('picture', load(file), id);
  if (made.error) fail(`${made.error}. See: node scripts/game.mjs library pictures`);
  save(file, made.project);
  console.log(`Stored "${id}" in ${file}. Its natural size is ${made.width}x${made.height}. Give an object this visual:`);
  console.log(JSON.stringify(made.visual));
}

function cmdSounds() {
  console.log(soundsText(flags.search ?? args[0]));
}

async function cmdSound() {
  const [file, id] = args;
  if (!file || !id) usage();
  const made = await agentCall('useSound', load(file), id);
  if (made.error) fail(`${made.error}. See: node scripts/game.mjs sounds`);
  save(file, made.project);
  console.log(`Stored "${id}" in ${file}. Play it with: ${JSON.stringify(id.startsWith('arcade:music') ? { type: 'playMusic', music: made.key } : { type: 'playSound', sound: made.key })}`);
}

async function cmdAudioProfile() {
  const [file, id] = args;
  if (!file || !id) usage();
  const overrides = Object.fromEntries((flags.set ?? '').split(',').filter(Boolean).map((pair) => pair.split('=')));
  const made = await agentCall('audioProfile', load(file), id, overrides, Boolean(flags.music));
  if (made.error) fail(`${made.error}. See: node scripts/game.mjs sounds --search profile`);
  save(file, made.project);
  console.log(`Audio profile "${id}" put on ${file}.`);
  console.log(`Moments (meta.audio.sounds): ${Object.entries(made.sounds).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  console.log(`For rules (playSound): ${Object.entries(made.roles).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  console.log(`Music${flags.music ? ' (stored)' : ''}: ${Object.entries(made.music).map(([k, v]) => `${k}=${v}`).join(', ')}`);
}

async function cmdEncounter() {
  const [file, id] = args;
  if (!file || !id || !flags.enemy || !flags.player) {
    const profiles = await agentCall('encounterProfiles');
    console.log('Encounter profiles (spacing, spawning rules, attack turns, warning times):');
    for (const p of profiles) console.log(`  ${p.id}: ${p.about}`);
    usage();
  }
  const made = await agentCall('encounterProfile', load(file), id, flags.enemy, flags.player, flags.scene);
  if (made.error) fail(made.error);
  save(file, made.project);
  console.log(`Encounter profile "${id}" put on the group "${flags.enemy}" of ${file}:`);
  for (const line of made.changes) console.log(`  ${line}`);
}

async function cmdEffects() {
  const [name] = args;
  const project = flags.game ? load(flags.game) : null;
  const made = await agentCall('vfxLibrary', project, name, flags.style);
  if (made.error) fail(made.error);
  if (name) {
    console.log(JSON.stringify(made, null, 1));
    return;
  }
  console.log(`Visual-effects presets (play with {"type": "vfx", "effect": "<name>", "at": "first"}). Styles: ${made.styles.join(', ')}.`);
  for (const p of made.presets) console.log(`  ${p.name.padEnd(12)} ${p.seconds}s ${p.cost}/${p.intensity}${p.priority === 'critical' ? ' critical' : ''}: ${p.use}. ${p.look}.${p.limits ? ` (${p.limits})` : ''}`);
  if (made.gameEffects.length) console.log(`The game's own effects: ${made.gameEffects.map((e) => e.id).join(', ')}`);
}

async function cmdVfxStyle() {
  const [file, style] = args;
  const styles = ['clean', 'neon', 'retro', 'minimal', 'fantasy', 'pixel'];
  if (!file || !(styles.includes(style) || style === 'none')) usage();
  const project = load(file);
  if (style === 'none') delete project.meta.vfx;
  else project.meta.vfx = style;
  const checked = await agentCall('check', project);
  if (checked.problems.length) fail(`Not changed; the game would not run:\n${checked.problems.join('\n')}`);
  save(file, project);
  console.log(style === 'none' ? `${file}: no effects style (moments play no library effects).` : `${file}: effects style "${style}" (hit, damage, defeat, dash, reward, slash, dust and power-up play for the engine's moments).`);
}

async function cmdPart() {
  const [file, which, id] = args;
  if (!file || !which || !id) usage();
  const project = load(file);
  const scene = sceneOf(project, which);
  if (!scene) fail(`No scene called "${which}". The scenes are: ${project.scenes.map((s) => s.name).join(', ')}`);
  const at = flags.at ? (([x, y]) => ({ x, y }))(flags.at.split(',').map(Number)) : undefined;
  const made = await agentCall('part', project, scene.id, id, at);
  if (made.error) fail(`${made.error}. See: node scripts/game.mjs library parts`);
  const after = sceneOf(made.project, scene.id);
  save(file, made.project);
  console.log(`Added "${id}" to "${scene.name}": ${after.objects.length - scene.objects.length} objects, ${after.prefabs.length - scene.prefabs.length} templates, ${after.rules.length - scene.rules.length} rules, ${made.project.variables.length - project.variables.length} variables.`);
  if (made.note) console.log(`Note (Persian, for the owner): ${made.note}`);
}

function cmdController() {
  if (flags.list) return console.log(`Controller profiles:\n${controllerProfilesText()}`);
  const [file, which, id, profile] = args;
  if (!file || !which || !id || !profile) usage();
  if (!CONTROLLER_PROFILES.includes(profile)) fail(`No controller profile "${profile}". Profiles: ${CONTROLLER_PROFILES.join(', ')}.`);
  const project = load(file);
  const scene = sceneOf(project, which);
  if (!scene) fail(`No scene called "${which}". The scenes are: ${project.scenes.map((s) => s.name).join(', ')}`);
  const list = scene.objects.some((o) => o.id === id) ? scene.objects : scene.prefabs;
  const i = list.findIndex((o) => o.id === id);
  if (i < 0) fail(`No object or prefab "${id}" in "${scene.name}".`);
  if (!list[i].behaviors.some((b) => ['walker', 'jumper', 'steer'].includes(b.type))) fail(`"${id}" has no walker, jumper or steer: add one first.`);
  list[i] = withControllerProfile(list[i], profile);
  save(file, project);
  console.log(`"${id}" now moves with the ${profile} profile: ${JSON.stringify(list[i].behaviors.filter((b) => ['walker', 'jumper', 'steer'].includes(b.type)))}`);
}

async function cmdAssets(){if(!args[0]||!flags.ids)usage();const r=await withEngine(e=>e.agent('inspectAssets',load(args[0]),flags.ids.split(','),flags.fields?flags.fields.split(','):undefined));console.log(JSON.stringify(r));if(r.error)process.exitCode=1;}
async function cmdArt(){if(!args[0]||!args[1])usage();const r=await withEngine(e=>e.agent('authorArtPack',load(args[0]),load(args[1])));if(r.error){console.log(JSON.stringify(r));process.exitCode=1;return;}save(flags.out??args[0],r.project);console.log(JSON.stringify({assets:r.assets}));}

// M4.A: presentation. `present game.json request.json [--out f.json] [--dry-run]` applies a theme and semantic visuals;
// `present --suggest "player boat on a river"` and `present --theme neon-grid` are browser-free lookups.
async function cmdPresent(){
 const {suggestVisuals,previewTheme}=await import('../server/presentation.mjs');
 if(flags.suggest){{const r=suggestVisuals(flags.suggest===true?'':String(flags.suggest));if(!r.error)r.legacy='Drawn identities are the old look. New games: give objects {"visual":{"role":"enemy.fast"}} from the art kit (new prints the roles) or run dress.';console.log(JSON.stringify(r));return;}}
 if(flags.theme&&!args[0]){console.log(JSON.stringify(previewTheme(String(flags.theme))));return;}
 if(!args[0]||!args[1])usage();
 const request={...load(args[1]),...(flags['dry-run']?{dryRun:true}:{})};
 const r=await withEngine(e=>e.agent('applyPresentation',load(args[0]),request));
 if(r.error){console.log(JSON.stringify(r));process.exitCode=1;return;}
 if(!request.dryRun)save(flags.out??args[0],r.project);
 console.log(JSON.stringify(r.summary));
}

// M4.A: `environment game.json request.json [--out f.json] [--dry-run]`.
async function cmdEnvironment(){
 if(!args[0]||!args[1])usage();
 const request={...load(args[1]),...(flags['dry-run']?{dryRun:true}:{})};
 const r=await withEngine(e=>e.agent('composeEnvironment',load(args[0]),request));
 if(r.error){console.log(JSON.stringify(r));process.exitCode=1;return;}
 if(!request.dryRun)save(flags.out??args[0],r.project);
 console.log(JSON.stringify(r.summary));
}
// M4.B: `dress game.json [--out f.json] [--dry-run] [--theme id] [--seed n]` gives the whole game a finished look in one call.
async function cmdDress(){
 if(!args[0])usage();
 const dry=Boolean(flags['dry-run']),file=args[0],out=flags.out??file;
 const source=load(file);
 if(flags.drawn){ // the older drawn-from-shapes look; kept only so old workflows keep working
  const request={...(flags.theme&&flags.theme!==true?{theme:String(flags.theme)}:{}),...(flags.palette&&flags.palette!==true?{palette:String(flags.palette)}:{}),...(flags.seed&&flags.seed!==true?{seed:Number(flags.seed)}:{}),...(flags['no-environment']?{environment:false}:{}),...(dry?{dryRun:true}:{})};
  const r=await withEngine(e=>e.agent('dress',source,request));
  if(r.error){console.log(JSON.stringify(r));process.exitCode=1;return;}
  if(!dry&&r.summary.dressed)save(out,r.project);
  console.log(JSON.stringify(shortDress(r.summary,out,dry)));return;
 }
 const cast=await withEngine(e=>e.agent('cast',source));
 const kit=pickKit(source,typeof flags.kit==='string'?flags.kit:undefined,cast.topdown?'ember-dungeon':'green-village');
 const r=kitDress(source,cast,kit.id,{dryRun:dry});
 if(!dry&&r.summary.dressed){const au=await agentCall('audioProfile',r.project,loadKit(kit.id).look.audio,{},false);if(!au.error)r.project=au.project;save(out,r.project);}
 const s=r.summary;
 console.log(JSON.stringify({dressed:s.dressed,kit:s.kit,changed:s.changed,hiddenScenery:s.hiddenScenery,leftAlone:s.leftAlone,hitboxesUnchanged:true,assets:s.assets,...(s.note?{note:s.note}:{}),...(s.dressed&&!dry?{undo:`the old file was changed in place; keep a copy first or use --out. See it: node scripts/game.mjs shots ${out} out/`}:{})}));
}
function shortDress(s,file,dry){
 const groups={};for(const c of s.cast)(groups[c.as.split('/')[0]]??=[]).push(c.id);
 return {dressed:s.dressed,...(s.theme?{theme:s.theme,palette:s.palette,environment:s.environment,sound:s.sound}:{}),changed:Object.entries(groups).map(([k,v])=>`${k}: ${v.join(', ')}`),hiddenScenery:s.hiddenScenery,leftAlone:s.left.map(l=>`${l.scene}/${l.id}: ${l.reason}`),hitboxesUnchanged:true,...(s.note?{note:s.note}:{}),...(s.dressed&&!dry?{undo:`the old file was changed in place; keep a copy first or use --out. Then: shots ${file} out/ --scene <scene> to see it.`}:{})};
}
// M4.A: `inspect-presentation game.json` lists look/sound findings (never edits).
async function cmdInspectPresentation(){
 if(!args[0])usage();
 const r=await withEngine(e=>e.agent('inspectPresentation',load(args[0])));
 console.log(JSON.stringify(r));
}
async function cmdDesign(){
 const [file]=args;if(!file)usage();
 const project=load(file),plan=flags.plan&&flags.plan!=='yes'?load(flags.plan):undefined;
 if(flags.save&&plan===undefined)fail('--save needs --plan plan.json.');
 const review=await agentCall('designReview',project,plan);
 if(review.error)throw new Error(review.error);
 if(flags.save){
  if(review.intent.problems.length){console.log(JSON.stringify(review));process.exitCode=1;return;}
  project.meta.design=plan;
  const checked=await agentCall('check',project);
  if(checked.problems.length)fail(`Not saved; the game would not run:\n${checked.problems.join('\n')}`);
  save(flags.out??file,project);
 }
 console.log(JSON.stringify(review));
}
async function cmdRepairs(){
 const q={message:flags.message,code:flags.diagnostic,path:flags.field,block:flags.block,symptom:flags.symptom,id:flags.id,expand:Boolean(flags.expand),includeInactive:Boolean(flags.inactive),history:Boolean(flags.history),formatVersion:flags['format-version']!==undefined?Number(flags['format-version']):undefined};
 const asked=['message','diagnostic','field','block','symptom','id'].some(k=>flags[k]!==undefined);
 if(!args[0]){console.log(JSON.stringify(findRepairs(q)));return;}
 const project=load(args[0]);
 // A query with a game file: the same retrieval, with that game's format version (as MCP known_repairs with an open game).
 if(asked){console.log(JSON.stringify(findRepairs({...q,formatVersion:project.formatVersion})));return;}
 const checked=await agentCall('check',project);
 console.log(JSON.stringify({problems:checked.problems.length,repairs:checked.problems.slice(0,16).map(message=>({problem:message.slice(0,240),...findRepairs({message,formatVersion:project.formatVersion})})).filter(x=>x.matches.some(m=>m.applicable))}));
}
function cmdStructure(){console.log(JSON.stringify(suggestStructure({genre:flags.genre,input:flags.input,movement:flags.movement,gravity:flags.gravity,camera:flags.camera,objective:flags.objective})));console.error('Look and sound: node scripts/game.mjs dress <file.json> (one call instead of drawing rectangles; or present <file.json> --suggest "<what the game is>" to choose each piece).');}

async function cmdBatch() {
 const [file,operationsFile]=args;if(!file||!operationsFile)usage();
 // The MCP envelope {operations:[...],dryRun?} is accepted too, so one file works for both (M3.B: Petal Afterglow's report).
 let ops=load(operationsFile),dryRun=Boolean(flags['dry-run']);
 if(ops&&!Array.isArray(ops)&&typeof ops==='object'&&Array.isArray(ops.operations)&&Object.keys(ops).every(k=>k==='operations'||k==='dryRun')){dryRun=dryRun||ops.dryRun===true;ops=ops.operations;}
 const expanded=expandOps(load(file),ops,typeof flags.kit==='string'?flags.kit:undefined);
 const made=await agentCall('batch',expanded.project,expanded.operations,{dryRun});
 if(made.error)throw new Error(made.error);
 if(made.ok&&!made.dryRun)save(flags.out??file,made.project);
 console.log(JSON.stringify({ok:made.ok,applied:made.applied,dryRun,changed:made.changed??[],errors:made.errors??[],truncated:Boolean(made.truncated)}));
 if(!made.ok)process.exitCode=1;
}

async function cmdAutoplay() {
  const [file, planFile] = args;
  if (!file) usage();
  const { autoplay } = await import('./autoplay.mjs');
  const plan = planFile ? JSON.parse(readFileSync(resolve(planFile), 'utf8')) : {};
  for (const k of ['seconds', 'seed', 'skill']) if (flags[k] !== undefined) plan[k] = Number(flags[k]);
  if (flags.scene) plan.scene = flags.scene;
  if (flags.set) plan.set = { ...(plan.set ?? {}), ...Object.fromEntries(String(flags.set).split(',').map((kv) => kv.split('=')).map(([k, v]) => [k, Number(v)])) };
  const r = await autoplay(load(file), plan, { pictures: flags.pictures ? resolve(flags.pictures) : null });
  // Every value at the end of the run: with an "end" at a stage's start, the hero as a player really arrives there.
  if (flags['values-out'] && flags['values-out'] !== true && r.values) {
    writeFileSync(resolve(String(flags['values-out'])), JSON.stringify({ about: `Every value at the end of an autoplay run (${r.result} at ${r.seconds} s, scene ${r.scene}, skill ${plan.skill ?? 'plan'}, seed ${plan.seed ?? 'plan'}).`, values: r.values }, null, 1));
    if (!flags.json) console.log(`Values at the end written to ${flags['values-out']}.`);
  }
  console.log(flags.json ? JSON.stringify(r) : r.text);
  if (r.status !== 'ok' || r.result === 'error') process.exitCode = 1;
}

// The route player (route.mjs, docs/agents/route.md): proves a side-view level can be finished, fast, in the page.
async function cmdRoute() {
  const [file, routeFile] = args;
  if (!file || !routeFile) usage();
  const { route } = await import('./route.mjs');
  const plan = JSON.parse(readFileSync(resolve(routeFile), 'utf8'));
  for (const k of ['seconds', 'seed', 'limit']) if (flags[k] !== undefined) plan[k] = Number(flags[k]);
  if (flags.scene) plan.scene = String(flags.scene);
  if (flags.hero) plan.hero = String(flags.hero);
  if (flags.set) plan.set = { ...(plan.set ?? {}), ...Object.fromEntries(String(flags.set).split(',').map((kv) => kv.split('=')).map(([k, v]) => [k, Number(v)])) };
  const r = await route(load(file), plan, { pictures: flags.pictures ? resolve(String(flags.pictures)) : null });
  console.log(flags.json ? JSON.stringify(r) : r.text);
  if (r.status !== 'ok' || r.result !== 'won') process.exitCode = 1;
}

// The art library: CC0 packs in art-library/ (docs/agents/art-library.md). No browser except for `sheet`.
async function cmdArtLibrary() {
  const lib = await import('./art-library.mjs');
  const view = flags.view === undefined ? undefined : String(flags.view);
  if (args[0] === 'find') {
    // No words lists every file of a pack (with --pack; --kind sound for its sounds): gap 8 of the Star Hopper trial.
    if (!args[1] && !flags.pack) usage();
    const r = lib.findArt(args.slice(1).join(' '), { pack: flags.pack && String(flags.pack), view, kind: flags.kind && String(flags.kind), limit: Number(flags.limit ?? 40) });
    if (flags.json) { console.log(JSON.stringify(r)); return; }
    console.log(r.total ? `${r.total} file(s)${r.total > r.files.length ? `, the first ${r.files.length}` : ''}:\n${r.files.map((f) => '  ' + lib.describeFile(f)).join('\n')}` : `Nothing in the library is named like "${args.slice(1).join(' ')}". Try a shorter word, or "art-library" for the packs.`);
    return;
  }
  if (args[0] === 'sheet') {
    if (!args[1]) usage();
    let picked;
    try { picked = lib.sheetFiles(args[1], { from: Number(flags.from ?? 0), max: Math.min(96, Number(flags.max ?? 48)) }); } catch (e) { fail(e.message); }
    if (!picked.files.length) fail(`No pictures in ${args[1]}.`);
    const out = resolve(process.cwd(), String(flags.out ?? 'art-sheet.png'));
    const { launch } = await import('./lib.mjs');
    const browser = await launch();
    try { await lib.drawSheet(browser, picked.files, out, { title: `${args[1]}: ${picked.files.length} of ${picked.total} pictures${picked.total > picked.files.length ? ` (from ${Number(flags.from ?? 0)}; --from for more)` : ''}` }); } finally { await browser.close(); }
    console.log(`Wrote ${out}: ${picked.files.length} of ${picked.total} pictures. Look at it before choosing.`);
    return;
  }
  if (args[0]) {
    const p = lib.pack(args[0]);
    if (!p) fail(`No pack "${args[0]}". The packs: ${lib.catalogue().map((x) => x.id).join(', ')}.`);
    console.log(flags.json ? JSON.stringify({ ...p, index: undefined, folders: lib.folders(p) }) : lib.packText(p));
    return;
  }
  const packs = lib.listPacks({ view, words: flags.words });
  if (flags.json) { console.log(JSON.stringify(packs)); return; }
  console.log(`${packs.length} pack(s), all CC0 (art-library/, docs/agents/art-library.md). "art-library <id>" for one; "art-library find <words>" for files.\n${lib.listText(packs)}`);
}

async function cmdSolve() {
  const [file, planFile] = args;
  if (!file || !planFile) usage();
  built();
  const { solve } = await import('./solve.mjs');
  const plan = JSON.parse(readFileSync(resolve(planFile), 'utf8'));
  for (const [k, f] of [['seconds', 'seconds'], ['maxStates', 'max-states'], ['frames', 'frames']]) if (flags[f] !== undefined && flags[f] !== true) plan[k] = Number(flags[f]);
  if (flags.scene && flags.scene !== true) plan.scene = flags.scene;
  if (flags.set && flags.set !== true) plan.set = { ...(plan.set ?? {}), ...Object.fromEntries(String(flags.set).split(',').map((kv) => kv.split('=')).map(([k, v]) => [k, Number(v)])) };
  if (flags['no-dead-ends']) plan.deadEnds = false;
  const r = await solve(load(file), plan);
  console.log(flags.json ? JSON.stringify(r) : r.text);
  if (r.status !== 'ok' || !r.solution || !r.checked) process.exitCode = 1;
}

async function cmdExplore() {
  const [file, requestFile] = args;
  if (!file || !requestFile) usage();
  if (statSync(resolve(requestFile)).size > 96*1024) fail('Exploration request exceeds96KiB.');
  const config = JSON.parse(readFileSync(resolve(requestFile),'utf8'));
  await withEngine(async engine => {
    const controller = () => engine.inspectExploration('cancel');
    process.once('SIGINT',controller);
    try {
      const summary=await engine.explore(load(file),config);
      if(flags.out) {
        const payload={summary};
        for(const section of ['config','runs','witness','failure','suspectedFailure','minimized','regression','softlock','findings','episodes']) payload[section]=engine.inspectExploration(section);
        writeFileSync(resolve(flags.out),JSON.stringify(payload,null,2));
      }
      console.log(JSON.stringify(summary));
      if(['invalid','unsupported','error','unverified'].includes(summary.status))process.exitCode=1;
    } finally {process.removeListener('SIGINT',controller);}
  });
}

async function cmdReplay() {
  const [file, recFile] = args;
  if (!file || !recFile) usage();
  const recPath = resolve(process.cwd(), recFile);
  if (!existsSync(recPath)) fail(`No file at ${recPath}`);
  if (statSync(recPath).size > RECORDING_LIMITS.importBytes) fail(`${recFile} is larger than ${RECORDING_LIMITS.importBytes} bytes.`);
  const checked = validateRecording(readFileSync(recPath, 'utf8'));
  if (!checked.ok) { console.log(JSON.stringify({ status: 'invalid', errors: checked.errors })); process.exitCode = 1; return; }
  const rec = checked.recording, project = load(file), mode = flags.mode ?? 'exact';
  await withEngine((engine) => engine.replay(async (openPlayer, playerHash) => {
    if (flags.propose) {
      let assertions;
      try { assertions = JSON.parse(flags.assert ?? '[]'); } catch { fail('--assert must be a JSON array of {path, op, value}.'); }
      const fixture = proposeRegression(rec, { markId: flags.mark, frame: flags.frame === undefined ? undefined : Number(flags.frame), assertions, expected: flags.expected, failing: flags.failing });
      const run = await runRegression({ fixture, recording: rec, project, playerHash, openPlayer, mode });
      writeFileSync(resolve(process.cwd(), flags.propose), JSON.stringify({ ...fixture, recordingFile: recFile, lastRun: { status: run.status, kind: run.kind ?? null, identity: run.identity ?? null, reproduced: run.reproduced ?? null, reproduction: run.reproduction ?? null, execution: run.execution ?? null, mode, results: run.results ?? null } }, null, 2));
      console.log(JSON.stringify({ written: flags.propose, status: fixture.status, run }));
      return;
    }
    if (flags.mark) {
      const ctx = markContext(rec, flags.mark, flags.window ? Number(flags.window) : 180);
      const r = await replayRecording({ recording: rec, project, playerHash, openPlayer, mode, mark: ctx.mark.id, collect: ctx.mark.frame > 0 ? [ctx.mark.frame] : null });
      const state = r.actualStates?.[ctx.mark.frame] ?? null;
      console.log(JSON.stringify({ ...ctx, replay: { status: r.status, claim: r.claim ?? null, reason: r.reason, coverage: r.coverage ?? null, divergence: r.divergence ?? null }, markHash: r.mark ?? null, replayedState: state, sameAsRecorded: r.mark?.match ?? null }));
      return;
    }
    const { actualStates, ...r } = await replayRecording({ recording: rec, project, playerHash, openPlayer, mode });
    console.log(JSON.stringify(r));
    if (!['matched'].includes(r.status)) process.exitCode = 1;
  }));
}

async function cmdExportWeb() {
  if (!args[0] || !flags.out || flags.out === 'yes') usage();
  let project = load(args[0]), dressedLine = '';
  if (!flags.plain && !flags.recording) {
    // M4.B-Final: dress a COPY for export, only when the game has no look of its own; the file on disk is never changed.
    const cast = await withEngine((e) => e.agent('cast', project));
    const verdict = wantsDress(project, cast);
    if (verdict.dress) {
      const kit = pickKit(project, flags.kit, cast.topdown ? 'ember-dungeon' : 'green-village');
      const r = kitDress(project, cast, kit.id);
      if (r.summary.dressed) { const au = await agentCall('audioProfile', r.project, loadKit(kit.id).look.audio, {}, false); project = au.error ? r.project : au.project; dressedLine = `Export dressed a copy with kit ${kit.id}; ${args[0]} is untouched. Use --plain to export it as it is.`; }
    } else dressedLine = `Export left the look alone: ${verdict.why}.`;
  }
  const made = await agentCall('web', project, { recording: Boolean(flags.recording) });
  if (made.error) fail(made.error);
  if (dressedLine) console.error(dressedLine);
  writeFileSync(resolve(process.cwd(), flags.out), Buffer.from(made.base64, 'base64'));
  const checked = flags.check ? await checkExport(resolve(process.cwd(), flags.out)) : null;
  console.log(JSON.stringify({ written: flags.out, recording: Boolean(flags.recording), ...(dressedLine.startsWith('Export dressed') ? { dressed: true } : {}), ...(checked ? { check: checked } : {}) }));
  if (checked && !checked.runs) process.exitCode = 1;
}

/**
 * export-web --check: opens the exported page itself (from the zip, as a phone would: 390x844, filled, real clock),
 * waits for the game, lets it run 3 s and takes a picture next to the zip. Says whether it runs, its scene, page
 * errors and any network request (an export asks for none).
 */
async function checkExport(zipFile) {
  const { launch, openPage } = await import('./lib.mjs');
  const { pathToFileURL } = await import('node:url');
  const { tmpdir } = await import('node:os');
  const { mkdtempSync } = await import('node:fs');
  // The export is a zip of files stored as they are: read index.html straight out of it.
  const z = readFileSync(zipFile);
  let html = null;
  for (let at = 0; at + 30 <= z.length && z.readUInt32LE(at) === 0x04034b50; ) {
    const size = z.readUInt32LE(at + 18), nameLength = z.readUInt16LE(at + 26), extra = z.readUInt16LE(at + 28);
    const name = z.subarray(at + 30, at + 30 + nameLength).toString('utf8');
    const start = at + 30 + nameLength + extra;
    if (name === 'index.html') { html = z.subarray(start, start + size); break; }
    at = start + size;
  }
  if (!html) return { runs: false, problem: 'the zip has no index.html' };
  const dir = mkdtempSync(resolve(tmpdir(), 'bazisaz-export-'));
  writeFileSync(resolve(dir, 'index.html'), html);
  const picture = zipFile.replace(/\.zip$/i, '') + '-check.png';
  const browser = await launch();
  try {
    const { page, errors, requests } = await openPage(browser, pathToFileURL(resolve(dir, 'index.html')).href, { viewport: { width: 390, height: 844 }, fill: true, adaptiveGraphics: true, freshStorage: true, networkDiagnostics: true });
    const started = await page.waitForFunction(() => window.__game, { timeout: 60000 }).then(() => true, () => false);
    if (started) await new Promise((r) => setTimeout(r, 3000));
    const scene = started ? await page.evaluate(() => window.__game.scene.name || window.__game.scene.id) : null;
    await page.screenshot({ path: picture });
    return { runs: started && errors.length === 0, scene, picture, errors: errors.slice(0, 5), networkRequests: requests.length };
  } finally {
    await browser.close();
  }
}

async function cmdPlaytest() {
  if (!args[0] || !flags.out || flags.out === 'yes') usage();
  built();
  const { playtestCli } = await import('./playtest-cli.mjs');
  const options = {};
  if (flags.layout) options.layout = flags.layout;
  if (flags.fps) options.fps = Number(flags.fps);
  if (flags.seed && flags.seed !== true) options.seed = Number(flags.seed);
  if (flags['picture-scale'] && flags['picture-scale'] !== true) options.pictureScale = Number(flags['picture-scale']);
  // A close look at a late part of a game: start there, with start values (recorded as a fixture start).
  if (flags.scene && flags.scene !== true) options.scene = String(flags.scene);
  if (flags.set && flags.set !== true) options.values = Object.fromEntries(String(flags.set).split(',').filter(Boolean).map((kv) => kv.split('=')).map(([k, v]) => [k, v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v]));
  if (flags['adaptive-graphics']) options.adaptiveGraphics = true;
  if(flags['no-profiling'])options.profiling=false;
  if(flags.script){
    const {runPlaytestScript}=await import('./playtest-script.mjs');
    const engine=new Engine();
    try{const result=await runPlaytestScript(engine,load(args[0]),load(flags.script),{directory:flags.out,options});console.log(JSON.stringify(result));if(!result.ok)process.exitCode=1;}
    catch(error){console.log(JSON.stringify({version:1,ok:false,error:String(error.message??error)}));process.exitCode=1;}
    finally{await engine.close();}
  }else await playtestCli(load(args[0]), flags.out, options);
}
const commands = { route: cmdRoute, 'art-library': cmdArtLibrary, solve: cmdSolve, autoplay: cmdAutoplay, dress: cmdDress, 'inspect-presentation': cmdInspectPresentation, present: cmdPresent, environment: cmdEnvironment, explore: cmdExplore, replay: cmdReplay, 'export-web': cmdExportWeb, repairs:cmdRepairs, design:cmdDesign, structure:cmdStructure, assets:cmdAssets, art:cmdArt, batch:cmdBatch, playtest: cmdPlaytest, preflight: cmdPreflight, new: cmdNew, check: cmdCheck, shots: cmdShots, run: cmdRun, levels: cmdLevels, style: cmdStyle, library: cmdLibrary, picture: cmdPicture, sounds: cmdSounds, sound: cmdSound, 'audio-profile': cmdAudioProfile, encounter: cmdEncounter, effects: cmdEffects, 'vfx-style': cmdVfxStyle, part: cmdPart, controller: cmdController };
if (command === '--help' || command === '-h' || command === 'help' || flags.help) usage(0);
if (!Object.hasOwn(commands, command)) usage();
await commands[command]();
