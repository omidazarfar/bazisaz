import { IDENTITIES } from './identities';
import { THEMES } from './themes';
/** The compact, serialisable presentation catalogue (written to docs/agents/presentation.json by scripts/m4a-catalogue.mjs; a test keeps them equal). */
export function presentationCatalogue() {
  return {
    about: 'M4.A semantic visual identities and art directions. Identities compile to the existing declarative vector-v1 art; hitboxes are never changed. Use apply_presentation.',
    themes: THEMES.map((t) => ({ id: t.id, name: t.name, about: t.about, palettes: Object.keys(t.palettes), defaultPalette: t.defaultPalette, font: t.fontFamily, sky: t.sky, background: t.background, audio: t.audio, keywords: t.keywords, motion: t.motion, ui: t.ui })),
    identities: IDENTITIES.map((d) => ({ id: d.id, family: d.family, about: d.about, variants: d.variants, suggested: d.suggested, animation: d.animation, sound: d.sound })),
  };
}
