import type { Container } from 'pixi.js';

/**
 * Destroys a display object and everything inside it, including the drawing data of every Graphics in it.
 *
 * PixiJS 8 (checked on 8.23.0): `Graphics.destroy(options)` destroys the GraphicsContext the Graphics made for itself
 * only when `options` is false/absent or says `context: true`; `container.destroy({ children: true })` hands the same
 * object to its children, so their contexts were left registered in the renderer (with their batches) until PixiJS's
 * own resource GC unloaded them — 60 s after last use, checked every 30 s, and only while frames are rendered. Every
 * Graphics in this engine draws into its own context (none is shared), so destroying them with the object is right.
 * Textures and texture sources are NOT destroyed (they may be shared: images, gradients, text textures go back to
 * their pools when their objects are destroyed). Reproduction: scripts/benchmarks/pixi-repro.
 */
export function destroyTree(view: Container): void {
  view.destroy({ children: true, context: true });
}
