import assert from 'node:assert/strict';
import { loadEngine } from './catalogue/build.mjs';
const engine = await loadEngine();
try {
  const { VfxSystem, VFX_BUDGET } = await engine.load('/src/runtime/vfx.ts');
  const { Container } = await engine.load('pixi.js');
  const layer = new Container();
  const host = { light: false, time: 0, reducedMotion: () => false, vfxLayer: () => layer };
  const at = { x: 0, y: 0, angle: 0, to: null, entity: null, follow: false, fixed: false, color: 0xffffff, scale: 1, owner: null, name: 'probe' };
  const ring = { kind: 'ring', seconds: 1, radius: 20, width: 2, color: 'main', alpha: 1 };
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
  assert.equal(failures.length, 0, failures.join(', '));
} finally { await engine.close(); }
