import { clamp } from '../../runtime/math';
import { slider } from '../fields';
import { behaviorBlock } from '../types';

export const walker = behaviorBlock({
  type: 'walker',
  editor: {
    title: 'حرکت چپ و راست',
    about: 'به چپ و راست می‌رود و از صفحه بیرون نمی‌زند.',
    make: () => ({ type: 'walker', speed: 320, control: 'halves', leftTag: '', rightTag: '', ease: 0 }),
    fields: [
      slider('speed', 'سرعت', 50, 1000, 10),
      { key: 'control', label: 'چطور کنترل شود', kind: 'choice', options: [
        { value: 'halves', label: 'نیمه‌ی چپ و راست صفحه' },
        { value: 'buttons', label: 'با دکمه' },
        { value: 'auto', label: 'خودکار به راست' },
      ] },
      { key: 'leftTag', label: 'گروه دکمه‌ی چپ', kind: 'tag', showIf: (v) => v.control === 'buttons' },
      { key: 'rightTag', label: 'گروه دکمه‌ی راست', kind: 'tag', showIf: (v) => v.control === 'buttons' },
      { ...slider('ease', 'نرمی شروع و ایست', 0, 1, 0.05, 'صفر یعنی فوری. بیشتر یعنی آرام سرعت می‌گیرد و آرام می‌ایستد.', 'ثانیه'), fallback: 0, advanced: true },
      { ...slider('accel', 'زمان رسیدن به سرعت کامل', 0, 1, 0.01, 'جدا از ایستادن. ۰٫۰۸ حس تند و دقیق دارد؛ ۰٫۳ سنگین.', 'ثانیه'), fallback: 0, advanced: true },
      { ...slider('decel', 'زمان ایستادن', 0, 1, 0.01, 'وقتی دکمه را ول کنی چقدر طول بکشد تا بایستد.', 'ثانیه'), fallback: 0, advanced: true },
      { ...slider('turn', 'زمان برگشتن', 0, 1, 0.01, 'از سرعت کامل به یک طرف تا سرعت کامل به طرف دیگر. کم یعنی چرخش فوری.', 'ثانیه'), fallback: 0, advanced: true },
      { ...slider('air', 'کنترل در هوا', 0, 1, 0.05, '۱ یعنی در هوا هم مثل زمین فرمان می‌برد؛ کمتر یعنی پرش‌ها متعهدتر و سنگین‌تر.'), fallback: 1, advanced: true },
    ],
  },
  sentence: (b) => b.control === 'auto' ? 'خودش به راست می‌رود' : b.control === 'halves' ? 'با لمس نیمه‌ی چپ یا راست صفحه، به همان طرف می‌رود' : 'با دکمه‌های چپ و راست حرکت می‌کند',
  step: (game, e, b, frame) => {
    const { dt, W } = frame;
    let direction = 0;
    if (b.control === 'auto') direction = 1;
    else {
      if (game.keys.has('ArrowLeft')) direction -= 1;
      if (game.keys.has('ArrowRight')) direction += 1;
      if (b.control === 'halves') {
        for (const p of game.pointers.values()) direction += p.x < W / 2 ? -1 : 1;
      } else {
        if (game.held(b.leftTag)) direction -= 1;
        if (game.held(b.rightTag)) direction += 1;
      }
    }
    const wanted = Math.sign(direction) * b.speed;
    // Start, stop and turnaround each take their own time; without accel/decel/turn/air this is exactly the old `ease`.
    const ease = b.ease && b.ease > 0 ? b.ease : 0;
    const accel = b.accel ?? ease;
    const decel = b.decel ?? ease;
    const turning = wanted !== 0 && e.vx !== 0 && Math.sign(e.vx) !== Math.sign(wanted);
    const time = wanted === 0 ? decel : turning ? b.turn ?? accel + decel : accel;
    // A turnaround swings through twice the speed, so `turn` seconds cover the whole swing.
    const swing = turning ? 2 * b.speed : b.speed;
    const airborne = !e.grounded && Boolean(game.bodyOf(e)?.gravity);
    const control = airborne ? clamp(b.air ?? 1, 0, 1) : 1;
    if (time <= 0 && control >= 1) e.vx = wanted;
    else {
      // With an instant start (time 0) but limited air control, the swing is spread over frames by `air`.
      const change = (swing / (time > 0 ? time : dt)) * control * dt;
      e.vx += clamp(wanted - e.vx, -change, change);
    }
    frame.steered = true;
  },
});
