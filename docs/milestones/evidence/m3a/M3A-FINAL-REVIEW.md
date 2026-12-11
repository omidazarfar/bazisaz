# M3.A-Final — focused review of the two technical findings

Scope: only the two concerns from the independent M3.A review (PROJECT-STATE, entry 66b05c5). Human M3.A acceptance
(b5e5360) is complete and unchanged. No gameplay, graphics, published build or M3.B work was touched.

Base: last reviewed head 522a339233471feb0d00b4ce9412e7ff53d47c0d (last fully tested source 20fa45d). Fix commits:
da7bd62 (source), 50175bc (tests and CI matrix), then main merged in (08e00db, PROJECT-STATE only). Raw outputs:
[final-reproduction.txt](final-reproduction.txt). Exact tested source, CI run and job counts: see "CI" at the end.

| Finding | Classification |
|---|---|
| 1. Aggregate original-art budget only in `authorArtPack` | **Confirmed defect**, fixed |
| 2. `readImage` without post-decode dimension check | **Confirmed defect** (real Chromium reproduction), fixed; same gap found and fixed in atlas sheet and Tiled tileset import |
| Browser-dependent byte-exact raster proof; legacy trimmed-stock naming | Intentional documented limitations, unchanged |
| Post-decode checks cannot undo a decoder allocation | Intentional documented limitation (new, stated in the guide) |

## Finding 1 — aggregate original-art limits

1. **Reproduction (522a339, official tools, headless Chromium).** Directly written projects of clones of one valid
   proof: 129 assets of 1×1, and 17 assets of 1024×1024 (17,825,792 pixels). Strict `check` reported 0 problems,
   restricted provenance refused 0, the official web exporter exported both. Only `authorArtPack` refused one more.
2. **Root cause.** The 128 / 16,777,216-pixel / 16 MiB budget was coded inline inside `authorArtPack`.
   `validateProject` (used by runtime start, `check`, restricted check, MCP `export_web`, batch) only checked each proof
   on its own; `provenance()` and `agentApi.web` checked nothing aggregate.
3. **Correction.** One shared helper in `src/format/art.ts`: `originalArtUsage(assets, skip?)` (plain arithmetic: count
   of `type:image` with `provenance.method:'vector-v1'`, sum of declared proof width×height with each side clamped to
   1025, sum of `src` length; malformed entries never throw) and `artBudgetProblems(usage)` (code `asset.project-limit`,
   message with the observed total and the maximum, suggestion with the repair). Applied by:
   - `validateProject` → runtime `assertPlayable`, `check`/`game.mjs check` (strict and restricted), MCP `check_game`
     and `export_web`, batch and diagnostics;
   - `authorArtPack` (replaced ids skipped, request added, before rasterizing; source re-checked after each raster);
   - `agentApi.web` (official exporter, before encoding);
   - `provenance()`: an over-budget project gets every proof refused as `foreign` with the reason, **without
     re-rasterizing** (17-megapixel project: 66 ms).
   Not counted: stock library / Kenney pictures, editor/atlas/tile imports (`sourceInfo`), sounds, unproved images.
   Unrestricted human editing is unchanged except that the editor's player refuses an over-budget project at start,
   as it already did for an invalid single proof. The editor's own export dialog still does not pre-validate (existing
   behaviour for all problems); its player refuses the same project with the same message.
4. **Regression assertions.** `m3-final-unit.smoke.mjs` (arithmetic, mocked fixtures, one shared 1 MiB string):
   127/128/129 assets; 15+1023-row / exactly 16 / 16+1 megapixels; 16 MiB −1 / exactly / +1 characters; three-limit
   message shape; 300 imports + stock + sound + other-method provenance count 0; malformed declarations (null, string,
   missing art, NaN/∞/negative/string/1e12 sides, non-string src); replacement skip; `validateProject` exact text at 129
   and none at 128. `m3-final.smoke.mjs` (official tools; only two seeds rasterized): direct JSON at/over count and
   pixels through `check`, restricted provenance (no re-raster) and `web`; four packs of 4×1024² reaching the budget
   and a fifth refused; replacement equal, reducing, insufficient (still 16,777,217) and repairing; malformed existing
   proof named by `check` and blocking authoring; restricted CLI exit 0/1 and restricted MCP `check_game`/`export_web`;
   `examples/` games unchanged.
5. **Actual results.** Both suites passed locally on da7bd62+50175bc. After the fix the reproduction gives: 128 →
   check 0, exported; 129 → check 1, exporter refused; 16 megapixels → check 0, exported; 17 → check 1, refused.
6. **Remaining limitations.** The budget counts declared proof pixels, not decoded raster memory (decoded size equals
   declared size for valid proofs, which per-proof validation and restricted verification enforce). `src` length is
   counted in UTF-16 characters, as before. A human can still hand-write an over-budget project; it is refused at
   check/start/export, not prevented from being saved.
7. **Compatibility.** All 31 Bazisaz project/game JSON files published in bazisaz-playtests main (148df9f) were
   checked with the fixed engine: 0 problems each; the largest original-art use is Petal Afterglow (5 assets, 758,016
   pixels, 70,682 characters), Pulse Harbor visual 4 / 181,536 / 49,284; BLINKSTRIKE, Needle Run, Wispherd stock/legacy
   pictures count 0. The existing `m3-assets` cap assertion is unchanged and passes.
8. **Source revision.** da7bd62 (fix), tests 50175bc; final tested source in "CI".
9. **CI.** See below.
10. **Published builds.** Representative. Their player bytes are unchanged (no re-export); the new check returns no
    problem for any of them, and no rendering or gameplay code changed.

## Finding 2 — decoded image dimensions

1. **Reproduction (522a339, real Chromium, not a mock).** A valid GIF whose logical-screen header says 16×16 with a
   frame of 5000×10 decodes in Chromium to **5000×16**; a 2100×2100 frame decodes to 2100×2100 (4,410,000 > 4,194,304
   pixels); header 4000×1000 with frame 4096×1100 decodes to 4096×1100. The editor's `readImage()` (bundled from
   source, run in a page) accepted all of them (resized to 512 on the long side). The bitmap was closed in every case
   (the earlier close fix holds). `inspectAssets` already rejected such bitmaps after decoding.
2. **Root cause.** `readImage` trusted `headerMetadata()` and never compared it with the decoder's own size. The
   atlas sheet (`cutAtlas`) and Tiled tileset (`cutTile`) imports decode with `new Image().decode()` after the same
   header-only check and had the same gap.
3. **Correction.** `checkDecoded(width, height, header?)` in `assetIntelligence.ts`: finite positive whole sides,
   ≤ 4096 per side, ≤ 4,194,304 pixels, and equal to the header either way round (EXIF orientation may swap). Called
   by `readImage` immediately after `createImageBitmap` inside the existing `try/finally { bitmap.close() }`; by
   `inspectAssets` (replacing its inline check, adding header agreement); by `importAtlas` → `cutAtlas` (only when an
   imported sheet's header is passed; the built-in Kenney sheets path is unchanged); by `cutTile`. Pre-decode checks
   (4 MiB file, header parse, header limits, MIME/signature) are unchanged and still run first.
4. **Regression assertions.** `m3-final-unit.smoke.mjs` with a **test-double decoder** (control flow, not a browser
   exploit): accepted; orientation swap accepted; decoded 5000×16, 2100×2100 and header/decoder mismatch refused;
   0, NaN, ∞, negative and fractional sides refused; oversized header refused before decoding (0 bitmaps); decoder
   failure (0 bitmaps, 0 closes); closed == created on every path. `m3-final.smoke.mjs` with the **real Chromium
   decoder**: PNG 30×12, JPEG 40×20, JPEG with EXIF orientation 6 (decodes 20×40, accepted), WebP 24×10, 32-bit BMP 2×2,
   GIF 16×16 accepted; 3-frame animated GIF accepted as one 16×16 still; GIFs decoding to 5000×16, 2100×2100 and 40×40
   refused; truncated PNG refused with no bitmap; every created bitmap closed; editor `importAtlas` and `importTiled`
   with a GIF that decodes larger than its header refused, matching ones imported. Existing atlas/Tiled fixtures run
   in `art.smoke`; BMP header acceptance in `m3-assets-unit`.
5. **Actual results.** Passed locally (see "CI" for the standard run).
6. **Remaining limitations.** A post-decode check cannot prevent the memory the browser decoder already used: a
   4 MiB GIF can still make Chromium allocate a large bitmap briefly before it is refused and closed. Pre-decode
   checks remain the first line; browsers' own decoder limits are not ours to set. `new Image()` used by atlas/Tiled
   cannot be closed explicitly; it is released by garbage collection. Animated GIF is flattened to its first frame
   (tested); animated WebP/APNG are expected to behave alike in `createImageBitmap` but are untested. No animated
   decoder was added. `headerMetadata` still reads only the first JPEG SOF and the GIF logical screen; disagreement is
   now caught after decoding instead.
7. **Compatibility.** PNG/JPEG/WebP/GIF/uncompressed BMP imports keep working (tested in Chromium); EXIF-rotated
   JPEGs are accepted. A file whose decoded size differs from its own header (malformed GIF frames, mostly) is now
   refused with "Header says … but the decoder produced …; re-save it as PNG". Stored projects are not re-decoded, so
   no existing game changes.
8. **Source revision.** da7bd62, tests 50175bc.
9. **CI.** See below.
10. **Published builds.** Representative: import-time code only; published games contain no imported pictures
    (original art or stock), no re-export made.

## Not done, by design

No new game, independent agent, graphics redesign, re-export, long soak, F benchmark, Pulse Harbor comparison
re-run beyond the standard `m3-pulse` suite, upstream research, M3.B–F or Audio A3. No merge.

## M3.B findings preserved (not implemented)

Owner: Pulse Harbor visual edition 42/55 on Galaxy S23 Ultra (overall graphics 4, identity 4, characters/environment 4,
UI/typography 3, colour/composition 4, animation/VFX 3, readability 4, pull clarity 4, control 4, smoothness 5,
enjoyment 3); better than the previous Bazisaz version, about on par with the Canvas/Phaser games. Petal Afterglow:
"too simple and boring" despite acceptable graphics; no numerical rating is assigned to it. Functional completion and
acceptable graphics do not establish enjoyment. Future M3.B (Agent Authoring and Game Design Intelligence): core loops,
meaningful decisions, depth without needless complexity, challenge variety, progression, difficulty curves, pacing,
genre skills, reusable mechanic combinations, OpenGame-inspired Template/Debug Skills, Ludra-inspired design guidance,
verified repair knowledge, efficient tool selection and context loading, enjoyment rated separately. Future
five-method benchmark (Canvas/JS, Phaser, Ludra, OpenGame, Bazisaz) retained; no economic advantage established.

## States

Implemented and locally tested: both fixes. Standard CI: see below. Independently reviewed: **not yet** (these fixes).
Human validated: M3.A visuals (b5e5360); these fixes need none (no visible or mechanical change). Merged: **no**.

## CI

Final tested source **98230b7d679fb9a85474bf2959fd65e4ebe93167** (fix da7bd62, tests 50175bc, main merge 08e00db,
docs 98230b7): standard workflow https://github.com/omidazarfar/bazisaz/actions/runs/48814874295 completed
**success**: 55 successful jobs (53 test suites including the new `m3-final-unit` and `m3-final`, plus scope and
build), 0 failed, 0 cancelled, 2 expected dispatch-only skips (`plan`, `bot`). Later commits touch only this report and
other Markdown; verify with `git diff --name-only 98230b7 HEAD`.

Local runs (container, headless Chromium): m3-assets-unit, m3-final-unit, m3-import, m3-visual-unit, m3-assets,
m3-authoring, m3-final, m3-pulse, assets (16/16), mcp (96/96), agent (16/16) passed. `art.smoke` failed one check,
"entrances: a pop waits its delay…" (56/57), twice locally; the unchanged base 522a339 fails the same check in the same
container, and `art.smoke` passed in the CI run above, so it is a local timing issue, not caused by these changes.
