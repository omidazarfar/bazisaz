import { actionBlock } from '../types';

// Screens over the game (gap 9 of Night Survivors, 2026-11-29): a level-up choice, a shop or an inventory drawn
// over a running scene. The objects of a screen (GameObject.screen) wait hidden; opening the screen shows them all,
// pausing the game if asked (taps still work), and closing it hides them and lets the game go on.
declare module '../../format/types' {
  interface MoreActions {
    openScreen: { type: 'openScreen'; screen: string; pause: boolean };
    closeScreen: { type: 'closeScreen'; screen: string };
  }
}

const screensOf = (objects: { screen?: string }[]) => [...new Set(objects.map((o) => o.screen).filter((s): s is string => Boolean(s)))];

export const openScreen = actionBlock({
  type: 'openScreen',
  still: true,
  editor: {
    title: 'باز کردن یک صفحه روی بازی',
    short: 'همه‌ی اشیای یک «صفحه‌ی روی بازی» را نشان می‌دهد؛ مثل پنجره‌ی انتخاب ارتقا یا فروشگاه وسط بازی. اگر بخواهی بازی پشتش می‌ایستد (لمس‌ها کار می‌کنند).',
    available: ({ scene }) => screensOf(scene.objects).length > 0,
    make: ({ scene }) => ({ type: 'openScreen', screen: screensOf(scene.objects)[0] ?? '', pause: true }),
    fields: [
      { key: 'screen', label: 'کدام صفحه', kind: 'screen' },
      { key: 'pause', label: 'بازی پشتش بایستد', kind: 'bool', fallback: true },
    ],
  },
  sentence: (a) => `صفحه‌ی «${a.screen || '؟'}» را روی بازی باز کن${a.pause ? ' و بازی را نگه دار' : ''}`,
  check: (a, { say, scene }) => {
    if (!screensOf(scene.objects).includes(a.screen)) say(`opens screen "${a.screen}", which no object of the scene belongs to.`);
  },
  run: (game, a) => game.openScreen(a.screen, a.pause),
});

export const closeScreen = actionBlock({
  type: 'closeScreen',
  still: true,
  editor: {
    title: 'بستن یک صفحه‌ی روی بازی',
    short: 'اشیای یک «صفحه‌ی روی بازی» را دوباره پنهان می‌کند؛ اگر بازی به خاطر آن ایستاده بود، ادامه پیدا می‌کند.',
    available: ({ scene }) => screensOf(scene.objects).length > 0,
    make: ({ scene }) => ({ type: 'closeScreen', screen: screensOf(scene.objects)[0] ?? '' }),
    fields: [{ key: 'screen', label: 'کدام صفحه', kind: 'screen' }],
  },
  sentence: (a) => `صفحه‌ی «${a.screen || '؟'}» را ببند`,
  check: (a, { say, scene }) => {
    if (!screensOf(scene.objects).includes(a.screen)) say(`closes screen "${a.screen}", which no object of the scene belongs to.`);
  },
  run: (game, a) => game.closeScreen(a.screen),
});
