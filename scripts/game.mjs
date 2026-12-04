#!/usr/bin/env node
// Tools for an agent (or a person) making a game for Bazisaz as a project file. See AGENTS-GAMES.md.
//
//   node scripts/game.mjs preflight                              verify that the built editor and player really work
//   node scripts/game.mjs playtest <file.json> --out <folder>     persistent lab: JSON-line operations on stdin; records and screenshots in folder
//        [--layout design|phone-landscape|phone-portrait] [--fps 60|30|20|15] [--adaptive-graphics]
//   node scripts/game.mjs new <genre|blank> <file.json>        start from a finished genre game, or an empty one
//   node scripts/game.mjs check <file.json>                     what stops it from running; what the editor warns about
//   node scripts/game.mjs shots <file.json> [--out dir] [--seconds 2]
//                                                               a picture of every scene, on a design-shaped and a tall phone
//   node scripts/game.mjs run <file.json> [--scene <name|id>] [--seconds 10] [--hold ArrowRight,Space]
//                             [--tap x,y] [--tap-every 0.5]     plays it without a screen and says what happened
//   node scripts/game.mjs levels <file.json> <scene name|id> <count> [--seed 7] [--out file.json]
//                                                               harder levels after a scene, as the editor's level maker makes them
//   node scripts/game.mjs library [pictures|parts]              the pictures and ready-made parts there are
//   node scripts/game.mjs picture <file.json> <picture id>      stores a library picture in the game; prints the visual to use
//   node scripts/game.mjs style <file.json> <classic|minimal> [--out file.json]
//                                                               the whole game in a style: its pictures drawn again, minimal skies...
//   node scripts/game.mjs part <file.json> <scene name|id> <part id> [--at x,y]
//                                                               adds a ready-made part (score, hearts, pause menu, buttons...)
//
// Needs `npm install` and `npm run build` first (it plays the built player and editor in headless Chrome).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { blankGame, Engine, GENRES, isBuilt, NOT_BUILT, sceneOf } from './gametools.mjs';

const [command, ...rest] = process.argv.slice(2);
const flags = {};
const args = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) flags[rest[i].slice(2)] = rest[i + 1]?.startsWith('--') || rest[i + 1] === undefined ? 'yes' : rest[++i];
  else args.push(rest[i]);
}
function fail(message) {
  console.error(message);
  process.exit(1);
}
function usage(code = 1) {
  const lines = readFileSync(new URL(import.meta.url), 'utf8').split(/\r?\n/).slice(1);
  const end = lines.findIndex((line) => !line.startsWith('//'));
  const message = lines.slice(0, end).map((line) => line.replace(/^\/\/ ?/, '')).join('\n');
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
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(`${file} is not JSON: ${error.message}`);
  }
}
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

async function cmdNew() {
  const [kind, file] = args;
  if (!kind || !file) usage();
  if (kind === 'blank') {
    save(file, blankGame(basename(file).replace(/\.json$/i, '') || 'Game'));
    return console.log(`Wrote an empty game to ${file}.`);
  }
  if (!GENRES.includes(kind)) fail(`No such genre "${kind}". The genres are: ${GENRES.join(', ')} (or "blank").`);
  const project = await withEngine((engine) => engine.genre(kind));
  save(file, project);
  console.log(`Wrote the ${kind} game to ${file}: ${project.scenes.length} scenes (${project.scenes.map((s) => s.name).join(', ')}).`);
}

async function cmdCheck() {
  const project = load(args[0]);
  const result = await withEngine((engine) => engine.agent('check', project));
  if (result.problems.length) {
    console.log('It cannot run:');
    for (const p of result.problems) console.log(`  - ${p}`);
    process.exit(1);
  }
  if (result.warnings.length) {
    console.log('It runs. The editor warns (the owner sees the same in Persian):');
    for (const w of result.warnings) console.log(`  - [${w.scene}] ${w.text}`);
  } else console.log('It runs, and the editor has no warnings.');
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
  const lib = await withEngine((engine) => engine.agent('library'));
  if (which !== 'parts') {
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

async function cmdPlaytest() {
  if (!args[0] || !flags.out || flags.out === 'yes') usage();
  built();
  const { playtestCli } = await import('./playtest-cli.mjs');
  const options = {};
  if (flags.layout) options.layout = flags.layout;
  if (flags.fps) options.fps = Number(flags.fps);
  if (flags['adaptive-graphics']) options.adaptiveGraphics = true;
  await playtestCli(load(args[0]), flags.out, options);
}
const commands = { playtest: cmdPlaytest, preflight: cmdPreflight, new: cmdNew, check: cmdCheck, shots: cmdShots, run: cmdRun, levels: cmdLevels, style: cmdStyle, library: cmdLibrary, picture: cmdPicture, part: cmdPart };
if (command === '--help' || command === '-h' || command === 'help' || flags.help) usage(0);
if (!Object.hasOwn(commands, command)) usage();
await commands[command]();
