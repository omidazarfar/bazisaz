# The curated audio library (milestone 2, increment A2)

40 effects (59 files with variants) and 5 music loops for fast arcade games, all **CC0** from OpenGameArt.
What is where:

| File | What |
|---|---|
| `sources.json` | the source archives (page, author, licence, sha256) and, per entry, which file of which archive, its role, family and volume |
| `build.mjs` | rebuilds the library from the archives: `node scripts/audio-library/build.mjs <folder with the archives>` |
| `../../src/format/audio-library.json` | the result: every file with its sha256, source, processing and measurements (length, peak, RMS, attack, brightness; LUFS and loop points for music) |
| `../../src/format/audio-profiles.json` | the three profiles (retro-arcade, neon-arcade, minimal-electronic) |
| `../../src/editor/packs/arcade-audio/` | the MP3 files |
| `../../AUDIO-CREDITS.md` | the credits, generated |
| `audition.mjs` | builds the audition page: `node scripts/audio-library/audition.mjs <out folder>` |
| `audit.mjs` | measures the engine's built-in sounds and music (below) |

Processing (in `build.mjs`): effects are levelled to RMS −15 dBFS, leading silence trimmed (−50 dB, keeping 1 ms),
a 10 ms fade-out, 96 kbps mono 44.1 kHz; music to −16 LUFS with at most 6 dB of limiting, 80 kbps, encoded to a file
so the gapless header is kept, loop points measured. The archives themselves are not in the repository: download them
from the pages in `sources.json` and check their sha256 before building. kenney.nl refuses automated downloads (403);
the OpenGameArt copies of the same CC0 packs are used.

Nobody has listened to this library yet. Sounds were chosen from their names, their authors' descriptions and these
measurements; whether they sound good is for a person to judge (the audition page is for that).

## Audit of the engine's built-in audio (2026-12-05)

`node scripts/audio-library/audit.mjs`: each sound rendered alone through the engine (mix on, variation 0). "rms" is
the loudness while the sound is above −50 dB; "len" how long it is above −50 dB; "pitch" its strongest frequency in
the first 100 ms. For music, "bright" is the RMS of the sample-to-sample change (higher = more drums and treble).

```
jump     peak   -7.4 rms(active)  -22.2 len 0.11s pitch 164Hz clipped 0
coin     peak  -10.3 rms(active)  -24.4 len 0.23s pitch 988Hz clipped 0
hit      peak   -8.5 rms(active)  -23.8 len 0.10s pitch 164Hz clipped 0
win      peak   -4.7 rms(active)  -20.8 len 0.61s pitch 523Hz clipped 0
lose     peak   -7.4 rms(active)  -23.5 len 0.76s pitch 392Hz clipped 0
click    peak  -12.9 rms(active)  -23.4 len 0.02s pitch 1500Hz clipped 0
pop      peak  -10.6 rms(active)  -22.2 len 0.05s pitch 461Hz clipped 0
laser    peak  -14.6 rms(active)  -26.2 len 0.12s pitch 1481Hz clipped 0
boom     peak   -7.1 rms(active)  -19.9 len 0.34s pitch 103Hz clipped 0
powerup  peak  -14.3 rms(active)  -24.5 len 0.30s pitch 665Hz clipped 0
bounce   peak   -8.5 rms(active)  -21.9 len 0.08s pitch 213Hz clipped 0
tick     peak  -15.2 rms(active)  -26.0 len 0.02s pitch 1900Hz clipped 0
whoosh   peak  -17.7 rms(active)  -35.1 len 0.24s pitch 735Hz clipped 0
slash    peak  -11.1 rms(active)  -24.0 len 0.13s pitch 3100Hz clipped 0
clang    peak  -10.6 rms(active)  -26.2 len 0.28s pitch 1230Hz clipped 0
knock    peak   -9.8 rms(active)  -23.5 len 0.06s pitch 384Hz clipped 0
puff     peak  -11.7 rms(active)  -25.9 len 0.20s pitch 145Hz clipped 0
thud     peak   -9.9 rms(active)  -21.3 len 0.13s pitch 106Hz clipped 0
shatter  peak   -8.9 rms(active)  -24.3 len 0.19s pitch 3403Hz clipped 0
squeak   peak  -10.0 rms(active)  -24.7 len 0.07s pitch 266Hz clipped 0
music:happy      rms -19.9 peak -7.8 bright -39.2
music:adventure  rms -20.1 peak -8.2 bright -41.3
music:calm       rms -19.0 peak -10.3 bright -41.2
music:tense      rms -20.1 peak -8.0 bright -39.7
music:mystery    rms -19.0 peak -9.2 bright -46.2
music:dungeon    rms -19.3 peak -9.0 bright -49.8
music:forest     rms -18.9 peak -10.1 bright -41.7
music:orbit      rms -20.2 peak -7.7 bright -42.3
```
