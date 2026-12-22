"""Copies the pack files the last build read (build/used-files.txt, build/used-sounds.txt, written by build.py) into
art/, keeping the packs' folders, with each pack's licence:
  python3 build/copy_art.py <art-library folder>     then build again without PK and SK."""
import sys, os, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, '..', 'art')
lib = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', '..', '..', 'art-library')
n = 0
pics = [l.strip() for l in open(os.path.join(HERE, 'used-files.txt')) if l.strip()] + ['LICENSE.txt']
for f in pics:
    os.makedirs(os.path.dirname(os.path.join(ART, f)) or ART, exist_ok=True)
    shutil.copy2(os.path.join(lib, 'kenney-platformer-redux', f), os.path.join(ART, f)); n += 1
snds = [l.strip() for l in open(os.path.join(HERE, 'used-sounds.txt')) if l.strip()]
for f in snds + sorted({s.split('/')[0] + '/LICENSE.txt' for s in snds}):
    dst = os.path.join(ART, 'sound-packs', f)
    os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(os.path.join(lib, f), dst); n += 1
print(f'{n} files in art/')
