// Measures every built-in effect and piece through the engine's real audio, rendered offline (audio_probe): peak,
// loudness while it sounds, length above -50 dB, strongest frequency, clipping; for music, loudness and brightness.
// A measurement, not listening.
//
//   npm run build && node scripts/audio-library/audit.mjs
const { Engine } = await import(new URL('../gametools.mjs', import.meta.url).href);
// The engine's names (src/format/types.ts SOUND_NAMES and BUILTIN_MUSIC).
const SOUND_NAMES = ['jump', 'coin', 'hit', 'win', 'lose', 'click', 'pop', 'laser', 'boom', 'powerup', 'bounce', 'tick', 'knock', 'clang', 'thud', 'shatter', 'squeak', 'slash', 'whoosh', 'puff'];
const BUILTIN_MUSIC = ['music:happy', 'music:adventure', 'music:calm', 'music:tense', 'music:mystery', 'music:dungeon', 'music:orbit', 'music:forest'];
const e = new Engine();
const rows = [];
try {
  for (const s of SOUND_NAMES) {
    const r = await e.agent('audioProbe', { seconds: 2, mix: { music: 60, effects: 100, ui: 80, duck: true, vary: 0, crossfade: 0.8 }, steps: [{ at: 0.05, sound: s }], window: 0.01, pitchIn: [{ from: 0.05, to: 0.15 }] });
    const on = r.windows.filter((w) => w.rmsDb > -50);
    const len = on.length ? (on[on.length - 1].at - on[0].at + 0.01) : 0;
    rows.push(`${s.padEnd(8)} peak ${r.peakDb.toFixed(1).padStart(6)} rms(active) ${(10*Math.log10(on.reduce((a,w)=>a+10**(w.rmsDb/10),0)/Math.max(1,on.length))).toFixed(1).padStart(6)} len ${len.toFixed(2)}s pitch ${Math.round(r.pitches[0].hz)}Hz clipped ${r.clipped}`);
  }
  for (const m of BUILTIN_MUSIC) {
    const r = await e.agent('audioProbe', { seconds: 4, mix: { music: 60, effects: 100, ui: 80, duck: true, vary: 0, crossfade: 0.8 }, steps: [{ at: 0, music: m }], window: 0.5 });
    const w = r.windows.slice(1);
    rows.push(`${m.padEnd(16)} rms ${r.rmsDb.toFixed(1)} peak ${r.peakDb.toFixed(1)} bright ${(w.reduce((a,x)=>a+x.brightDb,0)/w.length).toFixed(1)}`);
  }
} finally { await e.close(); }
console.log(rows.join('\n'));
