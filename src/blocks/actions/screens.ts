import { actionBlock } from '../types';

// Screens over the game (gap 9 of Night Survivors, 2026-11-29): a level-up choice, a shop or an inventory drawn
// over a running scene. The objects of a screen (GameObject.screen) wait hidden; opening the screen shows them all,
// pausing the game if asked (taps still work), and closing it hides them and lets the game go on.
declare module '../../format/types' {
  interface MoreActions {
    /**
     * Shows every object of a screen over the game (the objects with that `screen`): a level-up choice, a shop during play. With `pause` (true when left out), the game waits behind it; taps still act. "pause": false keeps it running.
     * @example
     * {"type":"openScreen","screen":"levelup","pause":true}
     */
    openScreen: { type: 'openScreen'; screen: string; pause?: boolean };
    /**
     * Hides a screen over the game again; a game paused for it goes on.
     * @example
     * {"type":"closeScreen","screen":"levelup"}
     */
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
  sentence: (a) => `صفحه‌ی «${a.screen || '؟'}» را روی بازی باز کن${a.pause !== false ? ' و بازی را نگه دار' : ''}`,
  check: (a, { say, scene, hint }) => {
    if (!screensOf(scene.objects).includes(a.screen)) say(`opens screen "${a.screen}", which no object of the scene belongs to.${hint('screen', a.screen)} Fix: give the objects of that screen "screen": "${a.screen}", or open one of these.`);
  },
  // Left out, "pause" is true, as documented (gap 5 of the Star Hopper trial: absent, the game ran on behind its pause screen).
  run: (game, a) => game.openScreen(a.screen, a.pause !== false),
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
  check: (a, { say, scene, hint }) => {
    if (!screensOf(scene.objects).includes(a.screen)) say(`closes screen "${a.screen}", which no object of the scene belongs to.${hint('screen', a.screen)} Fix: close one of these.`);
  },
  run: (game, a) => game.closeScreen(a.screen),
});
