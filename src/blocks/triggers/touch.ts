import type { Context, Entity } from '../../runtime/Game';
import { touching } from '../../runtime/contacts';
import { firstRef } from '../fields';
import { describeRef } from '../say';
import { triggerBlock } from '../types';

export const touch = triggerBlock({
  type: 'touch',
  editor: {
    title: 'دو شیء به هم می‌خورند',
    short: 'لحظه‌ای که دو شیء به هم می‌رسند؛ مثل بازیکن و سکه.',
    make: (ctx) => ({ type: 'touch', a: firstRef(ctx), b: firstRef(ctx) }),
    fields: [
      {key:'phase',label:'مرحله‌ی هم‌پوشانی',kind:'choice',fallback:'enter',advanced:true,options:[{value:'enter',label:'آغاز تماس'},{value:'stay',label:'تا وقتی در تماس‌اند'},{value:'exit',label:'پایان تماس'}]},
      {key:'every',label:'فاصله‌ی تکرار تماس (ثانیه؛ فقط stay)',kind:'number',advanced:true},
      { key: 'a', label: 'اولی', kind: 'ref' },
      { key: 'b', label: 'دومی', kind: 'ref' },
      { key: 'from', label: 'از کدام طرف', hint: '«از بالا» یعنی اولی از بالا روی دومی بیفتد؛ مثل پریدن روی سر دشمن. «از پهلو» یعنی هر برخورد دیگری؛ مثل وقتی دشمن به بازیکن می‌رسد.', kind: 'choice', fallback: '', advanced: true, options: [
        { value: '', label: 'از هر طرف' },
        { value: 'above', label: 'از بالا' },
        { value: 'side', label: 'از پهلو' },
      ] },
    ],
  },
  sentence: (w, { scene }) => `وقتی ${describeRef(scene, w.a)} ${w.from === 'above' ? 'از بالا روی' : 'به'} ${describeRef(scene, w.b)} ${w.from === 'above' ? 'می‌افتد' : w.from === 'side' ? 'از پهلو می‌خورد' : 'می‌خورد'}`,
  subjects: (when, { scene }) => ({ first: `همان اولی (${describeRef(scene, when.a)})`, second: `همان دومی (${describeRef(scene, when.b)})` }),
  check: (w, { checkRef, say }) => {
    if(w.phase!==undefined&&!['enter','stay','exit'].includes(w.phase))say('touch.phase must be enter, stay or exit.');
    if(w.every!==undefined&&(w.phase!=='stay'||!Number.isFinite(w.every)||w.every<=0||w.every>60))say('touch.every needs phase:stay and a finite interval above0 through60 seconds.');
    if(w.from&&w.phase&&w.phase!=='enter')say('touch.from only applies to enter. Remove from for stay/exit.');
    for (const field of ['a','b'] as const) {
      const r = w[field];
      if (!r || typeof r !== 'object') say(`touch.${field} must be a Ref object. Fix: {"by":"tag","tag":"enemy"}.`);
      else checkRef(r);
    }
  },
  fired: (game, w, rule) => {
    const enhanced=w.phase!==undefined||w.every!==undefined;
    const state=enhanced?game.overlaps.state(rule,game.self):null;
    const before = state ? new Set(state.pairs.keys()) : game.touching.get(rule.id) ?? new Set<string>();
    const now = new Set<string>(), pairs=new Map<string,{firstInstance:number;secondInstance:number;next:number}>();
    const hits: Context[] = [];
    let seconds: Set<Entity> | null = null;
    const wanted = () => (seconds ??= new Set(game.matching(w.b)));
    const phase=w.phase??'enter';
    for (const first of game.matching(w.a)) {
      if (!first.visible) continue;
      const found = game.contacts.candidates(game.entities, w.b, t=>game.tagged(t), first, wanted).filter(second=>touching(first,second,game.physics));
      if(found.length>1)found.sort((a,b)=>game.contacts.orderOf(a)-game.contacts.orderOf(b));
      for(const second of found){
        const firstInstance=game.uids.get(first)!,secondInstance=game.uids.get(second)!,key=`${firstInstance}|${secondInstance}`;
        if(state&&now.size>=game.overlaps.maxPairs){game.overlaps.stats.overflow++;continue;}
        now.add(key);
        const previous=state?.pairs.get(key),pair={firstInstance,secondInstance,next:previous?.next??0};pairs.set(key,pair);
        if(w.from){const above=first.prevY+first.height<=second.prevY+second.height*.45&&first.y-first.prevY>=second.y-second.prevY;if((w.from==='above')!==above)continue;}
        const fire=phase==='enter'?!before.has(key):phase==='stay'&&(!w.every||game.time+1e-9>=pair.next);
        if(fire){if(w.every)pair.next=game.time+w.every;hits.push({first,second,overlap:{firstInstance,secondInstance}});if(state)game.overlaps.note(phase as 'enter'|'stay',pair);}
      }
    }
    if(state){
      if(phase==='exit'){
        const live=new Map(game.entities.filter(e=>e.alive).map(e=>[game.uids.get(e)!,e]));
        for(const [key,pair] of state.pairs)if(!now.has(key)){
          const first=live.get(pair.firstInstance),second=live.get(pair.secondInstance);
          const reason=!first||!second?'removed':!first.visible||!second.visible?'hidden':'separated';
          hits.push({first,second,overlap:{firstInstance:pair.firstInstance,secondInstance:pair.secondInstance,reason}});game.overlaps.note('exit',pair,reason);
        }
      }
      state.pairs=pairs;
    }else game.touching.set(rule.id,now);
    return hits;
  },
});
