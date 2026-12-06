import { useState } from 'react';
import { triggerBlocks } from '../blocks/registry';
import type { Scene, Sequence, SequenceStep, Tutorial, TutorialStep } from '../format/types';
import { Check, NumberField, Section, Select, TextField } from './controls';
import type { Editor } from './editor';
import { updateScene } from './state';

// Tutorials and sequences of the scene (milestone 2, C), in the editor: their words and settings can be changed here;
// what a step waits for and the actions in it are written by an AI agent or in the game file (AGENTS-GAMES.md,
// "Tutorials and timed sequences"), and are shown here in words.

const fa = (n: number) => n.toLocaleString('fa-IR');

const PLACEMENT_OPTIONS = [
  { value: 'auto', label: 'کنار همان چیزی که نشان می‌دهد (خودکار)' },
  { value: 'above', label: 'بالای آن' },
  { value: 'below', label: 'زیر آن' },
  { value: 'left', label: 'چپ آن' },
  { value: 'right', label: 'راست آن' },
  { value: 'panel', label: 'کادر پهن وسط صفحه (روش قبلی)' },
];
const READING_OPTIONS = [
  { value: 'pause', label: 'بازی می‌ایستد تا بازیکن بخواند و «Continue» بزند (پیشنهادی)' },
  { value: 'none', label: 'بازی موقع خواندن ادامه دارد (روش قدیمی)' },
];
const STYLE_OPTIONS = [
  { value: 'lesson', label: 'درس (با Skip)' },
  { value: 'hint', label: 'راهنمایی کوچک (بی Skip، چیزی را نمی‌بندد)' },
];

/** What makes a tutorial step done, in words. */
function doneBy(step: TutorialStep): string {
  if (step.when) return `وقتی ${triggerBlocks.get(step.when.type)?.editor.title ?? step.when.type}${step.condition ? ' (و شرطش برقرار باشد)' : ''}`;
  if (step.condition) return `وقتی «${step.condition.name || 'شرط'}» برقرار شود`;
  if (step.wait !== undefined) return typeof step.wait === 'number' ? `بعد از ${fa(step.wait)} ثانیه، خودش` : 'بعد از چند ثانیه، خودش';
  return 'با یک لمس («برای ادامه بزن»)';
}

/** One sequence step, in words. */
function stepWords(step: SequenceStep): string {
  if (step.do) return `${fa(step.do.length)} کار با هم`;
  if (step.wait !== undefined) return typeof step.wait === 'number' ? `${fa(step.wait)} ثانیه صبر` : 'چند ثانیه صبر';
  if (step.when) return `صبر تا وقتی ${triggerBlocks.get(step.when.type)?.editor.title ?? step.when.type}`;
  if (step.condition) return `صبر تا «${step.condition.name || 'شرط'}» برقرار شود`;
  if (step.together) return `اجرای هم‌زمان ${step.together.map((t) => `«${t}»`).join(' و ')}`;
  return '؟';
}

const START_OPTIONS = [
  { value: 'firstPlay', label: 'بار اولی که بازیکن بازی می‌کند' },
  { value: 'always', label: 'هر بار که صحنه شروع می‌شود' },
  { value: 'action', label: 'فقط وقتی یک قانون بگوید' },
];

export function OnboardingPanel({ editor }: { editor: Editor }) {
  const { project, scene, change } = editor;
  const [cleared, setCleared] = useState<string | null>(null);
  const tutorials = scene.tutorials ?? [];
  const sequences = scene.sequences ?? [];
  const setScene = (patch: Partial<Scene>, key: string) => change(updateScene(project, scene.id, (s) => ({ ...s, ...patch })), `scene.${key}`);
  const setTutorial = (id: string, patch: Partial<Tutorial>, key: string) =>
    setScene({ tutorials: tutorials.map((t) => (t.id === id ? { ...t, ...patch } : t)) }, `tutorial.${id}.${key}`);
  const setStep = (t: Tutorial, stepId: string, patch: Partial<TutorialStep>, key: string) =>
    setTutorial(t.id, { steps: t.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)) }, `${stepId}.${key}`);
  const setSequence = (id: string, patch: Partial<Sequence>, key: string) =>
    setScene({ sequences: sequences.map((q) => (q.id === id ? { ...q, ...patch } : q)) }, `sequence.${id}.${key}`);
  const freeId = (taken: string[], base: string) => {
    let n = 1;
    while (taken.includes(`${base}-${n}`)) n++;
    return `${base}-${n}`;
  };
  const allTutorialIds = project.scenes.flatMap((s) => (s.tutorials ?? []).map((t) => t.id));

  /** Forgets, in this browser, that the tutorial was seen: the preview shows it again. */
  const forget = (id: string) => {
    try {
      localStorage.removeItem(`save:${project.app.appId}:#tutorial.${id}`);
    } catch {
      /* Storage unavailable: nothing was remembered. */
    }
    setCleared(id);
  };

  return (
    <Section
      title="آموزش و دنباله‌ها"
      about="«آموزش» به بازیکن قدم‌به‌قدم یاد می‌دهد چه کند: یک جمله، حلقه‌ای دور چیزی که باید با آن کار کند، و یک دست که نشان می‌دهد کجا بزند. هر قدم وقتی تمام می‌شود که بازیکن همان کار را واقعاً بکند. دکمه‌ی «Skip» همیشه هست و هر بازیکن آموزش را یک بار می‌بیند. «دنباله» چند کار پشت‌سرهم با فاصله‌ی زمانی است؛ مثل معرفی غول آخر. چیزی که هر قدم منتظرش است را ایجنت هوش مصنوعی می‌نویسد؛ این‌جا متن‌ها و تنظیم‌ها را عوض کن."
    >
      {tutorials.length === 0 && <p className="control-hint">این صحنه هنوز آموزشی ندارد. بازی‌هایی که آموزش ندارند، آموزشی نشان نمی‌دهند.</p>}
      {tutorials.map((t) => (
        <div key={t.id} className="onboarding-item">
          <p>
            <strong>آموزش <bdi dir="ltr">{t.id}</bdi></strong> — {fa(t.steps.length)} قدم
          </p>
          <Select label="کی نشان داده شود" value={t.start ?? 'firstPlay'} options={START_OPTIONS} onChange={(start) => setTutorial(t.id, { start: start as Tutorial['start'] }, 'start')} />
          <Select label="نوع" value={t.style ?? 'lesson'} options={STYLE_OPTIONS} onChange={(style) => setTutorial(t.id, { style: style === 'lesson' ? undefined : (style as Tutorial['style']) }, 'style')} />
          {(t.style ?? 'lesson') === 'lesson' && (
            <Select
              label="موقع خواندن"
              value={t.reading ?? 'pause'}
              options={READING_OPTIONS}
              onChange={(reading) => setTutorial(t.id, { reading: reading === 'pause' ? undefined : (reading as Tutorial['reading']) }, 'reading')}
            />
          )}
          <Check label="دکمه‌ی «Skip» (رد کردن) نشان داده شود" value={t.skip ?? true} onChange={(skip) => setTutorial(t.id, { skip }, 'skip')} />
          <NumberField
            label="نسخه"
            hint="اگر آموزش را عوض کردی و می‌خواهی کسانی که نسخه‌ی قبلی را دیده‌اند نسخه‌ی تازه را ببینند، این عدد را یکی بیشتر کن."
            value={t.version ?? 1}
            onChange={(n) => setTutorial(t.id, { version: Math.max(1, Math.round(n)) }, 'version')}
          />
          <ol>
            {t.steps.map((s) => (
              <li key={s.id}>
                <TextField label={`متن قدم «${s.id}»`} value={s.text} onChange={(text) => setStep(t, s.id, { text: text.slice(0, 160) }, 'text')} />
                <TextField
                  label="چرا (اختیاری، با حروف کوچک‌تر زیرش)"
                  value={s.why ?? ''}
                  onChange={(why) => setStep(t, s.id, { why: why.trim() ? why.slice(0, 100) : undefined }, 'why')}
                />
                {s.target && (
                  <Select
                    label="جای نوشته"
                    value={s.placement ?? 'auto'}
                    options={PLACEMENT_OPTIONS}
                    onChange={(placement) => setStep(t, s.id, { placement: placement === 'auto' ? undefined : (placement as TutorialStep['placement']) }, 'placement')}
                  />
                )}
                <p className="control-hint">
                  تمام می‌شود: {doneBy(s)}
                  {s.target ? ` · نشان داده می‌شود: ${s.target.by === 'id' ? `«${s.target.id}»` : s.target.by === 'tag' ? `گروه «${s.target.tag}»` : ''}` : ''}
                  {s.block?.length ? ` · بقیه‌ی ورودی‌ها بسته: ${s.block.join('، ')}` : ''}
                </p>
                {t.steps.length > 1 && (
                  <button type="button" className="link link-danger" onClick={() => setTutorial(t.id, { steps: t.steps.filter((x) => x.id !== s.id) }, `${s.id}.remove`)}>
                    حذف این قدم
                  </button>
                )}
              </li>
            ))}
          </ol>
          <button type="button" className="link" onClick={() => setTutorial(t.id, { steps: [...t.steps, { id: freeId(t.steps.map((x) => x.id), 'step'), text: 'Tap to continue' }] }, 'step.add')}>
            + قدم خواندنی (با یک لمس رد می‌شود)
          </button>{' '}
          <button type="button" className="link" onClick={() => forget(t.id)}>
            دوباره نشان دادن در پیش‌نمایش
          </button>{' '}
          <button type="button" className="link link-danger" onClick={() => setScene({ tutorials: tutorials.filter((x) => x.id !== t.id) }, `tutorial.${t.id}.remove`)}>
            حذف آموزش
          </button>
          {cleared === t.id && <p className="control-hint">پاک شد: دفعه‌ی بعد که بازی را امتحان کنی، این آموزش دوباره نشان داده می‌شود.</p>}
        </div>
      ))}
      <button
        type="button"
        className="link"
        onClick={() => setScene({ tutorials: [...tutorials, { id: freeId(allTutorialIds, 'tutorial'), steps: [{ id: 'step-1', text: 'Welcome!' }] }] }, 'tutorial.add')}
      >
        + آموزش تازه
      </button>
      {sequences.map((q) => (
        <div key={q.id} className="onboarding-item">
          <p>
            <strong>دنباله‌ی <bdi dir="ltr">{q.id}</bdi></strong>: {q.steps.map(stepWords).join(' ← ')}
          </p>
          <Check label="با شروع صحنه خودش شروع شود" value={Boolean(q.autoStart)} onChange={(autoStart) => setSequence(q.id, { autoStart: autoStart || undefined }, 'autoStart')} />
          <Select
            label="اگر وسط کارش دوباره شروع شود"
            value={q.again ?? 'ignore'}
            options={[{ value: 'ignore', label: 'کارش را ادامه بدهد' }, { value: 'restart', label: 'از اول شروع کند' }]}
            onChange={(again) => setSequence(q.id, { again: again as Sequence['again'] }, 'again')}
          />
          {q.block?.length ? <p className="control-hint">تا وقتی اجرا می‌شود، این ورودی‌ها بسته‌اند: {q.block.join('، ')}</p> : null}
        </div>
      ))}
    </Section>
  );
}
