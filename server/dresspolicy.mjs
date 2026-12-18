// Decides whether export may dress a game on its own. When unsure: leave it alone.
export function wantsDress(project, cast) {
  const meta = project.meta || {}
  if (meta.kit) return { dress: false, why: 'it already has a kit' }
  if (meta.artDirection || meta.presentation) return { dress: false, why: 'it already has an art direction' }
  if (meta.style || meta.vfx) return { dress: false, why: `it sets a deliberate style (${meta.style || meta.vfx})` }
  const scenes = project.scenes || []
  for (const s of scenes) {
    if (s.sky && s.sky !== 'none') return { dress: false, why: `scene "${s.name || s.id}" has a sky` }
    for (const k of ['weather', 'vignette', 'bloom', 'darkness', 'look']) {
      if (s[k] && s[k] !== 'none') return { dress: false, why: `scene "${s.name || s.id}" sets ${k}` }
    }
  }
  const objs = scenes.flatMap(s => [...(s.objects || []), ...(s.prefabs || [])])
  if (objs.some(o => o.visual && o.visual.kind === 'image')) return { dress: false, why: 'it already uses pictures' }
  if (Object.keys(project.assets || {}).length) return { dress: false, why: 'it already has assets' }
  if (cast && cast.unsure) return { dress: false, why: 'cannot tell what the objects are' }
  return { dress: true, why: 'all objects are plain shapes and nothing is styled' }
}
