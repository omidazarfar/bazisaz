"""Runs several scripted builds (bot.py plans) in the lab, two at a time, and prints one line each; writes
build/proofs.json. python3 build/suite.py [map:plan ...] [--speed 1|2] [--call]"""
import sys, os, json, subprocess, time
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
args = [a for a in sys.argv[1:] if ':' in a] or ['1:good', '1:archers', '1:poor', '2:good', '2:no-area', '2:poor', '3:good', '3:mages', '3:poor']
extra = []
if '--speed' in sys.argv: extra += ['--speed', sys.argv[sys.argv.index('--speed') + 1]]
if '--call' in sys.argv: extra += ['--call']
procs, results = [], []
def start(a):
    m, plan = a.split(':')
    tag = plan + ('-call' if '--call' in extra else '') + ('-1x' if extra[:2] == ['--speed', '1'] else '')
    out = os.path.join(ROOT, 'test-results', f'shrine-guard-{m}-{tag}')
    return subprocess.Popen(['python3', os.path.join(HERE, 'bot.py'), m, plan, '--out', out] + extra, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True), a
queue = list(args)
while queue or procs:
    while queue and len(procs) < 2: procs.append(start(queue.pop(0)))
    time.sleep(2)
    for p, a in list(procs):
        if p.poll() is not None:
            o = p.stdout.read(); procs.remove((p, a))
            try:
                r = json.loads(o.strip().split('\n')[-1]); r['plan'] = a.split(':')[1]
                r['log'] = [l for l in o.strip().split('\n')[:-1] if l.startswith('wave')]
            except Exception:
                r = {'map': a, 'error': o[-800:]}
            results.append(r)
            print(f"map {r.get('map')} {r.get('plan', '')}: {r.get('result')} with {r.get('lives')} lives (wave {r.get('wave')}, {r.get('kills')} kills, {r.get('seconds')} s lab at {r.get('speed')}x)" if 'error' not in r else r, flush=True)
path = os.path.join(HERE, 'proofs.json')
old = json.load(open(path)) if os.path.exists(path) else []
for r in results: r['call'] = '--call' in extra
key = lambda r: (r.get('map'), r.get('plan'), r.get('speed'), bool(r.get('call')))
old = [o for o in old if key(o) not in {key(r) for r in results}] + results
json.dump(sorted(old, key=lambda r: (str(r.get('map')), str(r.get('plan')))), open(path, 'w'), indent=1)
