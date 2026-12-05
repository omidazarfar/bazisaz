import { isBuiltinMusic } from '../../format/types';
import { actionBlock } from '../types';

export const playMusic = actionBlock({
  type: 'playMusic',
  still: true,
  editor: {
    title: 'عوض کردن موسیقی',
    about: 'به‌جای موسیقی صحنه، یکی از صداهایی را که اضافه کرده‌ای پشت‌سرهم پخش می‌کند؛ مثل موسیقی تند برای غول آخر. «هیچ» موسیقی را قطع می‌کند.',
    make: ({ project }) => ({ type: 'playMusic', music: Object.keys(project.assets).find((id) => project.assets[id].type === 'sound') ?? '' }),
    fields: [
      { key: 'music', label: 'کدام موسیقی', kind: 'music' },
      { key: 'fade', kind: 'slider', label: 'آرام عوض شود (ثانیه)', hint: 'موسیقی قبلی در این مدت آرام می‌شود و این یکی بلند. صفر یعنی یک‌باره.', min: 0, max: 4, step: 0.1, advanced: true },
    ],
  },
  sentence: (a, { project }) => {
    const own = project.assets[a.music];
    if (isBuiltinMusic(a.music)) return `موسیقی آماده‌ی «${a.music.slice(6)}» را پخش کن`;
    return own?.type === 'sound' ? `موسیقی «${own.name}» را پخش کن` : 'موسیقی را قطع کن';
  },
  // An empty music is silence, which plays fine.
  check: (a, { project, say, hint }) => {
    if (a.fade !== undefined && !(Number.isFinite(a.fade) && a.fade >= 0 && a.fade <= 10)) say('needs "fade" in seconds between 0 and 10. Fix: e.g. "fade": 1, or leave it out.');
    if (a.music !== '' && project.assets[a.music]?.type !== 'sound' && !isBuiltinMusic(a.music)) say(`plays missing music "${a.music}".${hint('music', a.music)} Fix: use one of these, or "" to stop the music.`);
  },
  // Built-in music too (before 2026-12-04 it passed the check but did nothing when the game ran).
  run: (game, action) => {
    if (action.music !== '' && game.project.assets[action.music]?.type !== 'sound' && !isBuiltinMusic(action.music)) return;
    game.musicOverride = action.music;
    game.playMusic(action.fade);
  },
});
