import { HIT_FIELDS, type SweepSettings } from '../format/spatial';
import { POINTER_FIELDS } from '../format/input';
import { effectSettings, type EffectKind } from '../format/effects';
import { useState, type ReactNode } from 'react';
import { formulaNames, formulaProblem } from '../runtime/formula';
import { behaviorBlocks } from '../blocks/registry';
import { behaviorNumberSettings } from '../blocks/actions/setBehavior';
import type { Amount, Comparison, Place, Ref, Spot } from '../format/types';
import { playEffect } from '../runtime/sound';
import { SOUND_NAMES } from '../format/types';
import { Check, Choice, ColorField, NumberField, Select, Slider, TextField } from './controls';
import { pickFile, readImage } from './images';
import { BUILTIN_MUSIC_OPTIONS, SOUND_LABEL, type Context, type Field } from './labels';
import { SpriteGrid } from './Library';
import { Dialog } from './Pick';
import { allTags, messageNames, valueNames } from './state';
import { namesOf } from '../blocks/fields';

/**
 * A picture chosen in a field that the game does not have yet. The panel that
 * owns the field adds it to the game's pictures and stores its new id, in one step.
 */
export type NewPicture = { newImage: string } | { sprite: string };

export function isNewPicture(value: unknown): value is NewPicture {
  return typeof value === 'object' && value !== null && ('newImage' in value || 'sprite' in value);
}

/** The game's pictures to pick one from, and ways to bring in another. */
function PictureField({ label, value, ctx, onChange }: { label: string; value: string; ctx: Context; onChange: (next: string | NewPicture) => void }) {
  const [library, setLibrary] = useState(false);
  const images = Object.entries(ctx.project.assets).filter(([, a]) => a.type === 'image');
  return (
    <div className="control">
      <div className="control-head">
        <span>{label}</span>
      </div>
      <div className="picture-pick">
        {images.map(([id, asset]) => (
          <button key={id} type="button" className="picture-choice" data-image={id} aria-pressed={id === value} onClick={() => onChange(id)}>
            <img src={asset.src} alt="" />
          </button>
        ))}
      </div>
      <div className="adders">
        <button type="button" className="chip" onClick={() => setLibrary(true)}>از عکس‌های آماده</button>
        <button
          type="button"
          className="chip"
          onClick={() =>
            void (async () => {
              const file = await pickFile('image/*');
              if (file) onChange({ newImage: (await readImage(file, 512)).src });
            })()
          }
        >
          از کامپیوتر
        </button>
      </div>
      {library && (
        <Dialog wide title="یک عکس آماده انتخاب کن" onClose={() => setLibrary(false)}>
          <SpriteGrid
            onPick={(sprite) => {
              setLibrary(false);
              onChange({ sprite: sprite.id });
            }}
          />
        </Dialog>
      )}
    </div>
  );
}

const OPS: { value: Comparison; label: string }[] = [
  { value: '==', label: 'مساوی' },
  { value: '!=', label: 'نامساوی' },
  { value: '>=', label: 'بیشتر یا مساوی' },
  { value: '<=', label: 'کمتر یا مساوی' },
  { value: '>', label: 'بیشتر' },
  { value: '<', label: 'کمتر' },
];

type GroupRef = Extract<Ref, { by: 'tag' }>;

/** Narrows a group to the members that pass a test on their own values, or to one of them at random. Folded away until asked for. */
function GroupFilter({ value, names, tags, onChange, onlyValues }: { value: GroupRef; names: string[]; tags: string[]; onChange: (next: GroupRef) => void; onlyValues?: boolean }) {
  const [open, setOpen] = useState(Boolean(value.where || value.pick || value.spot));
  if (!open) {
    return (
      <button type="button" className="link filter-link" onClick={() => setOpen(true)}>
        فقط بعضی از این گروه…
      </button>
    );
  }
  const { where, pick, spot, ...plain } = value;
  const setSpot = (next: Spot | null) => {
    const { spot: _old, ...rest } = value;
    onChange(next ? { ...rest, spot: next } : rest);
  };
  return (
    <div className="filter">
      <Check
        label="فقط آن‌هایی که یک مقدارشان…"
        value={Boolean(where)}
        onChange={(on) => onChange({ ...plain, ...(pick ? { pick } : {}), ...(spot ? { spot } : {}), ...(on ? { where: { name: names[0] ?? 'open', op: '==' as const, value: 1 } } : {}) })}
      />
      {where && (
        <>
          <TextField label="کدام مقدار" value={where.name} list={names} onChange={(name) => onChange({ ...value, where: { ...where, name: name.trim() } })} />
          <div className="pair">
            <Select label="مقایسه" value={where.op} options={OPS} onChange={(op) => onChange({ ...value, where: { ...where, op: op as Comparison } })} />
            <NumberField label="با عدد" value={typeof where.value === 'number' ? where.value : 0} onChange={(n) => onChange({ ...value, where: { ...where, value: n } })} />
          </div>
        </>
      )}
      {!onlyValues && (
        <>
          <Select
            label="و جایشان"
            value={spot?.is ?? ''}
            options={[
              { value: '', label: 'مهم نیست' },
              { value: 'home', label: 'سر جای اولشان هستند' },
              { value: 'away', label: 'از جای اولشان رفته‌اند' },
              { value: 'on', label: 'روی چیزی از یک گروه‌اند' },
              { value: 'off', label: 'روی هیچ‌چیز از یک گروه نیستند' },
            ]}
            onChange={(is) => setSpot(is === '' ? null : is === 'on' || is === 'off' ? { is, tag: spot?.tag ?? tags[0] ?? '' } : { is: is as 'home' | 'away' })}
          />
          {(spot?.is === 'on' || spot?.is === 'off') && <TextField label="کدام گروه" value={spot.tag ?? ''} list={tags} onChange={(tag) => setSpot({ is: spot.is, tag: tag.trim() })} />}
          <Check
            label="فقط یکی از آن‌ها، به‌تصادف"
            value={pick === 'random'}
            onChange={(on) => onChange({ ...plain, ...(where ? { where } : {}), ...(spot ? { spot } : {}), ...(on ? { pick: 'random' as const } : {}) })}
          />
        </>
      )}
    </div>
  );
}

interface Props {
  fields: Field[];
  /** The behavior, trigger, condition or action being edited. */
  value: Record<string, unknown>;
  ctx: Context;
  /** What "first" and "second" mean for the rule these fields belong to, if anything. */
  subjects?: { first?: string; second?: string };
  /** `more`: other keys of the block changed in the same step, when one choice decides another (a behavior and its setting). */
  onChange: (key: string, value: unknown, more?: Record<string, unknown>) => void;
}

// A reference is edited as one pick list, so it travels through the <select> as a string.
const encode = (ref: Place): string => (typeof ref === 'string' ? ref : ref.by === 'id' ? `id:${ref.id}` : ref.by === 'self' ? 'self' : `tag:${ref.tag}`);
function decode(value: string): Place {
  if (value === 'first' || value === 'second' || value === 'tap' || value === 'offscreen' || value === 'inView' || value === 'inScene') return value;
  if (value === 'self') return { by: 'self' };
  return value.startsWith('id:') ? { by: 'id', id: value.slice(3) } : { by: 'tag', tag: value.slice(4) };
}

/** Draws the editing controls for one block from its field descriptions. Rarely needed ones wait behind "more settings". */
function SweepField({value,onChange,tags,functions,label}:{value:SweepSettings|undefined;onChange:(s:SweepSettings|undefined)=>void;tags:string[];functions:string[];label:string}) {
  const s=value;
  return <div className="control-group"><Check label={label} value={s!==undefined} onChange={on=>onChange(on?{}:undefined)} />{s&&<>
    <TextField label="گروه دیوار (توقف)" value={s.blockTag??''} list={tags} onChange={blockTag=>onChange({...s,blockTag})} />
    <TextField label="گروه هدف ضربه" value={s.hitTag??''} list={tags} onChange={hitTag=>onChange({...s,hitTag})} />
    <Check label="از هدف‌ها عبور کند" value={s.pierce??false} onChange={pierce=>onChange({...s,pierce})} />
    <Check label="هر هدف فقط یک بار در این حرکت" value={s.once!==false} onChange={once=>onChange({...s,once})} />
    <Select label="تابع هنگام ضربه" value={s.onHit??''} options={[{value:'',label:'بدون عمل خودکار'},...functions.map(value=>({value,label:value}))]} onChange={onHit=>onChange({...s,onHit:onHit||undefined})} />
    <Select label="تابع هنگام توقف" value={s.onBlock??''} options={[{value:'',label:'بدون عمل خودکار'},...functions.map(value=>({value,label:value}))]} onChange={onBlock=>onChange({...s,onBlock:onBlock||undefined})} />
    <Select label="شروع داخل مانع" value={s.initial??'hit'} options={[{value:'hit',label:'برخورد و توقف در ابتدا'},{value:'ignore',label:'نادیده بگیرد تا بتواند خارج شود'}]} onChange={initial=>onChange({...s,initial:initial as 'hit'|'ignore'})} />
    <NumberField label="فاصله‌ی امن (۰ تا ۸ واحد جهان)" value={s.skin??.25} onChange={skin=>onChange({...s,skin})} />
    <NumberField label="ماسک لایه‌ها (۰ تا ۶۵۵۳۵)" value={s.mask??65535} onChange={mask=>onChange({...s,mask:Math.max(0,Math.min(65535,Math.round(mask)||0))})} />
    <NumberField label="بیشترین هدف (۱ تا ۶۴)" value={s.maxHits??64} onChange={maxHits=>onChange({...s,maxHits:Math.max(1,Math.min(64,Math.round(maxHits)||1))})} />
    <Select label="حسگرهای مسیر" value={s.includeSensors===undefined?'auto':s.includeSensors?'yes':'no'} options={[{value:'auto',label:'خودکار: هدف بله، دیوار نه'},{value:'yes',label:'همه شامل شوند'},{value:'no',label:'نادیده گرفته شوند'}]} onChange={v=>onChange({...s,includeSensors:v==='auto'?undefined:v==='yes'})} />
    <TextField label="گروه‌های نادیده (با ویرگول جدا)" value={(s.ignoreTags??[]).join(', ')} onChange={v=>onChange({...s,ignoreTags:v.split(',').map(t=>t.trim()).filter(Boolean).slice(0,16)})} />
  </>}</div>;
}

export function Fields(props: Props) {
  const { fields, value } = props;
  const relevant = (f: Field) => !f.showIf || f.showIf(value);
  const advanced = fields.filter((f) => f.advanced && relevant(f));
  // A rarely needed setting that has been changed is never hidden, or its effect would be a mystery.
  const changed = advanced.some((f) => {
    const v = value[f.key];
    return v !== undefined && v !== f.fallback && v !== '' && v !== false && v !== 0;
  });
  const [more, setMore] = useState(false);
  const open = more || changed;
  return (
    <>
      <FieldList {...props} fields={fields.filter((f) => !f.advanced)} />
      {advanced.length > 0 && !open && (
        <button type="button" className="link more-link" onClick={() => setMore(true)}>
          تنظیمات بیشتر ({new Intl.NumberFormat('fa-IR').format(advanced.length)})…
        </button>
      )}
      {advanced.length > 0 && open && (
        <div className="more-fields">
          <FieldList {...props} fields={advanced} />
        </div>
      )}
    </>
  );
}

function FieldList({ fields, value, ctx, subjects, onChange }: Props) {
  const { project, scene } = ctx;
  const tags = allTags(scene);
  // In a custom behavior's rules (item 3), its settings are values of "this object" too.
  const made = ctx.behavior !== undefined ? project.customBehaviors?.find((b) => b.id === ctx.behavior) : undefined;
  const names = made ? [...new Set([...made.settings.map((s) => s.name), ...valueNames(scene)])] : valueNames(scene);

  const refOptions = (current: Place, withSubjects: boolean, withTap = false) => {
    // A custom behavior's rules are about "this object" and groups, in every scene: never one object by name.
    const inBehavior = ctx.behavior !== undefined;
    const options = [
      ...(inBehavior ? [{ value: 'self', label: 'همین شیء (هر شیئی که این رفتار را دارد)' }] : []),
      ...(withTap ? [{ value: 'tap', label: 'جایی که صفحه لمس شد' }, { value: 'offscreen', label: 'کمی بیرون از صفحه، یک جای تصادفی دورتادور' }, { value: 'inView', label: 'یک جای تصادفی در همین صفحه‌ای که دیده می‌شود' }, { value: 'inScene', label: 'یک جای تصادفی در کل صحنه' }] : []),
      ...(withSubjects && subjects?.first ? [{ value: 'first', label: subjects.first }] : []),
      ...(withSubjects && subjects?.second ? [{ value: 'second', label: subjects.second }] : []),
      ...(inBehavior ? [] : scene.objects.map((o) => ({ value: `id:${o.id}`, label: `شیء «${o.name}»` }))),
      ...(inBehavior ? [] : scene.prefabs.map((o) => ({ value: `id:${o.id}`, label: `هر «${o.name}»` }))),
      ...tags.map((t) => ({ value: `tag:${t}`, label: `گروه «${t}»` })),
    ];
    // Keep whatever is stored selectable, even if it no longer matches anything.
    if (!options.some((o) => o.value === encode(current))) {
      options.unshift({ value: encode(current), label: 'انتخاب کن…' });
    }
    return options;
  };
  // Things the player carries are numbers too (how many they have), and are said as such.
  const variableOptions = project.variables.map((v) => ({ value: v.name, label: v.item ? `${v.name} (تعداد در کوله‌پشتی)` : v.name }));
  const itemOptions = project.variables.filter((v) => v.item).map((v) => ({ value: v.name, label: v.name }));
  // Groups whose parts are numbered (lvl.1, lvl.2…), which a rule can name by a number (gap 7).
  const numberedGroups = [...new Set(project.variables.map((x) => x.name.match(/^(.+)\.\d+$/)?.[1]).filter((g): g is string => Boolean(g)))];

  /** A number field that can be switched to an amount: the field, and a small link under it. */
  const withAmountSwitch = (key: string, control: ReactNode, toAmount: () => void) => (
    <div key={key} className="amount-switch">
      {control}
      <button type="button" className="link small-link" data-to-amount={key} onClick={toAmount}>ƒ از یک مقدار یا فرمول…</button>
    </div>
  );
  /** The same field as an amount, with a way back to a plain number. */
  const amountField = (key: string, label: string, amount: Amount, set: (next: unknown) => void, hint?: string) => (
    <div key={key} className="amount-switch">
      {amountControl(key, label, amount, set, hint)}
    </div>
  );
  /** An amount: a number, a game value, a random number, a count, an object's value, the tilt, or a formula (gap 3). */
  const amountControl = (key: string, label: string, amount: Amount, set: (next: unknown) => void, hint?: string) => {
            const kind = typeof amount === 'number' ? '#' : 'random' in amount ? '?' : 'count' in amount ? '*' : 'value' in amount ? '@' : 'sensor' in amount ? amount.sensor : 'formula' in amount ? 'f' : 'pointer' in amount ? 'pointer' : 'hit' in amount ? 'hit' : amount.variable;
    return (
      <div key={key} className="control" data-amount={key}>
        <Select
          label={label}
          hint={hint}
          value={kind}
          options={[
            { value: '#', label: 'یک عدد' },
            { value: 'f', label: 'یک فرمول (حساب با مقدارها)' },
            { value: '?', label: 'یک عدد تصادفی' },
            { value: '*', label: 'تعداد اشیای یک گروه' },
            { value: '@', label: 'مقدار یک شیء' },
            { value: 'pointer', label: 'مختصات یا مدت لمس' },
            { value: 'hit', label: 'داده‌ی برخورد مسیر' },
            { value: 'tiltX', label: 'کج شدن گوشی به چپ و راست (۱- تا ۱)' },
            { value: 'tiltY', label: 'کج شدن گوشی به جلو و عقب (۱- تا ۱)' },
            ...variableOptions.map((o) => ({ ...o, label: `مقدار ${o.label}` })),
          ]}
          onChange={(s) => set(s === 'hit' ? { hit: 'fraction' } : s === 'pointer' ? { pointer: 'x' } : s === 'f' ? { formula: typeof amount === 'number' ? String(amount) : '' } : s === 'tiltX' || s === 'tiltY' ? { sensor: s } : s === '#' ? 1 : s === '?' ? { random: [1, 6] } : s === '*' ? { count: tags[0] ?? '' } : s === '@' ? { value: names[0] ?? 'kind', of: ctx.behavior !== undefined ? { by: 'self' } : subjects?.first ? 'first' : scene.objects[0] ? { by: 'id', id: scene.objects[0].id } : { by: 'tag', tag: tags[0] ?? '' } } : { variable: s })}
        />
        {typeof amount === 'object' && 'hit' in amount && <Select label="داده‌ی برخورد" value={amount.hit} options={HIT_FIELDS.map(value=>({value,label:value}))} onChange={hit=>set({hit})} />}
        {typeof amount === 'object' && 'pointer' in amount && <Select label="داده‌ی لمس (x/y جهان، screenX/Y صفحه، duration ثانیه)" value={amount.pointer} options={POINTER_FIELDS.map(value => ({ value, label: value }))} onChange={pointer => set({ pointer })} />}
        {typeof amount === 'object' && 'value' in amount && (
          <>
            <Select label="مقدارِ کدام شیء" value={encode(amount.of)} options={refOptions(amount.of, true)} onChange={(s) => set({ ...amount, of: decode(s) })} />
            <TextField label="کدام مقدارش" value={amount.value} list={names} onChange={(text) => set({ ...amount, value: text.trim() })} />
          </>
        )}
        {typeof amount === 'object' && 'count' in amount && (
          <>
            <TextField label="کدام گروه" value={amount.count} list={tags} onChange={(text) => set({ ...amount, count: text.trim() })} />
            <GroupFilter onlyValues value={{ by: 'tag', tag: amount.count, ...(amount.where ? { where: amount.where } : {}) }} names={names} tags={tags} onChange={(g) => set({ count: g.tag, ...(g.where ? { where: g.where } : {}) })} />
          </>
        )}
        {typeof amount === 'number' && <NumberField label="عدد" value={amount} onChange={set} />}
        {typeof amount === 'object' && 'formula' in amount && <FormulaField value={amount.formula} known={project.variables.map((x) => x.name)} onChange={(formula: string) => set({ formula })} />}
        {typeof amount === 'object' && 'random' in amount && (
          <div className="pair">
            <NumberField label="از" value={amount.random[0]} onChange={(n) => set({ random: [n, amount.random[1]] })} />
            <NumberField label="تا" value={amount.random[1]} onChange={(n) => set({ random: [amount.random[0], n] })} />
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {fields.map((field) => {
        if (field.showIf && !field.showIf(value)) return null;
        const v = value[field.key] ?? field.fallback;
        const set = (next: unknown) => onChange(field.key, next);
        const common = { key: field.key, label: field.label, hint: field.hint };

        switch (field.kind) {
          case 'slider':
            if (field.amount && typeof v === 'object' && v !== null) return amountField(field.key, field.label, v as Amount, set, field.hint);
            return field.amount ? withAmountSwitch(field.key, <Slider {...common} unit={field.unit} min={field.min} max={field.max} step={field.step} value={v as number} onChange={set} />, () => set({ formula: String(v ?? 0) })) : <Slider {...common} unit={field.unit} min={field.min} max={field.max} step={field.step} value={v as number} onChange={set} />;
          case 'number':
            if (field.amount && typeof v === 'object' && v !== null) return amountField(field.key, field.label, v as Amount, set, field.hint);
            return field.amount ? withAmountSwitch(field.key, <NumberField {...common} value={v as number} onChange={set} />, () => set({ formula: String(v ?? 0) })) : <NumberField {...common} value={v as number} onChange={set} />;
          case 'choice':
            return <Choice {...common} value={v as string} options={field.options} onChange={set} />;
          case 'bool':
            return <Check {...common} value={v as boolean} onChange={set} />;
          case 'color':
            return <ColorField key={field.key} label={field.label} value={v as string} onChange={set} />;
          case 'tag':
            return <TextField {...common} value={v as string} list={tags} onChange={(text) => set(text.trim())} />;
          case 'valueName':
            return <TextField {...common} value={v as string} list={names} onChange={(text) => set(text.trim())} />;
          case 'sweep':
            return <SweepField key={field.key} label={field.label} value={v as SweepSettings|undefined} onChange={set} tags={tags} functions={scene.rules.filter(r=>r.when.type==='called').map(r=>(r.when as {name:string}).name)} />;
          case 'ref':
          case 'target':
          case 'place':
            return (
              <div key={field.key} className="control-group">
                <Select label={field.label} hint={field.hint} value={v === undefined && field.optional ? '' : encode(v as Place)} options={[...(field.optional ? [{ value: '', label: 'بدون محدودیت شیء' }] : []), ...refOptions((v ?? '') as Place, field.kind !== 'ref', field.kind === 'place').filter(o => !field.optional || o.value !== '')]} onChange={(s) => set(field.optional && s === '' ? undefined : decode(s) as Ref)} />
                {typeof v === 'object' && v !== null && (v as Ref).by === 'tag' && <GroupFilter key={(v as GroupRef).tag} value={v as GroupRef} names={names} tags={tags} onChange={set} />}
              </div>
            );
          case 'item':
            return <Select {...common} value={v as string} options={itemOptions.length > 0 ? itemOptions : [{ value: v as string, label: 'هنوز وسیله‌ای نیست' }]} onChange={set} />;
          case 'flyFrom':
            return (
              <Select
                {...common}
                value={v === undefined ? '' : encode(v as Place)}
                options={[{ value: '', label: 'بدون پرواز' }, ...refOptions((v ?? '') as Place, true).filter((o) => o.value !== '')]}
                onChange={(s) => set(s === '' ? undefined : decode(s))}
              />
            );
          case 'textVariable':
            return <Select {...common} value={String(v)} options={(project.textVariables ?? []).map(x => ({ value: x.name, label: x.name }))} onChange={set} />;
          case 'variable': {
            // A group of numbered parts (gap 7), lvl.1, lvl.2…, can be named by a number: lvl[pick].
            const current = String(v ?? '');
            const numbered = current.match(/^([A-Za-z_][A-Za-z0-9_.]*)\[([^\]]*)\]$/);
            const options = [...(field.optional ? [{ value: '', label: 'هیچ' }] : []), ...variableOptions, ...numberedGroups.map((g) => ({ value: `${g}[1]`, label: `${g}[…] (یکی از ${g}.1، ${g}.2… به شماره)` }))];
            if (numbered && !options.some((o) => o.value === current)) options.push({ value: current, label: `${numbered[1]}[${numbered[2]}]` });
            return (
              <div key={field.key} className="control-group" data-variable-field={field.key}>
                <Select {...common} value={current} options={options} onChange={set} />
                {numbered && <TextField label="کدام شماره (عدد یا فرمول)" dir="ltr" value={numbered[2]} onChange={(inner) => set(`${numbered[1]}[${inner}]`)} />}
              </div>
            );
          }
          case 'amount':
            return amountControl(field.key, field.label, v as Amount, set, field.hint);
          case 'scene':
            return <Select {...common} value={v as string} options={project.scenes.map((s) => ({ value: s.id, label: s.name }))} onChange={set} />;
          case 'prefab':
            return <Select {...common} value={v as string} options={scene.prefabs.map((p) => ({ value: p.id, label: p.name }))} onChange={set} />;
          case 'prefabs': {
            const chosen = v as string[];
            return (
              <div key={field.key} className="control">
                <div className="control-head">
                  <span>{field.label}</span>
                </div>
                {scene.prefabs.map((p) => (
                  <Check
                    key={p.id}
                    label={p.name}
                    value={chosen.includes(p.id)}
                    // A spawner with nothing to create is not allowed, so the last one stays ticked.
                    disabled={chosen.length === 1 && chosen[0] === p.id}
                    onChange={(on) => set(on ? [...chosen, p.id] : chosen.filter((id) => id !== p.id))}
                  />
                ))}
              </div>
            );
          }
          case 'image':
            return <PictureField key={field.key} label={field.label} value={v as string} ctx={ctx} onChange={set} />;
          case 'text':
            return <TextField {...common} value={v as string} onChange={set} />;
          case 'message':
            return <TextField {...common} value={v as string} list={messageNames(scene)} onChange={(text) => set(text.trim())} />;
          // Functions and questions (Phase 4): any name, offering the ones the scene already has.
          case 'function':
            return <TextField {...common} value={v as string} list={namesOf(scene, 'called')} onChange={(text) => set(text.trim())} />;
          case 'check':
            return <TextField {...common} value={v as string} list={namesOf(scene, 'asked')} onChange={(text) => set(text.trim())} />;
          case 'list': {
            const lists = (project.lists ?? []).map((l) => ({ value: l.name, label: `${l.name} (${l.kind === 'text' ? 'متنی' : 'عددی'})` }));
            return <Select {...common} value={v as string} options={lists.length ? lists : [{ value: v as string, label: 'هنوز فهرستی نیست' }]} onChange={set} />;
          }
          case 'effectSetting': {
            // The settings of the effect the block names (item 4): another kind of effect, another list.
            const kind = value.kind as EffectKind;
            const options = effectSettings(kind).map((s) => ({ value: s.key, label: s.label }));
            if (!options.some((o) => o.value === v)) options.unshift({ value: String(v ?? ''), label: 'انتخاب کن…' });
            return <Select {...common} value={String(v ?? '')} options={options} onChange={set} />;
          }
          case 'screen': {
            // The screens over the game that objects of this scene belong to (gap 9).
            const screens = [...new Set(scene.objects.map((o) => o.screen).filter((x): x is string => Boolean(x)))];
            const options = screens.map((s) => ({ value: s, label: s }));
            if (!options.some((o) => o.value === v)) options.unshift({ value: String(v ?? ''), label: v ? String(v) : 'هنوز صفحه‌ای نیست' });
            return <Select {...common} value={String(v ?? '')} options={options} onChange={set} />;
          }
          case 'sequence':
          case 'tutorial': {
            // The scene's sequences or tutorials (milestone 2, C), by id.
            const ids = ((field.kind === 'sequence' ? scene.sequences : scene.tutorials) ?? []).map((x) => x.id);
            const options = ids.map((id) => ({ value: id, label: id }));
            if (!options.some((o) => o.value === v)) options.unshift({ value: String(v ?? ''), label: v ? String(v) : field.kind === 'sequence' ? 'هنوز دنباله‌ای نیست' : 'هنوز آموزشی نیست' });
            return <Select {...common} value={String(v ?? '')} options={options} onChange={set} />;
          }
          case 'behaviorType': {
            // Every behavior there is, by its Persian name (gap 1); the custom ones are changed through their own values.
            const options = [...behaviorBlocks.values()].filter((b) => b.type !== 'custom').map((b) => ({ value: b.type, label: b.editor.title }));
            // A setting of the behavior chosen comes with it, in the same step, so the block is right at once.
            return <Select {...common} value={String(v ?? '')} options={options} onChange={(next) => onChange(field.key, next, { setting: behaviorNumberSettings(next)[0]?.key ?? '' })} />;
          }
          case 'behaviorSetting': {
            const options = behaviorNumberSettings(String(value.behavior ?? '')).map((f) => ({ value: f.key, label: f.label }));
            if (!options.some((o) => o.value === v)) options.unshift({ value: String(v ?? ''), label: 'انتخاب کن…' });
            return <Select {...common} value={String(v ?? '')} options={options} onChange={set} />;
          }
          case 'anyValue':
            return (
              <Select
                {...common}
                value={v as string}
                options={[...variableOptions, ...(project.textVariables ?? []).map((x) => ({ value: x.name, label: `${x.name} (متنی)` }))]}
                onChange={set}
              />
            );
          case 'music':
            return (
              <Select
                {...common}
                value={v as string}
                options={[
                  { value: '', label: 'هیچ (قطع موسیقی)' },
                  ...BUILTIN_MUSIC_OPTIONS,
                  ...Object.entries(project.assets).flatMap(([id, a]) => (a.type === 'sound' ? [{ value: id, label: a.name }] : [])),
                ]}
                onChange={set}
              />
            );
          case 'sound':
            return (
              <div key={field.key}>
                <Select
                  {...common}
                  value={v as string}
                  options={[
                    ...SOUND_NAMES.map((s) => ({ value: s as string, label: SOUND_LABEL[s] })),
                    // Sounds the user added, by the file name they came with.
                    ...Object.entries(project.assets).flatMap(([id, a]) => (a.type === 'sound' ? [{ value: id, label: `صدای تو: ${a.name}` }] : [])),
                  ]}
                  onChange={set}
                />
                <button type="button" className="chip" aria-label="شنیدن نمونه صدا" onClick={() => playEffect(project, String(v), Number(value.volume ?? 100))}>▶ شنیدن</button>
              </div>
            );
        }
      })}
    </>
  );
}

/**
 * A formula (gap 3): typed as text, read as it is typed. What is wrong with it, or the values it names that the
 * game does not have, is said under it.
 */
function FormulaField({ value, onChange, known }: { value: string; onChange: (formula: string) => void; known: string[] }) {
  const problem = value.trim() === '' ? null : formulaProblem(value);
  const unknown = problem ? [] : formulaNames(value).filter((n) => !known.includes(n));
  return (
    <>
      <TextField label="فرمول" hint="مثلاً (6 + 3 * level) * might یا max(1, hp / 2). first.hp یعنی مقدار hp ِ شیء اول قانون. تابع‌ها: min max abs round floor ceil sqrt clamp random(a, b) pick(a, b, ...)" dir="ltr" value={value} onChange={onChange} />
      {problem && <p className="field-error" data-formula-problem>این فرمول خوانده نمی‌شود: {problem}</p>}
      {unknown.length > 0 && <p className="field-error">این مقدارها در بازی نیستند: {unknown.join('، ')}</p>}
    </>
  );
}
