// The MCP server for AI agents (server/mcp.mjs, Phase 2 of the agent plan), tested as an agent would use it: an
// MCP client over stdio builds a small game with the tools alone (create, objects, values, rules, a library
// picture, a part, check, run, pictures, harder levels, the web export, undo), a bad change is refused with how
// to fix it, and the hard limit holds: no path outside the games folder is read or written. Then (Phase 3) the live
// link: the local server (server/index.mjs) and the editor open in Chrome from it, the agent's changes appearing there
// as one undo step each, the owner's own changes seen by the agent, and the owner's switch. Needs `npm run build`.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { check, finish, launch, openPage, root, shots, sleep, until } from './lib.mjs';

const work = resolve(shots, 'mcp');
rmSync(work, { recursive: true, force: true });
const games = resolve(work, 'games');
mkdirSync(games, { recursive: true });
// Something just outside the games folder that the tools must never reach.
writeFileSync(resolve(work, 'outside.json'), JSON.stringify({ secret: true }));
const outsideBefore = readdirSync(work).sort().join(',');

const EDITOR_PORT = 5197;
const transport = new StdioClientTransport({ command: process.execPath, args: [resolve(root, 'server/mcp.mjs'), '--games', games, '--editor', `http://127.0.0.1:${EDITOR_PORT}`], env: process.env, stderr: 'pipe' });
let serverLog = '';
transport.stderr?.on('data', (d) => (serverLog += d));
const client = new Client({ name: 'mcp-smoke', version: '1.0.0' });
await client.connect(transport);
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 10 * 60 * 1000 });
  return { ok: !r.isError, text: r.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n'), images: r.content.filter((c) => c.type === 'image') };
};
const file = (name) => JSON.parse(readFileSync(resolve(games, `${name}.json`), 'utf8'));

try {
  // ── The tools an agent sees ─────────────────────────────────────────────
  const { tools } = await client.listTools();
  const expected = ['suggest_visuals', 'preview_theme', 'apply_presentation', 'dress_game', 'compose_environment', 'inspect_presentation', 'explore_game', 'inspect_exploration', 'autoplay_game', 'solve_puzzle', 'find_art', 'play_route', 'known_repairs', 'design_review', 'suggest_structure', 'inspect_assets', 'author_art_pack', 'batch_edit', 'list_games', 'create_game', 'open_game', 'save_game', 'game_summary', 'get_details', 'change_settings', 'add_scene', 'change_scene', 'remove_scene', 'add_object', 'change_object', 'remove_object', 'add_prefab', 'change_prefab', 'remove_prefab', 'add_objects', 'add_value', 'change_value', 'remove_value', 'add_rule', 'change_rule', 'remove_rule', 'group_rules', 'rename_group', 'remove_group', 'library', 'use_picture', 'add_part', 'check_game', 'run_game', 'take_pictures', 'make_levels', 'export_web', 'search_catalogue', 'report_missing', 'undo', 'open_editor', 'read_guide', 'change_style', 'replay_recording', 'inspect_recording', 'propose_regression', 'start_playtest', 'advance_playtest', 'observe_playtest', 'review_quality_state', 'inspect_quality_finding', 'compare_quality_state', 'control_playtest', 'restart_playtest', 'playtest_recording', 'close_playtest', 'cancel_playtest', 'set_controller', 'sounds', 'use_sound', 'set_audio_style', 'audio_probe', 'set_encounter', 'effects', 'set_effect'];
  const have = tools.map((t) => t.name);
  check(`the server offers exactly the game tools (${have.length}), each with a description and a JSON schema`, expected.length === have.length && expected.every((n) => have.includes(n)) && tools.every((t) => t.description?.length > 30 && t.inputSchema?.type === 'object'), have.join(', '));
  check('hard limit: no tool runs commands, evaluates code or takes a path', !have.some((n) => /shell|exec|command|eval|script|code|path|file|write/.test(n) || (/read/.test(n) && n !== 'read_guide')) && tools.every((t) => {
    const schema = structuredClone(t.inputSchema);
    // KeyboardEvent.code is a fixed key enum, not executable source. Keep every other code/path ban.
    if (t.name === 'advance_playtest') {
      const input = schema.properties.inputs.items.properties;
      const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyX', 'ShiftLeft', 'ShiftRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'KeyF', 'KeyP', 'KeyQ', 'KeyR', 'KeyM', 'Enter', 'Escape', 'Digit1', 'Digit2', 'Digit3'];
      if (input.code?.type !== 'string' || JSON.stringify(input.code.enum) !== JSON.stringify(keys)) return false;
      delete input.code;
    }
    return !JSON.stringify(schema).match(/"(path|file|dir|folder|command|code)"/);
  }));
  const rule = tools.find((t) => t.name === 'add_rule').inputSchema.properties.rule.properties;
  check('the schemas come from the catalogue: every trigger and action type is offered', rule.when.properties.type.enum.includes('tapObject') && rule.then.items.properties.type.enum.includes('setVariable') && rule.then.items.properties.type.enum.length >= 80);

  // ── The catalogue ───────────────────────────────────────────────────────
  let r = await call('search_catalogue');
  check('search_catalogue with nothing: every block\'s name', r.ok && r.text.includes('setVariable') && r.text.includes('chase') && r.text.includes('tapObject'), r.text.slice(0, 300));
  r = await call('search_catalogue', { search: 'chase the player' });
  check('search_catalogue finds blocks by what they do', r.ok && r.text.includes('behavior chase'), r.text.slice(0, 400));
  r = await call('search_catalogue', { block: 'setVariable' });
  check('search_catalogue gives a block in full: fields and an example', r.ok && r.text.includes('"example"') && r.text.includes('"op"'), r.text.slice(0, 300));

  // ── Hard limit: nothing outside the games folder ────────────────────────
  const escapes = ['../escape', '..\\escape', resolve(work, 'abs'), '/tmp/abs', 'C:\\Windows\\x', 'sub/game', 'NUL', 'con.json', '.hidden', 'a..b'];
  const refusedAll = [];
  for (const name of escapes) refusedAll.push(!(await call('create_game', { name, style: 'classic' })).ok);
  check('hard limit: create_game refuses names with "..", a drive, a slash, a folder or a device', refusedAll.every(Boolean), escapes.filter((_, i) => !refusedAll[i]).join(' '));
  r = await call('open_game', { name: '../outside' });
  let r2 = await call('open_game', { name: resolve(root, 'package.json') });
  check('hard limit: open_game cannot read a file outside the folder (the engine\'s own files neither)', !r.ok && !r2.ok && !r.text.includes('secret') && r.text.includes('games folder'), `${r.text} | ${r2.text}`);
  let linked = false;
  try {
    symlinkSync(resolve(work, 'outside.json'), resolve(games, 'link.json'));
    linked = true;
  } catch {}
  if (linked) {
    r = await call('open_game', { name: 'link' });
    const listed = await call('list_games');
    check('hard limit: a link in the folder to a file outside is not opened, nor listed', !r.ok && !r.text.includes('secret') && !listed.text.includes('link'), `${r.text} | ${listed.text}`);
    rmSync(resolve(games, 'link.json'));
  } else check('hard limit: (this computer cannot make links; the link check runs on GitHub)', true);

  // ── Building a small game with the tools ────────────────────────────────
  r = await call('game_summary');
  check('a tool on the open game says how to open one first', !r.ok && r.text.includes('open_game'), r.text);
  r = await call('create_game', { name: 'mini', from: 'blank', title: 'Mini Catch' });
  check('create_game needs the look: an agent must ask the user (classic or minimal), not choose', !r.ok && r.text.includes('needs "style"') && r.text.includes('ASK them'), r.text);
  r = await call('create_game', { name: 'mini', from: 'blank', title: 'Mini Catch', style: 'classic' });
  check('create_game: a blank game in the folder, opened', r.ok && existsSync(resolve(games, 'mini.json')) && file('mini').meta.name === 'Mini Catch', r.text.slice(0, 300));
  r = await call('create_game', { name: 'mini', style: 'classic' });
  check('create_game does not overwrite a game', !r.ok && r.text.includes('already'), r.text);
  r = await call('add_value', { name: 'lives', initial: 3 });
  check('add_value: a number value', r.ok && file('mini').variables.some((v) => v.name === 'lives' && v.initial === 3), r.text);
  r = await call('use_picture', { picture: 'knight' });
  const visual = JSON.parse(r.text.split('\n').find((l) => l.startsWith('{')) ?? 'null');
  check('use_picture: a library picture stored, and the visual to use', r.ok && visual?.asset && Boolean(file('mini').assets[visual.asset]), r.text.slice(0, 300));
  r = await call('sounds', { search: 'kill' });
  check('sounds: found by intent ("kill" → slash), with how to vary them', r.ok && r.text.includes('slash —') && r.text.includes('"pitch"'), r.text.slice(0, 300));
  r = await call('use_sound', { sound: 'kenney:magic' });
  check('use_sound: a Kenney recording stored, with the playSound to use', r.ok && Boolean(file('mini').assets['kenney-sfx-magic']) && r.text.includes('"playSound"'), r.text.slice(0, 300));
  r = await call('sounds', { search: 'wave complete' });
  check('sounds: the curated library is found by role ("wave complete" → arcade:retro-wave), with its licence', r.ok && r.text.includes('arcade:retro-wave') && r.text.includes('CC0'), r.text.slice(0, 300));
  r = await call('use_sound', { sound: 'arcade:retro-slash' });
  check('use_sound: a library sound stored with its variants', r.ok && file('mini').assets['arcade-retro-slash']?.variants?.length === 2 && r.text.includes('"playSound"'), r.text.slice(0, 300));
  r = await call('set_audio_style', { profile: 'neon-arcade', overrides: { victory: 'win' } });
  check('set_audio_style: the mix and a sound for each moment, the rest listed for rules', r.ok && file('mini').meta.audio.profile === 'neon-arcade' && file('mini').meta.audio.sounds.hit.sound === 'arcade-neon-hit' && file('mini').meta.audio.sounds.victory.sound === 'win' && r.text.includes('wave=arcade-neon-wave'), r.text.slice(0, 400));
  r = await call('audio_probe', { seconds: 1, steps: [{ at: 0.2, sound: 'arcade-neon-hit' }] });
  check('audio_probe: renders the game\'s sound offline and reports its loudness and peaks', r.ok && /Peak -?\d/.test(r.text) && r.text.includes('played'), r.text.slice(0, 300));
  r = await call('add_object', { scene: 'Level 1', object: { name: 'Player', x: 360, y: 1000, width: 120, height: 130, visual, tags: ['player'] } });
  check('add_object: by the scene\'s name, with an id made from its name', r.ok && file('mini').scenes[0].objects.some((o) => o.id === 'player' && o.visible === true), r.text);
  r = await call('add_object', { scene: 'level-1', object: { id: 'coin', name: 'Coin', x: 200, y: 400, width: 60, height: 60, visual: { kind: 'ellipse', color: '#ffd54f' }, tags: ['coin'] } });
  check('add_object: a second object', r.ok && r.text.includes('The game runs'), r.text);
  r = await call('add_rule', { scene: 'level-1', rule: { when: { type: 'every', seconds: 1 }, then: [{ type: 'setVariable', name: 'score', op: 'add', amount: 1 }], group: 'Score' } });
  check('add_rule: an id given (r1), in a group', r.ok && file('mini').scenes[0].rules[0]?.id === 'r1' && file('mini').scenes[0].rules[0].group === 'Score', r.text);
  r = await call('add_rule', { scene: 'level-1', rule: { when: { type: 'tapObject', target: { by: 'id', id: 'coin' } }, then: [{ type: 'destroy', target: 'first' }] } });
  check('add_rule: a second rule', r.ok, r.text);

  // Professional defaults at authoring time: a behavior authored here gets the same values as in the editor.
  r = await call('add_object', { scene: 'level-1', object: { id: 'hero', name: 'Hero', x: 100, y: 900, width: 60, height: 100, visual: { kind: 'rect', color: '#43a047' }, tags: ['hero'], behaviors: [{ type: 'walker', speed: 300, control: 'halves', leftTag: '', rightTag: '', accel: 0.2 }] } });
  let hero = file('mini').scenes[0].objects.find((o) => o.id === 'hero');
  check('add_object: a new walker gets the authoring defaults, and keeps what was given (accel 0.2)', r.ok && hero.behaviors[0].accel === 0.2 && hero.behaviors[0].decel === 0.05 && hero.behaviors[0].air === 0.8, JSON.stringify(hero.behaviors));
  r = await call('change_object', { scene: 'level-1', id: 'hero', changes: { behaviors: [...hero.behaviors, { type: 'jumper', jumpSpeed: 1000, maxJumps: 1, on: 'tap', buttonTag: '' }, { type: 'body', gravity: true, solidTag: 'ground', bounce: 0, edges: 'none', oneWay: false }] } });
  hero = file('mini').scenes[0].objects.find((o) => o.id === 'hero');
  check('change_object: only the newly added jumper gets defaults; the walker is left as it was', r.ok && hero.behaviors[1]?.coyote === 0.1 && hero.behaviors[1].variable === true && hero.behaviors[0].accel === 0.2, r.text + JSON.stringify(hero.behaviors));
  r = await call('set_controller', { scene: 'level-1', id: 'hero', profile: 'heavy' });
  hero = file('mini').scenes[0].objects.find((o) => o.id === 'hero');
  check('set_controller: writes the profile into walker and jumper', r.ok && hero.behaviors[0].accel === 0.3 && hero.behaviors[1].variable === false, JSON.stringify(hero.behaviors));
  r = await call('set_controller', { scene: 'level-1', id: 'coin', profile: 'heavy' });
  check('set_controller: refused for an object that does not move by input', !r.ok && r.text.includes('no walker'), r.text);
  r = await call('remove_object', { scene: 'level-1', id: 'hero' });

  // A change that would break the game is refused, says how to fix it, and changes nothing.
  const before = readFileSync(resolve(games, 'mini.json'), 'utf8');
  r = await call('add_rule', { scene: 'level-1', rule: { when: { type: 'tap' }, then: [{ type: 'setVariable', name: 'scroe', op: 'add', amount: 1 }] } });
  check('a bad change is refused with where, what and how to fix it', !r.ok && r.text.includes('Refused') && r.text.includes('Did you mean "score"?') && r.text.includes('Fix:'), r.text);
  r2 = await call('remove_object', { scene: 'level-1', id: 'coin' });
  const r3 = await call('add_rule', { scene: 'level-1', rule: { when: { type: 'tap' }, then: [{ type: 'moveTowards', target: 'first' }] } });
  check('a removal that breaks a rule, and a block Bazisaz does not have, are refused too', !r2.ok && r2.text.includes('missing object "coin"') && !r3.ok && r3.text.includes('Did you mean "moveTo"'), `${r2.text} | ${r3.text}`);
  check('a refused change leaves the file as it was', readFileSync(resolve(games, 'mini.json'), 'utf8') === before);

  r = await call('change_object', { scene: 'level-1', id: 'coin', changes: { x: 500 } });
  check('change_object: a field changed', r.ok && file('mini').scenes[0].objects.find((o) => o.id === 'coin').x === 500, r.text);
  r = await call('undo');
  check('undo: the last change undone, in the file too', r.ok && file('mini').scenes[0].objects.find((o) => o.id === 'coin').x === 200, r.text);
  r = await call('change_object', { scene: 'level-1', id: 'coin', changes: { id: 'gold' } });
  check('an id cannot be changed: it says what to do instead', !r.ok && r.text.includes('remove it and add'), r.text);

  r = await call('game_summary');
  check('game_summary: values, objects and rules in short', r.ok && r.text.includes('lives=3') && r.text.includes('player "Player"') && r.text.includes('r1: when every(seconds=1)') && r.text.includes('group "Score"'), r.text);
  r = await call('get_details', { kind: 'rule', scene: 'level-1', id: 'r2' });
  check('get_details: a rule\'s full JSON', r.ok && JSON.parse(r.text).when.type === 'tapObject', r.text);

  // Many objects in one call: a row of copies and a list, one undo step; a clash adds none of them.
  r = await call('add_objects', { scene: 'level-1', copies: { object: { name: 'Berry', width: 50, height: 50, visual: { kind: 'ellipse', color: '#e8336b' }, tags: ['berry'], z: 2 }, at: [{ x: 100, y: 300 }, { x: 180, y: 300 }, { x: 260, y: 300 }] }, objects: [{ id: 'sign', name: 'Sign', x: 500, y: 200, width: 120, height: 60, visual: { kind: 'rect', color: '#8d6238' } }] });
  const berries = file('mini').scenes[0].objects.filter((o) => o.tags.includes('berry'));
  check('add_objects: copies at each place and a list, in one call', r.ok && berries.length === 3 && berries.map((o) => o.id).join() === 'berry,berry-2,berry-3' && berries.every((o) => o.z === 2) && file('mini').scenes[0].objects.some((o) => o.id === 'sign'), r.text);
  r = await call('undo');
  check('… one undo takes them all away', r.ok && !file('mini').scenes[0].objects.some((o) => o.tags.includes('berry') || o.id === 'sign'), r.text);
  r = await call('add_objects', { scene: 'level-1', objects: [{ id: 'fine', name: 'Fine', visual: { kind: 'rect', color: '#ffffff' } }, { id: 'coin', name: 'Again', visual: { kind: 'rect', color: '#ffffff' } }] });
  check('… and a clash with an id that is there adds none of them', !r.ok && r.text.includes('"coin"') && !file('mini').scenes[0].objects.some((o) => o.id === 'fine'), r.text);
  r = await call('change_object', { scene: 'level-1', id: 'coin', changes: { z: 'front' } });
  check('a drawing order that is not a number is refused, with how to write it', !r.ok && r.text.includes('"z"'), r.text);
  r = await call('library', { search: 'wizard' });
  const r2b = await call('library', { search: 'berry' });
  check('the library has the pictures agents asked for: a wizard, berries (and an old man, a villager, a fox that runs)', r.ok && r.text.includes('wizard') && r2b.text.includes('berry'), `${r.text.slice(0, 200)} | ${r2b.text.slice(0, 200)}`);

  // The minimal style (2026-11-30): the whole game drawn again; one undo step brings the classic pictures back.
  const classicPicture = file('mini').assets[visual.asset].src;
  r = await call('change_style', { style: 'minimal' });
  const styled = file('mini');
  check('change_style minimal: the pictures drawn again under the same names, a minimal sky, DM Sans', r.ok && styled.meta.style === 'minimal' && styled.meta.fontFamily === 'DM Sans' && styled.assets[visual.asset].src !== classicPicture && ['dusk', 'dawn', 'mist', 'twilight'].includes(styled.scenes[0].sky), r.text);
  r = await call('check_game');
  check('… and the game still runs', r.ok && r.text.includes('It runs'), r.text);
  r = await call('undo');
  check('… one undo brings the classic game back', r.ok && file('mini').meta.style !== 'minimal' && file('mini').assets[visual.asset].src === classicPicture, r.text);

  r = await call('check_game');
  check('check_game: it runs', r.ok && r.text.includes('It runs'), r.text);
  r = await call('run_game', { seconds: 3 });
  check('run_game: says what happened (the score counts up each second)', r.ok && r.text.includes('score: 0 -> 1') && r.text.includes('score: 2 -> 3') && r.text.includes('End:'), r.text);
  r = await call('take_pictures', { seconds: 0.5 });
  const pic = r.images[0];
  check('take_pictures: a picture of the scene, as an image', r.ok && pic?.mimeType === 'image/png' && Buffer.from(pic.data, 'base64').length > 2000 && pic.data.startsWith('iVBOR'), r.text);
  if (pic) writeFileSync(resolve(shots, 'mcp-mini.png'), Buffer.from(pic.data, 'base64'));

  // A try with other starting values and the player elsewhere (the agent exam asked for both); the file is unchanged.
  const unchanged = readFileSync(resolve(games, 'mini.json'), 'utf8');
  r = await call('run_game', { seconds: 1.5, values: { score: 40 }, move: [{ id: 'player', x: 100, y: 200 }] });
  check('run_game with `values` and `move`: the try starts from them', r.ok && r.text.includes('starts in "Level 1"  {"score":40') && r.text.includes('score: 40 -> 41'), r.text.slice(-600));
  r = await call('run_game', { move: [{ id: 'nobody', x: 1, y: 1 }] });
  check('a try that moves an object the scene does not have is refused with its objects', !r.ok && r.text.includes('No object "nobody"') && r.text.includes('player "Player"'), r.text);
  check('… and the game file is not changed by a try', readFileSync(resolve(games, 'mini.json'), 'utf8') === unchanged);
  r = await call('run_game', { values: { scroe: 1 } });
  check('a try with a value the game does not have is refused with the names', !r.ok && r.text.includes('No value "scroe"') && r.text.includes('score'), r.text);

  // Arguments: a missing one is said plainly, with the tool's arguments (it was a crash: add_value '{}').
  r = await call('add_value', {});
  check('a tool called without a required argument says which and lists its arguments', !r.ok && r.text.includes('add_value needs "name"') && r.text.includes('- name (required)'), r.text);
  r = await call('search_catalogue', { block: 'VisualEffect' });
  check('search_catalogue: visual effects, each with its settings, and how to write one', r.ok && r.text.includes('"settings"') && r.text.includes('- glow (') && r.text.includes('- blur (strength'), r.text.slice(0, 400));
  r = await call('library', { search: 'zzzz' });
  check('library: a search with no picture says so, with the kinds of pictures (not every part)', r.ok && r.text.startsWith('No picture matches "zzzz"') && !r.text.includes('PARTS'), r.text.slice(0, 300));
  r = await call('change_object', { scene: 'level-1', id: 'coin', changes: { effects: [{ kind: 'hue', amount: 160 }] } });
  check('an effect setting written beside "kind" is refused, with where it goes', !r.ok && r.text.includes('has a field "amount"') && r.text.includes('"settings"'), r.text);
  r = await call('search_catalogue', { block: 'bullet' });
  check('search_catalogue with a word that is not a block: what searching for it found', !r.ok && r.text.includes('No block "bullet"') && r.text.includes('Searching for "bullet" found'), r.text);

  // D: the visual-effects library and the game's own named effects.
  r = await call('effects', {});
  check('effects: the library lists every preset with its use, cost and the styles', r.ok && r.text.includes('hitHeavy') && r.text.includes('slashHeavy') && r.text.includes('neon') && r.text.includes('cost'), r.text.slice(0, 400));
  r = await call('effects', { name: 'slash', style: 'pixel' });
  check('effects with a name: that preset in full, in the style asked', r.ok && r.text.includes('"slash"') && r.text.includes('"normal"'), r.text.slice(0, 400));
  r = await call('set_effect', { effect: { id: 'coinPop', preset: 'reward', color: '#ffd54a', scale: 1.3 } });
  check('set_effect adds a named effect to the game', r.ok && file('mini').effects?.some((e) => e.id === 'coinPop' && e.preset === 'reward'), r.text);
  r = await call('set_effect', { effect: { id: 'hit', preset: 'reward' } });
  check('set_effect refuses an id that hides a library preset', !r.ok && r.text.includes('hit'), r.text);
  r = await call('set_effect', { effect: { id: 'bad', parts: [{ kind: 'sparks', count: 9999, life: 0.3, speed: 100, spread: 30, size: 4, color: 'main', shape: 'dot' }] } });
  check('set_effect refuses an effect out of bounds and leaves the game as it was', !r.ok && !file('mini').effects.some((e) => e.id === 'bad'), r.text);
  r = await call('add_rule', { scene: 'level-1', rule: { when: { type: 'start' }, then: [{ type: 'vfx', effect: 'coinPop', at: { by: 'id', id: 'coin' } }] } });
  check('a rule may play the named effect', r.ok, r.text);
  r = await call('set_effect', { remove: 'coinPop' });
  check('set_effect remove: refused while a rule still plays it (unknown effect)', !r.ok && r.text.includes('coinPop'), r.text);
  const vfxRule = file('mini').scenes[0].rules.find((x) => x.then.some((t) => t.type === 'vfx'));
  r = await call('remove_rule', { scene: 'level-1', id: vfxRule.id });
  r = await call('set_effect', { remove: 'coinPop' });
  check('… and removed once no rule plays it (the game has no "effects" left)', r.ok && file('mini').effects === undefined, r.text);
  r = await call('read_guide', { topic: 'vfx' });
  check('read_guide "vfx": the agent guide to effects', r.ok && r.text.includes('Visual effects') && r.text.includes('streak'), r.text.slice(0, 200));

  r = await call('add_part', { scene: 'level-1', part: 'pause-menu' });
  check('add_part: the pause menu, with its rules in a group', r.ok && file('mini').scenes[0].objects.length > 4 && file('mini').scenes[0].rules.some((x) => x.group && x.group !== 'Score'), r.text.slice(0, 300));
  check('add_part says each rule it added, to be told apart from the agent\'s own', r.text.includes('Its rules (check they do not do again') && r.text.split('\n').length > 3, r.text.slice(0, 600));
  r = await call('add_scene', { scene: { name: 'Game over', background: '#222222' } });
  check('add_scene: a scene with an id from its name', r.ok && file('mini').scenes.some((s) => s.id === 'game-over' && s.width === 720), r.text);
  r = await call('add_rule', { scene: 'level-1', rule: { when: { type: 'variable', name: 'score', op: '>=', value: 30 }, then: [{ type: 'goToScene', scene: 'game-over' }] } });
  check('a rule that goes to the new scene', r.ok, r.text);
  r = await call('remove_scene', { scene: 'game-over' });
  check('remove_scene is refused while a rule goes to it', !r.ok && r.text.includes('game-over'), r.text);
  r = await call('make_levels', { scene: 'level-1', count: 1 });
  check('make_levels: a harder level after the first', r.ok && file('mini').scenes.length === 3, r.text.slice(0, 400));

  r = await call('export_web');
  const zip = readdirSync(games).find((f) => f.endsWith('.zip'));
  check('export_web: a .zip in the games folder', r.ok && zip === 'mini-catch-web.zip' && readFileSync(resolve(games, zip)).subarray(0, 2).toString() === 'PK', r.text);
  r = await call('report_missing', { wanted: 'A rope swing the player can grab', didInstead: 'Used a moving platform' });
  check('report_missing: written to MISSING.md in the games folder', r.ok && readFileSync(resolve(games, 'MISSING.md'), 'utf8').includes('A rope swing') && readFileSync(resolve(games, 'MISSING.md'), 'utf8').includes('mini'), r.text);

  // The owner changes the file by hand: the next change starts from what is in it.
  const byHand = file('mini');
  byHand.meta.name = 'Renamed by hand';
  writeFileSync(resolve(games, 'mini.json'), JSON.stringify(byHand));
  r = await call('change_settings', { meta: { background: '#123456' } });
  check('a change after the file was changed by hand keeps the hand change', r.ok && file('mini').meta.name === 'Renamed by hand' && file('mini').meta.background === '#123456' && r.text.includes('changed outside'), r.text);

  r = await call('save_game', { as: 'mini-copy' });
  const listed = await call('list_games');
  check('save_game: a copy under a new name, opened; list_games shows both', r.ok && existsSync(resolve(games, 'mini-copy.json')) && listed.text.includes('mini-copy  (open)') && listed.text.includes('- mini '), listed.text);
  r = await call('save_game', { as: '../mini-escape' });
  check('hard limit: save_game cannot write outside the folder', !r.ok && !existsSync(resolve(work, 'mini-escape.json')), r.text);

  // Encounters (milestone 2, B): one call puts spacing, spawning rules and attack turns on a group of enemies.
  r = await call('set_encounter', { profile: 'fair', enemy: 'bat', player: 'player' });
  check('set_encounter: refused, with why, when no enemy of that group chases the player', !r.ok && r.text.includes('"bat"'), r.text);
  r = await call('add_prefab', { scene: 'level-1', prefab: { id: 'bat', name: 'Bat', x: 0, y: 0, width: 70, height: 50, visual: { kind: 'ellipse', color: '#7e57c2' }, tags: ['bat'], behaviors: [{ type: 'chase', targetTag: 'player', speed: 120 }, { type: 'attack', targetTag: 'player', reach: 30, telegraph: 0.2, active: 0.2, cooldown: 1 }] } });
  r = await call('add_rule', { scene: 'level-1', rule: { id: 'bats', when: { type: 'every', seconds: 2 }, condition: null, then: [{ type: 'spawn', prefab: 'bat', at: 'inView' }] } });
  r = await call('set_encounter', { profile: 'fair', enemy: 'bat', player: 'player' });
  const bat = file('mini-copy').scenes[0].prefabs.find((o) => o.id === 'bat');
  const bats = file('mini-copy').scenes[0].rules.find((x) => x.id === 'bats').then[0];
  check('set_encounter: chase space, spawn rules, attack slots and a readable warning, in one call', r.ok && bat.behaviors[0].space === 16 && bat.behaviors[1].telegraph === 0.6 && bats.awayFrom === 'player' && bats.minDistance === 200 && file('mini-copy').scenes[0].attackSlots?.total === 3, r.text.slice(0, 600));
  r = await call('search_catalogue', { search: 'attack warning telegraph' });
  check('search_catalogue finds the attack behavior and its trigger', r.ok && r.text.includes('attackPhase') && r.text.includes('telegraph'), r.text.slice(0, 300));

  // A genre game, as the editor's genre helper makes it.
  r = await call('create_game', { name: 'plat', from: 'platform', style: 'classic' });
  check('create_game from a genre: the finished platform game', r.ok && file('plat').scenes.length >= 4, r.text.slice(0, 300));
  r = await call('check_game');
  check('the genre game passes the check', r.ok, r.text.slice(0, 600));

  // ── The live link to the open editor (Phase 3) ──────────────────────────
  r = await call('open_editor');
  check('open_editor with no local server: says how to start it, changes nothing', !r.ok && r.text.includes('npm start'), r.text);
  const local = spawn(process.execPath, ['server/index.mjs'], { cwd: root, env: { ...process.env, PORT: String(EDITOR_PORT), PHONE_PORT: String(EDITOR_PORT - 1) }, stdio: 'ignore' });
  let browser = null;
  try {
    for (let i = 0; i < 100; i++) {
      const up = await fetch(`http://127.0.0.1:${EDITOR_PORT}/`).then((x) => x.ok, () => false);
      if (up) break;
      await sleep(200);
    }
    r = await call('open_editor');
    check('open_editor while no editor is open: says to open it', !r.ok && r.text.includes('not open'), r.text);
    browser = await launch();
    const { page, errors } = await openPage(browser, `http://127.0.0.1:${EDITOR_PORT}/`, { viewport: { width: 1500, height: 950 } });
    // The local server has no tab icon: that one missing file is not the editor's error.
    const missing = [];
    page.on('response', (x) => x.status() >= 400 && !x.url().endsWith('/favicon.ico') && missing.push(`${x.status()} ${x.url()}`));
    await until(page, () => window.__editor, null, 30000);
    await page.evaluate((p) => window.__editor.open(p), file('mini'));
    await until(page, () => document.querySelector('[data-agent-allow]'), null, 15000);
    const ed = () => page.evaluate(() => {
      const s = window.__editor.getState();
      const objects = s.project.scenes.find((x) => x.id === 'level-1').objects;
      return { ids: objects.map((o) => o.id), coin: objects.find((o) => o.id === 'coin')?.x, past: s.past.length, undo: document.querySelector('[data-undo]').title, status: document.querySelector('[data-agent-status]')?.textContent ?? '' };
    });
    r = await call('open_editor');
    check('open_editor: the game open in the editor, live', r.ok && r.text.includes('Renamed by hand') && r.text.includes('coin "Coin"'), r.text.slice(0, 300));
    let before = await ed();
    r = await call('add_object', { scene: 'level-1', object: { id: 'star', name: 'Star', x: 520, y: 300, width: 90, height: 90, visual: { kind: 'ellipse', color: '#fff176' } } });
    await sleep(300);
    let now = await ed();
    check('an agent\'s change appears in the editor at once, as ONE undo step with Persian words', r.ok && r.text.includes('in the editor') && now.ids.includes('star') && now.past === before.past + 1 && now.undo.includes('هوش مصنوعی: شیء اضافه شد'), `${r.text} | ${JSON.stringify(now)}`);
    check('the editor shows that an agent is connected and what it just did', now.status.includes('وصل') && now.status.includes('شیء اضافه شد'), now.status);
    await page.screenshot({ path: resolve(shots, 'mcp-editor-live.png') });
    check('nothing is written to the games folder while working in the editor', !file('mini').scenes[0].objects.some((o) => o.id === 'star'));
    r = await call('add_rule', { scene: 'level-1', rule: { when: { type: 'tap' }, then: [{ type: 'destroy', target: { by: 'id', id: 'starr' } }] } });
    await sleep(200);
    check('a bad change is refused and the editor is left as it was', !r.ok && r.text.includes('Did you mean "star"?') && (await ed()).past === now.past, r.text);

    // The owner deletes the star by hand: the agent sees it, and cannot undo the owner's step.
    await page.evaluate(() => [...document.querySelectorAll('.object-list .row')].find((x) => x.querySelector('.row-name').textContent === 'Star')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await sleep(150);
    await page.keyboard.press('Delete');
    await sleep(200);
    r = await call('game_summary', { scene: 'level-1' });
    check('the owner\'s own change in the editor is seen by the agent on its next call', !(await ed()).ids.includes('star') && r.ok && !r.text.includes('star "Star"') && r.text.includes('coin "Coin"'), r.text.slice(0, 400));
    r = await call('undo');
    check('undo is refused when the last step in the editor is the owner\'s', !r.ok && r.text.includes('not the agent'), r.text);
    r = await call('change_object', { scene: 'level-1', id: 'coin', changes: { x: 600 } });
    await sleep(200);
    const moved = (await ed()).coin;
    r2 = await call('undo');
    await sleep(200);
    check('the agent\'s own step is undone in the editor', r.ok && moved === 600 && r2.ok && (await ed()).coin === 200, `${moved} ${r2.text}`);

    // The owner switches the agent off: refused, nothing changes; on again: it works.
    await page.click('[data-agent-allow]');
    await sleep(400);
    before = await ed();
    r = await call('change_object', { scene: 'level-1', id: 'coin', changes: { x: 650 } });
    await sleep(200);
    check('switched off in the editor: the agent is refused and nothing changes', !r.ok && r.text.includes('switched the AI agent off') && (await ed()).coin === 200 && (await ed()).past === before.past, r.text);
    await page.click('[data-agent-allow]');
    await sleep(400);
    r = await call('change_object', { scene: 'level-1', id: 'coin', changes: { x: 650 } });
    await sleep(200);
    check('switched on again: the change goes in', r.ok && (await ed()).coin === 650, r.text);
    const real = errors.filter((e) => !e.startsWith('Failed to load resource')).concat(missing);
    check('the editor had no errors', real.length === 0, real.slice(0, 3).join(' | '));
  } finally {
    await browser?.close();
    local.kill();
  }

  check('hard limit: nothing was written outside the games folder', readdirSync(work).sort().join(',') === outsideBefore && JSON.parse(readFileSync(resolve(work, 'outside.json'), 'utf8')).secret === true, readdirSync(work).join(','));
} finally {
  await client.close();
}
if (serverLog.includes('Error')) console.log(`Server log:\n${serverLog.slice(-2000)}`);
finish();
