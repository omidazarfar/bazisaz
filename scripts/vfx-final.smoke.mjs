import assert from 'node:assert/strict';
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { sampleProject, loadEngine } from './catalogue/build.mjs';
const engine = await loadEngine();
try {
  const { VfxSystem, VFX_BUDGET } = await engine.load('/src/runtime/vfx.ts');
  const engineSound = await engine.load('/src/runtime/sound.ts');
  const format = await engine.load('/src/format/vfx.ts');
  const layer = new Container();
  const host = { light: false, time: 0, reducedMotion: () => false, vfxLayer: () => layer };
  const at = { x: 0, y: 0, angle: 0, to: null, entity: null, follow: false, fixed: false, color: 0xffffff, scale: 1, owner: null, name: 'probe' };
  const ring = { kind: 'ring', seconds: 1, radius: 20, width: 2, color: 'main', alpha: 1 };
  const quality = await engine.load('/src/editor/quality.ts');
  const failures = [];
  const test = (name, fn) => { try { fn(); console.log('PASS', name); } catch (e) { failures.push(name); console.log('FAIL', name, e.message); } };
  test('same-frame priority eviction keeps arrays bounded', () => {
    const vfx = new VfxSystem(host);
    for (let i = 0; i < 400; i++) vfx.play({ priority: i < 48 ? 'cosmetic' : 'critical', parts: [ring] }, at);
    assert.ok(vfx.shapes.length <= VFX_BUDGET.shapes * 1.25, `array length ${vfx.shapes.length}`);
    vfx.destroy();
  });
  test('critical delayed parts stay within pending limit', () => {
    const vfx = new VfxSystem(host);
    for (let i = 0; i < 80; i++) vfx.play({ priority: 'critical', parts: Array.from({ length: 12 }, () => ({ ...ring, delay: 1 })) }, at);
    assert.ok(vfx.read().pending <= VFX_BUDGET.pending, `pending ${vfx.read().pending}`);
    vfx.destroy();
  });
  test('pooled shapes release instance and definition references', () => {
    const vfx = new VfxSystem(host);
    vfx.play({ parts: [ring] }, at);
    vfx.step(2);
    assert.equal(vfx.shapePool[0].inst, null);
    assert.equal(vfx.shapePool[0].part, null);
    vfx.destroy();
  });
  test('inactive trail detaches its live head and reactivation starts fresh', () => {
    const vfx = new VfxSystem(host);
    const view = new Container();
    layer.addChild(view);
    const e = { x: 0, y: 0, width: 10, height: 10, view, alive: true, visible: true, facing: 1, def: { id: 'mover' } };
    const settings = { color: '#ffffff', width: 10, seconds: 0.25 };
    vfx.streak(e, settings, true);
    e.x = 30;
    vfx.streak(e, settings, true);
    vfx.streak(e, settings, false);
    assert.equal(vfx.trails.get(e).orphan, true);
    e.x = 100;
    vfx.streak(e, settings, true);
    assert.equal(vfx.trails.get(e).count, 1);
    vfx.destroy();
    view.destroy();
  });
  test('arbitrary reduced-motion screen tint is capped at 0.06', () => {
    const vfx = new VfxSystem({ ...host, reducedMotion: () => true, screenSize: () => ({ width: 100, height: 100 }) });
    vfx.play({ parts: [{ kind: 'screen', seconds: 0.2, alpha: 0.5, color: 'main' }] }, at);
    assert.ok(vfx.screen.alpha <= 0.06);
    vfx.destroy();
  });
  test('essential warnings survive ordinary instance saturation with a bounded reserve', () => {
    const vfx = new VfxSystem(host);
    for (let i = 0; i < 80; i++) vfx.play({ priority: 'critical', parts: [{ ...ring, delay: 1 }] }, at);
    for (let i = 0; i < 400; i++) vfx.play({ priority: 'critical', parts: [ring] }, { ...at, kind: 'warning', owner: 'sequence:warning' });
    const reading = vfx.read();
    assert.equal(reading.warnings.active, VFX_BUDGET.warnings);
    assert.equal(reading.warnings.admitted, VFX_BUDGET.warnings);
    assert.equal(reading.warnings.degraded, VFX_BUDGET.warnings);
    assert.equal(reading.warnings.unrepresented, 400 - VFX_BUDGET.warnings);
    assert.ok(reading.effects <= 80);
    vfx.releaseOwner('sequence:warning');
    assert.equal(vfx.read().warnings.active, 0);
    vfx.destroy();
  });
  test('delayed warnings reserve before their delay and cancel without pending parts', () => {
    const vfx = new VfxSystem({ ...host, light: true });
    vfx.play({ priority: 'critical', parts: [{ ...ring, delay: 1 }] }, { ...at, kind: 'warning', owner: 'sequence:delayed' });
    assert.equal(vfx.read().warnings.active, 1);
    assert.equal(vfx.read().pending, 0);
    vfx.releaseOwner('sequence:delayed');
    vfx.step(2);
    assert.equal(vfx.read().warnings.active, 0);
    vfx.destroy();
  });
  test('warning expiry and scene cleanup recycle their owned graphics', () => {
    const vfx = new VfxSystem(host);
    vfx.play({ priority: 'critical', parts: [ring] }, { ...at, kind: 'warning' });
    host.time = 2;
    vfx.step(2);
    assert.equal(vfx.read().warnings.active, 0);
    assert.equal(vfx.warningPool.length, 1);
    host.time = 0;
    vfx.play({ priority: 'critical', parts: [ring] }, { ...at, kind: 'warning' });
    vfx.clear();
    assert.equal(vfx.read().warnings.active, 0);
    vfx.destroy();
    assert.equal(vfx.warningPool.length, 0);
  });
  for (const automaticFirst of [true, false]) test(`event arbitration executes immediate feedback once, automaticFirst=${automaticFirst}`, () => {
    let sounds = 0;
    const vfx = new VfxSystem({ ...host, soundFx: () => sounds++ });
    const entity = {};
    const effect = { parts: [{ kind: 'sound', sound: 'hit' }] };
    const automatic = () => vfx.play(effect, { ...at, entity, kind: 'hit', moment: true });
    const explicit = () => vfx.play(effect, { ...at, entity, kind: 'hit' });
    vfx.beginEvent();
    if (automaticFirst) { automatic(); explicit(); } else { explicit(); automatic(); }
    vfx.endEvent();
    assert.equal(sounds, 1);
    assert.equal(vfx.read().yielded, 1);
    vfx.beginEvent();
    automatic();
    vfx.endEvent();
    assert.equal(sounds, 2, 'a second event at the same time is independent');
    vfx.destroy();
  });
  test('rejected explicit admission preserves deferred automatic feedback', () => {
    let sounds = 0;
    const vfx = new VfxSystem({ ...host, soundFx: () => sounds++ });
    for (let i = 0; i < 64; i++) vfx.play({ priority: 'critical', parts: [{ ...ring, delay: 1 }] }, at);
    const entity = {};
    vfx.beginEvent();
    vfx.play({ priority: 'critical', parts: [{ kind: 'sound', sound: 'hit' }] }, { ...at, entity, kind: 'hit', moment: true });
    assert.equal(vfx.play({ parts: [ring] }, { ...at, entity, kind: 'hit' }), 0);
    vfx.endEvent();
    assert.equal(sounds, 1);
    assert.equal(vfx.read().yielded, 0);
    vfx.destroy();
  });
  test('event replacement prevents delayed automatic parts from being queued', () => {
    const vfx = new VfxSystem(host);
    const entity = {};
    vfx.beginEvent();
    vfx.play({ parts: [{ ...ring, delay: 1 }] }, { ...at, entity, kind: 'defeat', moment: true });
    vfx.play({ parts: [ring] }, { ...at, entity, kind: 'defeat' });
    vfx.play({ parts: [ring] }, { ...at, entity, kind: 'slash' });
    vfx.endEvent();
    assert.equal(vfx.read().pending, 0);
    assert.equal(vfx.read().shapes, 2);
    vfx.destroy();
  });
  test('sequence run cancellation releases deferred moments and preserves a newer run', () => {
    let sounds = 0;
    const vfx = new VfxSystem({ ...host, soundFx: () => sounds++ });
    vfx.beginEvent();
    vfx.play({ parts: [{ kind: 'sound', sound: 'hit' }] }, { ...at, owner: 'sequence:demo', runId: 1, moment: true });
    vfx.releaseOwner('sequence:demo', 1);
    vfx.endEvent();
    assert.equal(sounds, 0);
    vfx.play({ parts: [ring] }, { ...at, owner: 'sequence:demo', runId: 2 });
    vfx.releaseOwner('sequence:demo', 1);
    assert.equal(vfx.read().effects, 1);
    vfx.releaseOwner('sequence:demo', 2);
    assert.equal(vfx.read().effects, 0);
    vfx.destroy();
  });
  test('afterimages release externally destroyed shared GraphicsContexts before drawing', () => {
    const vfx = new VfxSystem(host);
    const view = new Graphics().rect(0, 0, 10, 10).fill(0xffffff);
    layer.addChild(view);
    const entity = { ...at, view, alive: true, visible: true, width: 10, height: 10, facing: 1, def: { id: 'shape' } };
    assert.equal(vfx.ghostOf(entity, 1, undefined, 0.5), true);
    view.context.destroy();
    vfx.step(0.01);
    assert.equal(vfx.read().ghosts, 0);
    vfx.destroy();
    view.destroy({ context: false });
  });
  test('afterimages release externally destroyed shared textures before drawing', () => {
    const vfx = new VfxSystem(host);
    const texture = new Texture({ source: Texture.WHITE.source });
    const view = new Sprite(texture);
    layer.addChild(view);
    const entity = { ...at, view, alive: true, visible: true, width: 10, height: 10, facing: 1, def: { id: 'sprite' } };
    assert.equal(vfx.ghostOf(entity, 1, undefined, 0.5), true);
    texture.destroy(false);
    vfx.step(0.01);
    assert.equal(vfx.read().ghosts, 0);
    vfx.destroy();
    view.destroy();
    assert.equal(Texture.WHITE.source.destroyed, false);
  });
  test('randomized VFX never consume the gameplay Math.random stream', () => {
    const original = Math.random;
    let calls = 0;
    Math.random = () => { calls++; return 0.5; };
    try {
      const vfx = new VfxSystem(host);
      for (let i = 0; i < 100; i++) vfx.play({ parts: [{ ...ring, radius: [10, 30], width: [1, 4] }] }, at);
      assert.equal(calls, 0);
      vfx.destroy();
    } finally { Math.random = original; }
  });
  test('a removed streak behavior stops following on its first missing update', () => {
    const vfx = new VfxSystem(host);
    const view = new Container();
    const entity = { ...at, view, alive: true, visible: true, width: 10, height: 10, facing: 1, def: { id: 'mover' } };
    vfx.streak(entity, { color: '#ffffff', width: 10, seconds: 0.25 }, true);
    host.time = 0.01;
    vfx.step(0.01);
    assert.equal(vfx.trails.get(entity).orphan, true);
    host.time = 0;
    vfx.destroy();
    view.destroy();
  });
  test('mixed sprite and graphics ghost pools share a total capacity of 64', () => {
    const vfx = new VfxSystem(host);
    const sources = [];
    for (const sprite of [false, true]) {
      for (let i = 0; i < 64; i++) {
        const view = sprite ? new Sprite(Texture.WHITE) : new Graphics().rect(0, 0, 10, 10).fill(0xffffff);
        sources.push(view);
        layer.addChild(view);
        const entity = { ...at, view, alive: true, visible: true, width: 10, height: 10, facing: 1, def: { id: `source-${sprite}-${i}` } };
        assert.equal(vfx.ghostOf(entity, 1, undefined, 0.5), true);
      }
      vfx.clear();
    }
    assert.ok(vfx.read().pools.ghosts <= 64);
    vfx.destroy();
    for (const source of sources) source.destroy({ context: true });
    assert.equal(Texture.WHITE.destroyed, false);
  });
  test('audio clock disposal releases callbacks and preserves a newer owner', () => {
    const sound = engineSound;
    let oldReads = 0;
    let newReads = 0;
    const releaseOld = sound.setAudioClock(() => { oldReads++; return 0; });
    const releaseNew = sound.setAudioClock(() => { newReads++; return 0; });
    releaseOld?.();
    sound.audioState();
    assert.equal(oldReads, 0);
    assert.equal(newReads, 1);
    releaseNew?.();
    sound.audioState();
    assert.equal(newReads, 1);
  });
  test('critical ghost admission evicts cosmetic ghosts and cosmetic owner limits preserve critical ghosts', () => {
    const vfx = new VfxSystem(host);
    const sources = [];
    const make = (id) => {
      const view = new Sprite(Texture.WHITE);
      sources.push(view);
      layer.addChild(view);
      return { ...at, view, alive: true, visible: true, width: 10, height: 10, facing: 1, def: { id } };
    };
    for (let i = 0; i < 64; i++) vfx.ghostOf(make(`cosmetic-${i}`), 1, undefined, 0.5);
    const entity = make('critical');
    const id = vfx.play({ priority: 'critical', parts: [{ kind: 'ghost', seconds: 1 }] }, { ...at, entity });
    assert.ok(id > 0);
    assert.equal(vfx.read().ghosts, 64);
    assert.equal(vfx.ghostOf(entity, 1, undefined, 0.5, null, 1), false);
    assert.equal(vfx.ghosts.find((g) => g.owner === entity).inst.priority, 'critical');
    vfx.destroy();
    for (const source of sources) source.destroy();
  });
  test('custom warning metadata reserves communication independently of presentation priority', () => {
    const vfx = new VfxSystem(host);
    for (let i = 0; i < 80; i++) vfx.play({ priority: 'critical', parts: [{ ...ring, delay: 1 }] }, at);
    const effect = format.effectNamed('customWarning', [{ id: 'customWarning', warning: true, parts: [ring] }]);
    assert.ok(vfx.play(effect, at) > 0);
    assert.equal(vfx.read().warnings.active, 1);
    assert.equal(vfx.read().warnings.degraded, 1);
    vfx.destroy();
  });
  test('attack indicator updates coalesce and a missing update releases its reservation', () => {
    const vfx = new VfxSystem(host);
    const view = new Container();
    const entity = { ...at, view, alive: true, visible: true, width: 10, height: 10, facing: 1, def: { id: 'attacker' } };
    for (let i = 0; i < 10; i++) vfx.attackWarning(entity, { x: 100, y: 0 }, 0.6, i / 10, '#ff3b30');
    vfx.step(0);
    assert.equal(vfx.read().warnings.active, 1);
    assert.equal(vfx.read().warnings.visible, 1);
    assert.equal(vfx.read().warnings.coalesced, 9);
    const path = vfx.warnings[0].g.context.instructions.at(-1).data.path.instructions;
    assert.equal(path[0].action, 'moveTo', 'progress arc begins at its circumference, never the canvas origin');
    assert.deepEqual(path[0].data, [5, -6]);
    host.time = 0.01;
    vfx.step(0.01);
    assert.equal(vfx.read().warnings.active, 0);
    assert.equal(vfx.attackWarnings.size, 0);
    host.time = 0;
    vfx.destroy();
    view.destroy();
  });
  test('legacy fullscreen admission and D screen parts share a duration and frequency budget', () => {
    const vfx = new VfxSystem(host);
    assert.equal(vfx.admitScreenFlash(0.6), true);
    assert.equal(vfx.play({ parts: [{ kind: 'screen', seconds: 0.1, alpha: 0.5, color: 'main' }] }, at), 0);
    host.time = 0.35;
    assert.equal(vfx.admitScreenFlash(0.1), false);
    host.time = 0.61;
    assert.equal(vfx.admitScreenFlash(0.1), true);
    assert.equal(vfx.read().screenFlash.admitted, 2);
    assert.equal(vfx.read().screenFlash.rejected, 2);
    host.time = 0;
    vfx.destroy();
  });
  test('curated slash is visible on its first frame and custom legacy sweep remains compatible', () => {
    const vfx = new VfxSystem(host);
    const part = format.VFX_PRESETS.slash.parts[0];
    vfx.play({ parts: [part] }, at);
    assert.ok(vfx.shapes[0].g.context.instructions.length > 0);
    const legacy = { ...part };
    delete legacy.taper;
    delete legacy.sweepSeconds;
    vfx.play({ parts: [legacy] }, at);
    assert.equal(vfx.shapes[1].g.context.instructions.length, 0);
    vfx.destroy();
  });
  test('slash control fields and warning intent validate scalar authoring inputs', () => {
    const part = { ...format.VFX_PRESETS.slash.parts[0] };
    for (const invalid of [-1, 0.6, [0.1, 0.2], null]) assert.ok(format.vfxPartsProblems([{ ...part, taper: invalid }]).length > 0);
    for (const invalid of [0, 1, [0.01, 0.1], null]) assert.ok(format.vfxPartsProblems([{ ...part, sweepSeconds: invalid }]).length > 0);
    assert.equal(format.profileProblems({ id: 'warningTest', warning: true, parts: [ring] }).length, 0);
    assert.ok(format.profileProblems({ id: 'warningTest', warning: 'yes', parts: [ring] }).length > 0);
  });
  test('rapid streak reactivation at 15 fps keeps one bounded path and never bridges a teleport', () => {
    const vfx = new VfxSystem(host), view = new Container();
    const e = { x: 0, y: 0, width: 10, height: 10, view, alive: true, visible: true, facing: 1, def: { id: 'rapid' } };
    const settings = { color: '#ffffff', width: 10, seconds: 0.25 };
    for (let frame=0; frame<300; frame++) {
      host.time += 1/15;
      e.x += frame%20 === 0 ? 500 : 12;
      const on = frame%4 !== 3;
      vfx.streak(e, settings, on); vfx.step(1/15);
      assert.ok(vfx.trails.size <= 1);
      const trail = vfx.trails.get(e);
      if (trail) { assert.ok(trail.count <= VFX_BUDGET.samples); assert.ok(trail.longest < 260); }
    }
    host.time += 1; vfx.step(1);
    assert.equal(vfx.read().trails, 0); assert.ok(vfx.trailPool.length <= VFX_BUDGET.trails);
    host.time=0; vfx.destroy(); view.destroy();
  });
  test('authoring notes distinguish warning timing and immediate owned sequence completion', () => {
    const p = sampleProject(), scene=p.scenes[0];
    scene.objects[1].behaviors.push({type:'attack',targetTag:'player',reach:20,telegraph:.8,active:.2,cooldown:1});
    scene.rules.push({id:'mismatch',when:{type:'attackPhase',target:{by:'id',id:scene.objects[1].id},phase:'telegraph'},condition:null,then:[{type:'vfx',effect:'warning',at:'first'}]});
    scene.sequences=[{id:'ends',steps:[{do:[{type:'vfx',effect:'hit',at:{by:'id',id:scene.objects[0].id}}]}]}];
    let notes=quality.qualityNotes(p);
    assert.ok(notes.some(n=>n.id==='vfx-warning-timing'));
    assert.ok(notes.some(n=>n.id==='vfx-sequence-final-step'));
    scene.sequences[0].steps[0].do[0].outlive=true;
    scene.objects[1].behaviors.at(-1).telegraph=.6;
    notes=quality.qualityNotes(p);
    assert.ok(!notes.some(n=>n.id==='vfx-warning-timing'||n.id==='vfx-sequence-final-step'));
  });
  assert.equal(failures.length, 0, failures.join(', '));
} finally { await engine.close(); }
