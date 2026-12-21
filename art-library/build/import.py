"""Builds the art library (art-library/<pack>/) from downloaded packs, and its catalogue and per-pack index.

    python3 art-library/build/import.py --from superpowers=DIR --from kenney=DIR --from ninja=DIR [--only id,id]

`superpowers` is a clone of github.com/sparklinlabs/superpowers-asset-packs, `kenney` one of github.com/ETdoFresh/kenney.nl
(Kenney's own zips, each with Kenney's CC0 licence inside), `ninja` the folder that holds "Ninja Adventure - Asset Pack"
(github.com/pixel-boy/NinjaAdventure). What is kept: pictures (PNG) as they are; an animated GIF with no PNG beside it
becomes one PNG strip, its frames side by side, named <name>-<N>f.png; sounds as OGG (WAV converted; long music
re-encoded at 56 kbit/s so the library stays small); fonts; the pack's own licence as LICENSE.txt and its own picture
as preview.png. Vector, editor, map and duplicate files are left out (packs.py: drop).
Needs Pillow and ffmpeg. Writes art-library/catalogue.json and art-library/<pack>/index.json.
"""
import argparse, json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from packs import PACKS  # noqa: E402

SOURCE_OF = {'ninja-adventure': 'ninja'}
for p in PACKS:
    SOURCE_OF.setdefault(p['id'], 'kenney' if p['id'].startswith('kenney-') else 'superpowers')
LICENCE_NAMES = {'license.txt', 'licence.txt'}


def dropped(rel, drop):
    parts = rel.replace('\\', '/').split('/')
    return any(d in part for d in drop for part in parts) or rel.lower().endswith(('.url', '.swf', '.svg', '.capx', '.tmx', '.tsx'))


def probe(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,bit_rate', '-of', 'json', path], capture_output=True, text=True).stdout
    f = json.loads(out or '{}').get('format', {})
    return float(f.get('duration') or 0), int(f.get('bit_rate') or 0)


def encode(job):
    src, dst, kind = job
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if kind == 'copy':
        shutil.copyfile(src, dst)
        return
    args = ['-c:a', 'libvorbis', '-q:a', '3'] if kind == 'sound' else ['-c:a', 'libvorbis', '-b:a', '56k']
    rate = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip()
    if rate.isdigit() and int(rate) > 48000:
        args += ['-ar', '44100']  # Vorbis has no 96 kHz encoder at these rates, and nobody hears it on a phone.
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, *args, dst], check=True)


MAX_WIDTH = 4096  # wider pictures are refused by some phones' graphics


def strip(src, dst):
    """An animated GIF as one PNG of its frames: side by side, in rows when one row would be wider than MAX_WIDTH.
    Returns (frames, columns, average ms per frame)."""
    im = Image.open(src)
    frames, times = [], []
    try:
        while True:
            frames.append(im.convert('RGBA').copy())
            times.append(im.info.get('duration', 100) or 100)
            im.seek(im.tell() + 1)
    except EOFError:
        pass
    w, h = frames[0].size
    cols = max(1, min(len(frames), MAX_WIDTH // w))
    rows = -(-len(frames) // cols)
    sheet = Image.new('RGBA', (w * cols, h * rows), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f, ((i % cols) * w, (i // cols) * h))
    sheet.save(dst)
    return len(frames), cols, round(sum(times) / len(times))


def build(pack, src_root):
    root = os.path.join(src_root, pack['root'])
    out = os.path.join(LIB, pack['id'])
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    images, sounds, fonts, jobs, skipped = [], [], [], [], {}
    preview = os.path.join(root, pack['preview'])
    shutil.copyfile(preview, os.path.join(out, 'preview.png'))
    for d, _, files in os.walk(root):
        for name in sorted(files):
            path = os.path.join(d, name)
            rel = os.path.relpath(path, root)
            low = name.lower()
            if low in LICENCE_NAMES and d == root:
                shutil.copyfile(path, os.path.join(out, 'LICENSE.txt'))
                continue
            if path == preview or dropped(rel, pack['drop']):
                continue
            ext = os.path.splitext(low)[1]
            stem = os.path.splitext(rel)[0]
            dst = os.path.join(out, rel)
            if ext == '.png':
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copyfile(path, dst)
                w, h = Image.open(path).size
                images.append({'path': rel, 'w': w, 'h': h})
            elif ext == '.gif':
                # A GIF beside its PNG sheet (or named "<sheet>-preview") only shows that sheet moving.
                # A GIF named or filed as a preview is a demo of the pack, not art for a game.
                if 'preview' in rel.lower():
                    continue
                base = stem
                if any(os.path.exists(os.path.join(root, b + s)) for b in (stem, base) for s in ('.png', '.PNG')):
                    continue
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                tmp = os.path.join(out, stem + '.tmp.png')
                n, cols, ms = strip(path, tmp)
                final = f'{stem}.png' if n == 1 else f'{stem}-{n}f.png'
                os.replace(tmp, os.path.join(out, final))
                w, h = Image.open(os.path.join(out, final)).size
                rows = -(-n // cols)
                images.append({'path': final, 'w': w // cols, 'h': h // rows, **({'frames': n, 'ms': ms} if n > 1 else {}), **({'cols': cols} if rows > 1 else {})})
            elif ext in ('.wav', '.ogg', '.mp3'):
                if ext != '.ogg' and os.path.exists(os.path.join(root, stem + '.ogg')):
                    continue
                seconds, rate = probe(path)
                kind = 'sound' if ext != '.ogg' else ('music' if seconds > 20 and rate > 72000 else 'copy')
                jobs.append((path, os.path.join(out, stem + '.ogg'), kind))
                sounds.append({'path': stem + '.ogg', 'seconds': round(seconds, 2)})
            elif ext in ('.ttf', '.otf'):
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copyfile(path, dst)
                fonts.append(rel)
            elif low == 'spritesheetinfo.txt':
                shutil.copyfile(path, dst)
            else:
                skipped[ext] = skipped.get(ext, 0) + 1
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(encode, jobs))
    if not os.path.exists(os.path.join(out, 'LICENSE.txt')):
        # Superpowers keeps one licence for all its packs, at the top of the repository.
        shared = [os.path.join(src_root, n) for n in os.listdir(src_root) if n.lower() in LICENCE_NAMES]
        if not shared:
            sys.exit(f'{pack["id"]}: no licence file at the top of {root} or of {src_root}')
        shutil.copyfile(shared[0], os.path.join(out, 'LICENSE.txt'))
    if 'CC0' not in open(os.path.join(out, 'LICENSE.txt'), errors='replace').read() and 'Creative Commons Zero' not in open(os.path.join(out, 'LICENSE.txt'), errors='replace').read():
        sys.exit(f'{pack["id"]}: its licence file does not say CC0')
    key = lambda x: x['path'].lower()
    index = {'pack': pack['id'], 'images': sorted(images, key=key), 'sounds': sorted(sounds, key=key), 'fonts': sorted(fonts)}
    with open(os.path.join(out, 'index.json'), 'w') as f:
        # One file per line, so a diff or a search shows whole entries.
        rows = lambda xs: ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in xs)
        f.write('{"pack": %s,\n"images": [\n%s\n],\n"sounds": [\n%s\n],\n"fonts": %s}\n' % (
            json.dumps(index['pack']), rows(index['images']), rows(index['sounds']), json.dumps(index['fonts'], ensure_ascii=False)))
    json.load(open(os.path.join(out, 'index.json')))
    size = sum(os.path.getsize(os.path.join(d, n)) for d, _, fs in os.walk(out) for n in fs)
    print(f'{pack["id"]}: {len(images)} pictures, {len(sounds)} sounds, {len(fonts)} fonts, {size / 1048576:.1f} MB; left out {skipped}')
    return {'images': len(images), 'sounds': len(sounds), 'fonts': len(fonts), 'mb': round(size / 1048576, 1)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--from', dest='sources', action='append', default=[], help='name=DIR: superpowers, kenney, ninja')
    ap.add_argument('--only', default='')
    a = ap.parse_args()
    sources = dict(s.split('=', 1) for s in a.sources)
    only = set(filter(None, a.only.split(',')))
    cat_path = os.path.join(LIB, 'catalogue.json')
    old = {p['id']: p for p in json.load(open(cat_path))['packs']} if os.path.exists(cat_path) else {}
    packs = []
    for pack in PACKS:
        meta = {k: v for k, v in pack.items() if k not in ('root', 'drop', 'preview')}
        if (not only or pack['id'] in only) and SOURCE_OF[pack['id']] in sources:
            meta['counts'] = build(pack, sources[SOURCE_OF[pack['id']]])
        elif pack['id'] in old:
            meta['counts'] = old[pack['id']].get('counts')
        else:
            print(f'{pack["id"]}: not built (no source given, or not in --only)')
            continue
        packs.append(meta)
    with open(cat_path, 'w') as f:
        json.dump({'version': 1, 'note': 'Made by art-library/build/import.py from build/packs.py; every pack is CC0.', 'packs': packs}, f, indent=1, ensure_ascii=False)
        f.write('\n')


if __name__ == '__main__':
    main()
