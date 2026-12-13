import { createInterface } from 'node:readline';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Engine } from './gametools.mjs';
import {OP_FIELDS} from './playtest-script.mjs';

/** One official CLI process, many JSON-line decisions; it owns and finally releases its browser. */
export async function playtestCli(project, directory, options = {}) {
  const out = resolve(directory);
  mkdirSync(out, { recursive: true });
  const engine = new Engine();
  let session;
  const emit = (value) => process.stdout.write(JSON.stringify(value) + '\n');
  const save = async () => {
    const record = await engine.playtest('recording', { session });
    const path = resolve(out, 'recording.json');
    writeFileSync(path, JSON.stringify(record, null, 2));
    return path;
  };
  const stop = async () => {
    await engine.playtest('cancel', {}).catch(() => {});
    if (session) await save().catch(() => {});
    await engine.close();
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    const start = await engine.startPlaytest(project, options);
    session = start.session;
    writeFileSync(resolve(out, 'project.json'), JSON.stringify(project, null, 2));
    emit({ ok: true, operation: 'start', ...start, recordingPath: await save() });
    for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
      if (!line.trim()) continue;
      try {
        const request = JSON.parse(line);
        const { operation, ...args } = request;
        if ('session' in args) throw new Error('This CLI process already owns its session; omit session.');
        const schemas = OP_FIELDS;
        if (!Object.hasOwn(schemas, operation) || Object.keys(args).some((k) => !schemas[operation].includes(k))) throw new Error('Unknown playtest operation or argument. See docs/agents/playtest.md.');
        let result = await engine.playtest(operation, { session, ...args });
        if (operation === 'observe' && !result.png) result=result.observation;
        if (operation === 'quality' && result.png) { const review=result.review; const path=resolve(out,`run-${review.source.run}-frame-${review.source.frame}-quality.png`);writeFileSync(path,result.png);result={...review,screenshotPath:path}; }
        if (result.png) {
          const o = result.observation;
          const path = resolve(out, `run-${o.run}-frame-${o.frame}-observation-${o.observation}.png`);
          writeFileSync(path, result.png);
          result = { ...o, screenshotPath: path };
        }
        const recordingPath = await save();
        emit({ ok: true, operation, result: operation === 'close' || operation === 'cancel' ? { ...result, recording: undefined } : result, recordingPath });
        if (operation === 'close' || operation === 'cancel') break;
      } catch (error) { emit({ ok: false, error: String(error.message ?? error) }); }
    }
  } finally {
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    process.stdin.pause();
    if (session) {
      await engine.playtest('cancel', { session }).catch(() => {});
      await save().catch(() => {});
    }
    await engine.close();
  }
}
