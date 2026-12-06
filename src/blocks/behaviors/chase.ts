import { steerInCrowd } from '../../runtime/encounter';
import { fa, slider } from '../fields';
import { attackHold } from './attack';
import { group } from '../say';
import { behaviorBlock } from '../types';

export const chase = behaviorBlock({
  type: 'chase',
  editor: {
    title: 'تعقیب',
    about: 'دنبال نزدیک‌ترین شیء از یک گروه می‌رود.',
    make: () => ({ type: 'chase', targetTag: '', speed: 150, axis: 'both', range: 0, away: false, avoidTag: '' }),
    fields: [
      { key: 'targetTag', label: 'دنبال این گروه برود', kind: 'tag' },
      slider('speed', 'سرعت', 10, 1000, 10),
      { key: 'axis', label: 'در کدام جهت', hint: 'مثلاً راکت حریف در بازی تنیس فقط بالا و پایین دنبال توپ می‌رود.', kind: 'choice', fallback: 'both', advanced: true, options: [
        { value: 'both', label: 'هر دو' },
        { value: 'x', label: 'فقط چپ و راست' },
        { value: 'y', label: 'فقط بالا و پایین' },
      ] },
      { ...slider('range', 'فقط از این فاصله نزدیک‌تر', 0, 2000, 10, 'صفر یعنی از هر جای دنیا دنبالش می‌کند. با ۳۰۰، فقط وقتی بازیکن نزدیک‌تر از ۳۰۰ پیکسل بیاید متوجهش می‌شود.'), fallback: 0, advanced: true },
      { key: 'away', label: 'به‌جای دنبال کردن، فرار کند', hint: 'مثل موشی که از گربه دور می‌شود.', kind: 'bool', fallback: false, advanced: true },
      { key: 'avoidTag', label: 'دیوارهای این گروه را دور بزند', hint: 'دشمن به‌جای اینکه مستقیم به دیوار بخورد، راهش را در هزارتو پیدا می‌کند. خالی یعنی مستقیم برود.', kind: 'tag', fallback: '', advanced: true, showIf: (v) => !v.away },
      { key: 'fit', label: 'فقط از راه‌هایی که خودش جا می‌شود', hint: 'دشمن بزرگ از راه‌های پهن دور می‌زند و دشمن کوچک از راه‌های باریک می‌رود؛ هیچ‌وقت به دیوار فشار نمی‌آورد. اگر دری بسته یا باز شود، فوراً راه دیگری پیدا می‌کند. برای بازی‌های تازه پیشنهاد می‌شود.', kind: 'bool', fallback: false, advanced: true, showIf: (v) => !v.away && Boolean(v.avoidTag) },
      { key: 'ifNoWay', label: 'اگر راهی به اندازه‌اش نبود', kind: 'choice', fallback: 'closest', advanced: true, showIf: (v) => !v.away && Boolean(v.avoidTag) && Boolean(v.fit), options: [
        { value: 'closest', label: 'تا نزدیک‌ترین جای ممکن برود و صبر کند' },
        { value: 'wait', label: 'سر جایش صبر کند' },
      ] },
      { ...slider('space', 'فاصله از بقیه‌ی دشمن‌ها (لبه تا لبه)', 0, 200, 2, 'برای دسته‌ای از دشمن‌ها: هر کدام این‌قدر از لبه‌ی بقیه دور می‌ماند، بزرگ یا کوچک، و هیچ‌وقت روی هم نمی‌افتند. حرکتشان نرم است و نمی‌لرزند. حدود ۱۶ خوب است. صفر یعنی نه.', 'پیکسل'), fallback: 0, advanced: true },
      { ...slider('stopAt', 'در این فاصله از هدف بایستد', 0, 1000, 10, 'لبه تا لبه. برای دشمنی که از دور تیر می‌زند: نزدیک‌تر نمی‌آید و اگر بازیکن نزدیکش شود کمی عقب می‌رود. صفر یعنی تا خود هدف می‌رود.', 'پیکسل'), fallback: 0, advanced: true, showIf: (v) => !v.away },
      { ...slider('spread', 'از هم‌گروه‌هایش فاصله بگیرد (روش قدیمی)', 0, 200, 5, 'وسط تا وسط حساب می‌شود، پس دشمن‌های بزرگ‌تر از این عدد باز هم روی هم می‌افتند. به‌جایش «فاصله از بقیه‌ی دشمن‌ها» را بگذار.', 'پیکسل'), fallback: 0, advanced: true },
      { key: 'sight', label: 'فقط وقتی ببیند', hint: 'اگر دیواری بین آن‌ها باشد، بازیکن را نمی‌بیند و دنبالش نمی‌کند؛ تا جایی که آخرین بار دیدش می‌رود، کمی آنجا می‌گردد و بعد بی‌خیال می‌شود. برای بازی‌های مخفی‌کاری. دیوار همان گروه بالا است، یا گروهی که از آن رد نمی‌شود.', kind: 'bool', fallback: false, advanced: true, showIf: (v) => !v.away },
    ],
  },
  sentence: (b) => {
    const what = b.away ? `از ${group(b.targetTag)} فرار می‌کند` : `دنبال ${group(b.targetTag)} می‌رود`;
    return `${what}${b.range ? `، وقتی نزدیک‌تر از ${fa(b.range)} پیکسل باشد` : ''}${b.avoidTag && !b.away ? `، و دیوارهای ${group(b.avoidTag)} را دور می‌زند${b.fit ? ' (فقط از راه‌هایی که خودش جا می‌شود)' : ''}` : ''}${b.sight && !b.away ? '، فقط وقتی ببیندش' : ''}`;
  },
  check: (b, { object, say }) => {
    if (b.fit && !b.avoidTag) say(`"${object.id}": chase "fit" finds ways around a wall group, so it needs "avoidTag" (the walls' group). Fix: e.g. "avoidTag": "wall".`);
    if (b.ifNoWay !== undefined && b.ifNoWay !== 'closest' && b.ifNoWay !== 'wait') say(`"${object.id}": chase "ifNoWay" must be "closest" or "wait" (now ${JSON.stringify(b.ifNoWay)}).`);
  },
  step: (game, e, b, frame) => {
    const { dt } = frame;
    const hold = attackHold(e);
    const steered = !b.away && ((b.space ?? 0) > 0 || (b.stopAt ?? 0) > 0 || Boolean(hold));
    const aim = game.chaseAim(e, b, dt, steered ? Math.min(e.width, e.height) / 2 + (b.space ?? 0) : 0, Boolean(hold?.still || hold?.lunging));
    // A crowd that keeps its room, a shooter that keeps its distance, or an attack holding it (milestone 2, B):
    // steered smoothly. Without any of them, the old way below, unchanged.
    if (steered) {
      const target = e.chasing ?? null;
      const point = aim && b.axis !== 'y' && b.axis !== 'x' ? aim : aim && { x: b.axis === 'y' ? e.x + e.width / 2 : aim.x, y: b.axis === 'x' ? e.y + e.height / 2 : aim.y };
      steerInCrowd(e, b, point, target, hold, (visit) => game.forSpaceNear(e, visit), (o) => game.roomOf(o), dt);
      return;
    }
    const dx = aim && b.axis !== 'y' ? aim.x - (e.x + e.width / 2) : 0;
    const dy = aim && b.axis !== 'x' ? aim.y - (e.y + e.height / 2) : 0;
    const distance = Math.hypot(dx, dy);
    // Never overshoot the point it is making for, or it would shake about it.
    const speed = distance > 1 ? Math.min(b.speed, distance / dt) / distance : 0;
    const away = b.away ? -1 : 1;
    e.vx = dx * speed * away;
    e.vy = dy * speed * away;
    // Kept apart from the others of its kind that chase too (gap 11), pushed off each a little.
    const spread = b.spread ?? 0;
    if (spread > 0) {
      const [cx, cy] = [e.x + e.width / 2, e.y + e.height / 2];
      let [px, py] = [0, 0];
      game.forCrowdNear(e, spread, (o) => {
        const ox = cx - (o.x + o.width / 2);
        const oy = cy - (o.y + o.height / 2);
        const d2 = ox * ox + oy * oy;
        if (d2 >= spread * spread) return;
        const d = Math.sqrt(d2);
        const push = 1 - d / spread;
        // Two exactly on top of each other part in a direction of their own.
        if (d > 0.01) {
          px += (ox / d) * push;
          py += (oy / d) * push;
        } else {
          px += Math.cos(e.age * 7 + cx) * push;
          py += Math.sin(e.age * 7 + cy) * push;
        }
      });
      e.vx += px * b.speed;
      e.vy += py * b.speed;
      const fast = Math.hypot(e.vx, e.vy);
      if (fast > b.speed * 1.5) {
        e.vx *= (b.speed * 1.5) / fast;
        e.vy *= (b.speed * 1.5) / fast;
      }
    }
  },
});
