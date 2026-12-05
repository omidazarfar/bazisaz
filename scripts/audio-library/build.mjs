// Builds the curated audio library (milestone 2, increment A2) from its CC0 source archives.
//
//   node scripts/audio-library/build.mjs <folder with the downloaded archives>
//
// The archives are listed in sources.json with their OpenGameArt pages, licences and sha256; a file whose sha256
// differs is refused. Each chosen file is taken out of its archive, made mono at 44.1 kHz and brought to a common
// loudness (effects: RMS -15 dBFS over the sound; music: -16 LUFS; then a limiter keeps every peak at -1 dBFS, taking off at
// most 6 dB).
// Effects lose any silence before they start (a late start feels like lag) and are faded out over their last 10 ms.
// Music is left whole: its loop is the full original length (the author says each loops seamlessly). Everything is
// written as MP3 (plays on every browser, iPhones included) to src/editor/packs/arcade-audio/, and what was measured
// (length, peak, loudness, attack, brightness) goes into src/format/audio-library.json with the provenance.
// Also writes AUDIO-CREDITS.md. Needs ffmpeg (with libmp3lame) and unzip.
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const from = process.argv[2];
if (!from) throw new Error('Usage: node scripts/audio-library/build.mjs <folder with the archives>');
const sources = JSON.parse(readFileSync(join(here, 'sources.json'), 'utf8'));
const out = join(root, 'src/editor/packs/arcade-audio');
const RATE = 44100;
/** libmp3lame's encoder delay plus the decoder's: where the sound starts in a decoder that ignores the LAME tag. */
const MP3_DELAY = 1105;

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const db = (x) => Math.round(20 * Math.log10(Math.max(x, 1e-9)) * 10) / 10;

for (const [key, a] of Object.entries(sources.archives)) {
  const got = sha(readFileSync(join(from, a.file)));
  if (got !== a.sha256) throw new Error(`${key}: ${a.file} has sha256 ${got}, expected ${a.sha256}`);
}

function extract(archive, path) {
  const a = sources.archives[archive];
  const file = join(from, a.file);
  return path ? execFileSync('unzip', ['-p', file, path.replace(/[[\]*?]/g, (c) => `\\${c}`)], { maxBuffer: 1 << 30 }) : readFileSync(file);
}

function decode(bytes) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'], { input: bytes, maxBuffer: 1 << 30 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
}

/** Integrated loudness (EBU R128), in LUFS, by ffmpeg. */
function loudness(samples) {
  const bytes = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0', '-af', 'ebur128', '-f', 'null', '-'], { input: bytes, maxBuffer: 1 << 30 });
  const m = r.stderr.toString().match(/Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS/);
  if (!m) throw new Error('no loudness measured');
  return Number(m[1]);
}

/** Peak, RMS over the sound, attack (ms to half the peak), spectral centroid (Hz, over the first 0.5 s). */
function measure(x) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  let sum = 0;
  for (const v of x) sum += v * v;
  const rms = Math.sqrt(sum / Math.max(1, x.length));
  let attack = 0;
  while (attack < x.length && Math.abs(x[attack]) < peak * 0.5) attack++;
  // A plain DFT on at most 4096 samples (0.09 s) from the start, enough for brightness.
  const n = Math.min(4096, x.length);
  let num = 0;
  let den = 0;
  for (let k = 1; k < n / 2; k += 2) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
      re += x[i] * w * Math.cos((2 * Math.PI * k * i) / n);
      im -= x[i] * w * Math.sin((2 * Math.PI * k * i) / n);
    }
    const mag = Math.hypot(re, im);
    num += mag * ((k * RATE) / n);
    den += mag;
  }
  return { seconds: Math.round((x.length / RATE) * 1000) / 1000, peakDb: db(peak), rmsDb: db(rms), attackMs: Math.round((attack / RATE) * 10000) / 10, centroidHz: Math.round(num / Math.max(den, 1e-9)) };
}

function trimEffect(x) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const on = peak * 10 ** (-50 / 20);
  let start = 0;
  while (start < x.length && Math.abs(x[start]) < on) start++;
  start = Math.max(0, start - Math.round(RATE * 0.001));
  const off = peak * 10 ** (-60 / 20);
  let end = x.length - 1;
  while (end > start && Math.abs(x[end]) < off) end--;
  const y = x.slice(start, end + 1);
  const fade = Math.min(y.length, Math.round(RATE * 0.01));
  for (let i = 0; i < fade; i++) y[y.length - 1 - i] *= i / fade;
  return { y, removedMs: Math.round((start / RATE) * 10000) / 10 };
}

/**
 * MP3 written to a real file, so the encoder adds its gapless header (where the sound starts and ends); a hard limiter
 * (1 ms attack, latency compensated) keeps the peaks at -1 dBFS after the loudness gain.
 */
function encode(samples, kbps) {
  const bytes = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  const tmp = join(tmpdir(), `bazisaz-audio-${process.pid}.mp3`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0', '-af', 'alimiter=limit=0.891:attack=1:release=50:level=disabled:latency=1', '-c:a', 'libmp3lame', '-b:a', `${kbps}k`, '-map_metadata', '-1', tmp], { input: bytes, maxBuffer: 1 << 30 });
  const mp3 = readFileSync(tmp);
  rmSync(tmp);
  return mp3;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const entries = [];
for (const e of sources.entries) {
  const files = [];
  let loop;
  e.files.forEach(([archive, path], i) => {
    const original = decode(extract(archive, path));
    let x = original;
    let gainDb;
    let removedMs = 0;
    const before = measure(original);
    if (e.kind === 'music') {
      // Up to 6 dB of the peaks are limited; past that the piece stays quieter rather than squashed.
      gainDb = Math.min(-16 - loudness(x), 5 - before.peakDb);
    } else {
      const t = trimEffect(x);
      x = t.y;
      removedMs = t.removedMs;
      const m = measure(x);
      gainDb = Math.min(-15 - m.rmsDb, 5 - m.peakDb);
    }
    const g = 10 ** (gainDb / 20);
    x = x.map((v) => v * g);
    const mp3 = encode(x, e.kind === 'music' ? 80 : 96);
    const name = `${e.id}${i ? `-${i + 1}` : ''}.mp3`;
    writeFileSync(join(out, name), mp3);
    const back = decode(mp3);
    const after = measure(back);
    if (e.kind === 'music') {
      after.lufs = loudness(back);
      loop = { start: 0, end: Math.round((x.length / RATE) * 1e6) / 1e6, length: Math.round((x.length / RATE) * 1e6) / 1e6, delay: Math.round((MP3_DELAY / RATE) * 1e6) / 1e6 };
    }
    files.push({
      file: name,
      sha256: sha(mp3),
      bytes: mp3.length,
      source: { archive, path: path || sources.archives[archive].file, sha256: sha(extract(archive, path)) },
      processing: { gainDb: Math.round(gainDb * 10) / 10, ...(removedMs ? { leadingSilenceRemovedMs: removedMs } : {}), encoding: `MP3 ${e.kind === 'music' ? 80 : 96} kbps mono 44.1 kHz` },
      measured: after,
    });
  });
  const { files: _, ...rest } = e;
  entries.push({ ...rest, ...(loop ? { loopPoints: loop } : {}), files });
  process.stdout.write('.');
}
const library = {
  about: 'The curated audio library (Bazisaz milestone 2, increment A2). Every file is CC0 (public domain dedication): free to use, change and redistribute, inside the engine and in exported games, with no attribution required (credited anyway in AUDIO-CREDITS.md). Built by scripts/audio-library/build.mjs; measurements are of the files as stored.',
  license: 'CC0-1.0',
  archives: sources.archives,
  entries,
};
writeFileSync(join(root, 'src/format/audio-library.json'), JSON.stringify(library, null, 1) + '\n');

const credits = [
  '# Audio credits',
  '',
  'The curated audio library in `src/editor/packs/arcade-audio/` (listed in `src/format/audio-library.json`) is made',
  'only of sounds released under **CC0 1.0** (public domain dedication). CC0 allows use, change and redistribution, in',
  'the engine and in exported games, commercial or not, without attribution. They are credited here anyway.',
  '',
  'The files were changed: made mono, brought to a common loudness, effects trimmed of leading silence, encoded as MP3.',
  '',
  '| Pack | Author | Licence | Source | Used for |',
  '|---|---|---|---|---|',
  ...Object.entries(sources.archives).map(([key, a]) => {
    const used = entries.filter((e) => e.files.some((f) => f.source.archive === key)).map((e) => e.id);
    return `| ${a.title} | ${a.author} | ${a.license} | ${a.page} | ${used.join(', ')} |`;
  }),
  '',
  'Each file\'s exact source (archive, path inside it, sha256 of the original and of the stored file) is in',
  '`src/format/audio-library.json`.',
  '',
];
writeFileSync(join(root, 'AUDIO-CREDITS.md'), credits.join('\n'));
console.log(`\n${entries.length} sounds, ${entries.reduce((n, e) => n + e.files.length, 0)} files, ${readdirSync(out).length} written.`);
