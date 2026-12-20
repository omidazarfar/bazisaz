"""A small driver for the official playtest lab (node scripts/game.mjs playtest ... JSON lines on stdin).
Lab(game, out, scene=None, set=None) starts one session; adv(frames, inputs), tap(x, y), obs(...), shot(), close()."""
import json, os, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))


class Lab:
    def __init__(self, game, out, scene=None, set=None, picture_scale=None, extra=()):
        os.makedirs(out, exist_ok=True)
        cmd = ['node', 'scripts/game.mjs', 'playtest', os.path.abspath(game), '--out', os.path.abspath(out)]
        if scene: cmd += ['--scene', scene]
        if set: cmd += ['--set', ','.join(f'{k}={v}' for k, v in set.items())]
        if picture_scale: cmd += ['--picture-scale', str(picture_scale)]
        cmd += list(extra)
        env = dict(os.environ); env.setdefault('CHROME_PATH', '/usr/bin/google-chrome')
        self.p = subprocess.Popen(cmd, cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, env=env, bufsize=1)
        self.start = self._read()
        self.frame = 0
        self.last = None

    def _read(self):
        while True:
            line = self.p.stdout.readline()
            if not line:
                raise RuntimeError('lab closed: ' + str(self.p.poll()))
            line = line.strip()
            if not line: continue
            try:
                return json.loads(line)
            except json.JSONDecodeError:
                sys.stderr.write('lab: ' + line + '\n')

    def op(self, **o):
        self.p.stdin.write(json.dumps(o) + '\n'); self.p.stdin.flush()
        r = self._read()
        if not r.get('ok', True):
            raise RuntimeError(f"lab error on {o.get('operation')}: {r.get('error')}")
        return r

    def adv(self, frames, inputs=()):
        """Advance; inputs carry frame offsets relative to now (key 'at', default 0)."""
        done = 0
        inputs = list(inputs)
        while done < frames:
            n = min(1800, frames - done)
            batch = []
            for i in inputs:
                at = i.get('at', 0)
                if done <= at < done + n or (at >= frames and done + n == frames and at == frames):
                    j = {k: v for k, v in i.items() if k != 'at'}; j['frame'] = self.frame + (at - done); batch.append(j)
            r = self.op(operation='advance', frames=n, inputs=batch)
            self.frame += n; done += n
        return r

    def tap(self, x, y, wait=20):
        return self.adv(wait, [{'at': 0, 'type': 'tap', 'x': x, 'y': y}])

    def obs(self, variables=(), ids=(), tags=(), fields=('x', 'y', 'visible', 'values'), shot=False, limit=32, diagnostics=()):
        o = {'operation': 'observe', 'mode': 'screenshot' if shot else 'state', 'variables': list(variables), 'diagnostics': list(diagnostics)}
        if ids: o['entityIds'] = list(ids)
        if tags: o['tags'] = list(tags)
        if ids or tags: o['fields'] = list(fields); o['limit'] = limit
        r = self.op(**o); self.last = r; return r

    def vars(self, names):
        r = self.obs(variables=names)
        return r['result']['variables']

    def close(self):
        try:
            self.op(operation='close')
        except Exception:
            pass
        try:
            self.p.stdin.close(); self.p.wait(timeout=60)
        except Exception:
            self.p.kill()


def find(d, key):
    if isinstance(d, dict):
        if key in d: return d[key]
        for v in d.values():
            r = find(v, key)
            if r is not None: return r
    elif isinstance(d, list):
        for v in d:
            r = find(v, key)
            if r is not None: return r
    return None
