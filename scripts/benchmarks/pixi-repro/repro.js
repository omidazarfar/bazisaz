// Minimal PixiJS 8.23 reproduction (no engine code): a Graphics inside a container, rendered once, then destroyed.
// `container.destroy({ children: true })` passes its options object to the Graphics, and Graphics.destroy(options)
// destroys the context it created only when `options` is falsy or says `context: true`; so the renderer's
// graphics-context table keeps every such context (and its batches) until its own GC unloads it (unused 60 s,
// checked every 30 s, only while rendering).
import { Application, Container, Graphics } from 'pixi.js';

window.run = async (mode, n) => {
  const app = new Application();
  await app.init({ width: 200, height: 200, autoStart: false, preference: 'webgl' });
  document.body.appendChild(app.canvas);
  for (let i = 0; i < n; i++) {
    const box = new Container();
    box.addChild(new Graphics().roundRect(0, 0, 100, 40, 12).fill({ color: 0x0d1330 }));
    app.stage.addChild(box);
    app.render();
    if (mode === 'children') box.destroy({ children: true });
    else if (mode === 'children+context') box.destroy({ children: true, context: true });
    else { for (const c of box.removeChildren()) c.destroy(); box.destroy(); }
  }
  app.render();
  const items = app.renderer.graphicsContext._managedContexts.items;
  let live = 0;
  for (const k in items) if (items[k]) live++;
  const out = { mode, destroyed: n, contextsStillHeldByRenderer: live, renderer: app.renderer.name };
  app.destroy(true, { children: true, context: true });
  return out;
};
