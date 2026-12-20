"""Copies the pack files the builder used (build/used-files.txt, written by build.py) into art/, keeping the pack's
folders: python3 build/copy_art.py "<the Ninja Adventure pack folder>"   then build again without PK."""
import sys, os, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, '..', 'art')
src = sys.argv[1]
names = [l.strip() for l in open(os.path.join(HERE, 'used-files.txt')) if l.strip()] + ['LICENSE.txt']
for n in names:
    os.makedirs(os.path.dirname(os.path.join(ART, n)), exist_ok=True); shutil.copy2(os.path.join(src, n), os.path.join(ART, n))
print(f'{len(names)} files in art/')
