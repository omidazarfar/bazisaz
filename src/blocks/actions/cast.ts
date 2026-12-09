import {actionBlock} from '../types';
import {firstRef,TARGET} from '../fields';
import {sweepProblem,type SweepSettings} from '../../format/spatial';
import {motionRun} from '../../runtime/swept';
declare module '../../format/types' {
  interface MoreActions {
    /**
     * Explicit point/box path query, without moving or implicit damage. Endpoint x/y is the region center.
     * onHit runs a scene called-rule (first=mover, second=target) with hit contact data before the next ordinary rule pass.
     * @example
     * {"type":"cast","target":"first","x":500,"y":600,"shape":"point","sweep":{"hitTag":"enemy","pierce":true}}
     */
    cast:{type:'cast';target:Target;x:Amount;y:Amount;shape?:'point'|'box';sweep:SweepSettings};
  }
}
export const cast=actionBlock({
  type:'cast',
  editor:{title:'بررسی مسیر ضربه',short:'یک خط یا جعبه‌ی پیوسته را بررسی می‌کند؛ آسیب فقط در تابع انتخابی شما رخ می‌دهد.',make:ctx=>({type:'cast',target:firstRef(ctx),x:500,y:600,shape:'point',sweep:{hitTag:'enemy',pierce:true}}),fields:[TARGET,{key:'x',label:'پایان مسیر از چپ (مرکز)',kind:'number',amount:true},{key:'y',label:'پایان مسیر از بالا (مرکز)',kind:'number',amount:true},{key:'shape',label:'ناحیه‌ی ضربه',kind:'choice',fallback:'point',options:[{value:'point',label:'خط باریک'},{value:'box',label:'جعبه‌ی شیء در طول مسیر'}]},{key:'sweep',label:'برخورد و نتیجه‌ی مسیر',kind:'sweep'}]},
  sentence:()=> 'مسیر ضربه را بدون حرکت بررسی کن',
  check:(a,{say})=>{const p=sweepProblem(a.sweep);if(p)say(p);},
  run:(game,a,context)=>{for(const e of game.targets(a.target,context))game.swept.cast(e,game.amount(a.x,context)-e.width/2,game.amount(a.y,context)-e.height/2,a.sweep,motionRun(context),a.shape??'point');},
});
