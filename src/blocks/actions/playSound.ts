import { SOUND_NAMES } from '../../format/types';
import { fa, slider, SOUND_LABEL } from '../fields';
import { actionBlock } from '../types';

export const playSound = actionBlock({
  type: 'playSound',
  still: true,
  editor: {
    title: 'پخش صدا',
    short: 'یکی از صداهای آماده یا صدای خودت را پخش می‌کند.',
    make: () => ({ type: 'playSound', sound: 'coin' }),
    fields: [
      { key: 'sound', label: 'کدام صدا', kind: 'sound' },
      { key: 'volume', kind: 'slider', label: 'بلندی صدا', min: 0, max: 100, step: 1, unit: '٪', fallback: 100 },
      { key: 'pitch', label: 'زیر و بمی (نیم‌پرده)', hint: 'مثبت زیرتر، منفی بم‌تر؛ می‌تواند فرمول باشد، مثل «combo» تا با هر ضربه‌ی پشت‌سرهم زیرتر شود.', kind: 'amount', fallback: 0, advanced: true },
      { ...slider('vary', 'تفاوت هر بار', 0, 100, 1, 'هر بار کمی زیرتر یا بم‌تر و آرام‌تر، تا تکرارش ماشینی نباشد. خالی یعنی همان که تنظیم صدای بازی می‌گوید.', '٪'), advanced: true },
      { key: 'channel', label: 'از کدام بلندی', kind: 'choice', options: [{ value: 'effects', label: 'صداهای بازی' }, { value: 'ui', label: 'صدای دکمه‌ها و منو' }], fallback: 'effects', advanced: true },
      { key: 'duck', label: 'موسیقی زیرش آرام شود', kind: 'bool', fallback: false, advanced: true },
    ],
  },
  sentence: (a, { project }) => {
    const own = project.assets[a.sound];
    return `صدای «${own?.type === 'sound' ? own.name : (SOUND_LABEL[a.sound as keyof typeof SOUND_LABEL] ?? a.sound)}» را پخش کن${a.volume !== undefined && a.volume !== 100 ? ` با بلندی ${fa(a.volume)}٪` : ''}`;
  },
  check: (a, { project, say, hint }) => {
    if (a.volume !== undefined && !(Number.isFinite(a.volume) && a.volume >= 0 && a.volume <= 100)) {
      say('needs a sound volume between 0 and 100. Fix: e.g. "volume": 80, or leave it out for full.');
    }
    if (a.vary !== undefined && !(Number.isFinite(a.vary) && a.vary >= 0 && a.vary <= 100)) say('needs "vary" between 0 and 100. Fix: e.g. "vary": 10, or leave it out.');
    if (typeof a.pitch === 'number' && !(a.pitch >= -24 && a.pitch <= 24)) say('needs "pitch" in semitones between -24 and 24. Fix: e.g. "pitch": 3, or a formula such as {"formula": "min(12, combo)"}.');
    if (a.channel !== undefined && a.channel !== 'effects' && a.channel !== 'ui') say('needs "channel" "effects" or "ui". Fix: "channel": "ui" for buttons and menus, or leave it out.');
    if (!(SOUND_NAMES as readonly string[]).includes(a.sound) && project.assets[a.sound]?.type !== 'sound') {
      say(`plays missing sound "${a.sound}".${hint('sound', a.sound)} Fix: use one of these.`);
    }
  },
  run: (game, action, context) => {
    const pitch = action.pitch === undefined ? undefined : game.amount(action.pitch, context);
    game.sound(action.sound, action.volume, { pitch: Number.isFinite(pitch) ? pitch : undefined, vary: action.vary, channel: action.channel, duck: action.duck });
  },
});
