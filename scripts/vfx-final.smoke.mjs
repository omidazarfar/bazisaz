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
  assert.equal(failures.length, 0, failures.join(', '));
} finally { await engine.close(); }
