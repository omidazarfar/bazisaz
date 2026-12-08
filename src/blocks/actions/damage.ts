import { amountText } from '../say';
import { firstRef, slider, TARGET } from '../fields';
import { actionBlock } from '../types';

export const damage = actionBlock({
  type: 'damage',
  editor: {
    title: 'کم کردن جان شیء',
    about: 'فقط روی شیئی اثر دارد که در برگه‌ی «شیء» برایش «جان» گذاشته‌ای. وقتی جانش تمام شود، اتفاق «جان یک شیء تمام می‌شود» رخ می‌دهد.',
    make: (ctx) => ({ type: 'damage', target: firstRef(ctx), amount: 1 }),
    fields: [TARGET, { key: 'amount', label: 'چقدر', kind: 'number', amount: true }, { ...slider('push', 'پس زدن', 0, 1500, 50, 'شیء از چیزی که به آن خورد دور و کمی بالا پرت می‌شود؛ مثل وقتی بازیکن به دشمن می‌خورد. صفر یعنی بدون پس زدن.'), fallback: 0 }],
  },
  sentence: (a, { who }) => `از جان ${who(a.target)} ${amountText(a.amount, who)} تا کم کن`,
  run: (game, action, context) => {
    const amount = game.amount(action.amount, context);
    for (const e of game.targets(action.target, context)) {
      const diagnostics=game.gameplayIntelligence;
      if(amount>0)diagnostics.totals.damageAttempts++;
      const from=e===context.first?context.second:context.first;
      const blocked=e.def.health===undefined||e.health<=0||game.time<(e.hurtUntil??0)||game.time<(e.safeUntil??0);
      if(amount>0)diagnostics.note({kind:blocked?'damage-rejected':'damage',target:game.uids.get(e)!,source:from?game.uids.get(from)!:null,amount,time:game.time,reason:blocked?'health unavailable/dead or invulnerable':'declared damage action'});
      if(blocked)continue;
      if(amount>0)diagnostics.totals.confirmedDamage++;
      if(amount>0&&(e.def.tags.includes('player')||e.def.tags.includes('hero')||e.def.tags.includes('بازیکن'))){diagnostics.totals.playerDamageEvents++;diagnostics.totals.playerDamage+=amount;}
      e.health -= amount;
      if (amount > 0) e.hurtPoseUntil = game.time + 0.22;
      if (e.health <= 0) game.died.push(e);
      else if (e.def.invincible) e.hurtUntil = game.time + e.def.invincible;
      // Answered under the game's feedback profile (nothing without one): a player hurt or dying, anything else hit.
      if (amount > 0) {
        const player = e.def.tags.includes('player') || e.def.tags.includes('بازیکن');
        game.feel(player ? (e.health <= 0 ? 'death' : 'damage') : e.health <= 0 ? 'destroy' : 'hit', e);
      }
      // Knocked away from whatever hit it, and up a little.

      if (action.push && from) {
        const side = e.x + e.width / 2 >= from.x + from.width / 2 ? 1 : -1;
        e.vx = side * action.push;
        e.vy = -action.push * 0.6;
      }
    }
  },
});
