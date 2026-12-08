import { useEffect, useRef, useState } from 'react';
import { Application, Container, Graphics } from 'pixi.js';
import type { GameProject } from '../format/types';
import { effectNamed, VFX_PRESET_INFO, VFX_PRESET_NAMES, VFX_STYLES, type VfxStyle } from '../format/vfx';
import { VfxSystem, type VfxHost } from '../runtime/vfx';
import { Choice, Section } from './controls';
import type { Editor } from './editor';

/**
 * Visual effects in the editor (milestone 2, D): the game's style (`meta.vfx`) and a live preview of every library
 * preset and the game's own effects. The preview is its own small canvas, drawn by the same VfxSystem the game uses,
 * with a dummy target to the right, so what is seen is what the game will draw (without shake and hit-stop, which
 * move the game's own camera and clock).
 */

const W = 440;
const H = 260;

const STYLE_LABEL: Record<VfxStyle, string> = {
  clean: 'تمیز (پیش‌فرض)',
  neon: 'نئون، نورانی',
  retro: 'رترو، تکه‌های چهارگوش',
  minimal: 'مینیمال، کم و آرام',
  fantasy: 'فانتزی، ستاره‌ای و نرم',
  pixel: 'پیکسلی',
};

function VfxPreview({ project, name, style, color, round }: { project: GameProject; name: string; style: VfxStyle | undefined; color: string; round: number }) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef({ project, name, style, color, round });
  latest.current = { project, name, style, color, round };
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const app = new Application();
    let closed = false;
    let ready = false;
    let system: VfxSystem | null = null;
    void app.init({ preference: 'canvas', width: W, height: H, background: '#151a2c', autoStart: false }).then(() => {
      if (closed) { app.destroy({ removeView: true }, { children: true, context: true }); return; }
      ready = true;
      host.current!.appendChild(app.canvas);
      const world = new Container();
      const hud = new Container();
      app.stage.addChild(world, hud);
      // The dummy target the effects are played on and aimed at.
      const target = new Graphics().roundRect(0, 0, 60, 60, 10).fill('#5c6788');
      target.position.set(300, 100);
      world.addChild(target);
      const clock = { time: 0 };
      const hostOf: VfxHost = {
        light: false,
        get time() { return clock.time; },
        reducedMotion: () => false,
        vfxLayer: (fixed) => (fixed ? hud : world),
        screenSize: () => ({ width: W, height: H }),
        shakeView: () => {},
        hitstopFor: () => {},
        punchView: () => {},
        flashObject: () => {},
        soundFx: () => {},
        floatText: () => {},
      };
      system = new VfxSystem(hostOf);
      let shown = -1;
      let again = 0;
      app.ticker.maxFPS = 30;
      app.ticker.add((ticker) => {
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        clock.time += dt;
        const now = latest.current;
        again -= dt;
        if (now.round !== shown || again <= 0) {
          shown = now.round;
          again = 1.6;
          const effect = effectNamed(now.name, now.project.effects, now.style);
          if (effect) {
            system!.play(effect, {
              x: 330, y: 130, angle: 0, to: { x: 90, y: 130 }, entity: null, follow: false, fixed: false,
              color: parseInt((/^#[0-9a-fA-F]{6}$/.test(now.color) ? now.color : effect.color ?? '#ffffff').slice(1), 16),
              scale: effect.scale, owner: null, name: now.name,
              kind: now.project.effects?.find((e) => e.id === now.name)?.preset ?? now.name,
            });
          }
        }
        system!.step(dt);
      });
      app.start();
    }).catch(() => { if (!closed) setFailed(true); });
    return () => {
      closed = true;
      system?.destroy();
      if (ready) app.destroy({ removeView: true }, { children: true, context: true });
    };
  }, []);
  return <div className="particle-preview" data-vfx-preview ref={host} role="img" aria-label="پیش‌نمایش زنده‌ی جلوه">{failed && 'پیش‌نمایش جلوه در این مرورگر در دسترس نیست.'}</div>;
}

export function VfxPanel({ editor }: { editor: Editor }) {
  const { project, change } = editor;
  const meta = project.meta;
  const own = (project.effects ?? []).map((e) => e.id);
  const [name, setName] = useState<string>('hit');
  const [round, setRound] = useState(0);
  const style = meta.vfx;
  const info = name in VFX_PRESET_INFO ? VFX_PRESET_INFO[name as keyof typeof VFX_PRESET_INFO] : null;
  const pick = (next: string) => { setName(next); setRound((r) => r + 1); };
  return (
    <Section title="جلوه‌های ضربه و حرکت" about="ضربه، شمشیر، انفجار، نوار نور پشت سر… یک سبک برای کل بازی انتخاب کن و هر جلوه را این‌جا ببین. برای نشان دادن یک جلوه در بازی، در یک قانون کار «جلوه‌ی ضربه و حرکت» را اضافه کن.">
      <Choice
        label="سبک جلوه‌ها"
        value={style ?? ''}
        options={[{ value: '', label: 'بدون سبک (مثل قبل)' }, ...VFX_STYLES.map((s) => ({ value: s, label: STYLE_LABEL[s] }))]}
        onChange={(vfx) => change({ ...project, meta: { ...meta, vfx: (vfx || undefined) as VfxStyle | undefined } }, 'vfx style')}
      />
      <div className="adders" data-vfx-presets>
        {[...VFX_PRESET_NAMES, ...own].map((id) => (
          <button key={id} type="button" className={`chip${id === name ? ' on' : ''}`} data-vfx={id} title={VFX_PRESET_INFO[id as keyof typeof VFX_PRESET_INFO]?.use ?? ''} onClick={() => pick(id)}>
            {id}
          </button>
        ))}
      </div>
      <figure>
        <VfxPreview project={project} name={name} style={style} color="" round={round} />
        <figcaption>
          {info ? `${info.use}. ${info.look}. ${info.seconds} ثانیه، هزینه ${info.cost}.` : 'جلوه‌ی خود بازی.'}
        </figcaption>
      </figure>
    </Section>
  );
}
