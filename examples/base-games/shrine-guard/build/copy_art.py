"""Copies the pack files the last build used (build/used-files.txt) into art/, in the pack's own folders, with the
licence. python3 build/copy_art.py <pack folder>   (the folder that holds Actor/, Audio/, ... and LICENSE.txt)"""
import sys, os, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
PACK = sys.argv[1] if len(sys.argv) > 1 else '/tmp/art/full/p/Ninja Adventure - Asset Pack/'
ART = os.path.join(HERE, '..', 'art')
files = [l.strip() for l in open(os.path.join(HERE, 'used-files.txt')) if l.strip()] + ['LICENSE.txt']
for f in files:
    os.makedirs(os.path.dirname(os.path.join(ART, f)) or ART, exist_ok=True)
    shutil.copy2(os.path.join(PACK, f), os.path.join(ART, f))
print(f'copied {len(files)} files into {os.path.abspath(ART)}')
