# Original visual assets, compact workflow

Before drawing, choose one identity: player silhouette, threat silhouette, background rhythm, 2–12 colors, readable type/UI and restrained animation. Preserve a brief's important cues (e.g. pull strength). Use existing image/text/rect visuals, layers, skies, tilemaps, animation and D feedback first. No new renderer or gameplay JavaScript.

1. `library {search:"..."}` / `use_picture` for suitable existing stock. For original identity use `author_art_pack`; all1–16 entries are validated before any project change, one undo. Configure reusable shapes/palette; do not generate hundreds of generic images.
2. `inspect_assets {ids:["pilot"],fields:["metadata","palette","provenance","declared"]}` returns bounded metadata, never binary data. Default metadata/provenance/declared; hash optional. Header measurements (plus bounded image decode verification for metadata/palette requests), 32×32 sampled/quantized palette and declared descriptions/animation uses are separate. Missing IDs and malformed/unsupported/oversized media have structured errors.
3. `batch_edit` attaches returned `{kind:"image",asset:"pilot"}` to selected objects. Natural asset size is independent of the object's collider/touch/navigation size. Keep collision dimensions stable when restyling. Reuse image frames/fps/moveFrames for small animations; use same-sized frames.
4. Check, run official Lab, inspect a representative screenshot and selected state. Use existing screenshot mode at explicit frames; no need to observe every input. For before/after use the same frame/run/viewport/camera and retain state association. Do not compare screenshots from different states as a mechanical test.
5. Fix material inconsistencies once, revalidate and export officially. No automatic visual score or guaranteed fun.

## Safe original art recipe

`author_art_pack` accepts this small pack; customization changes colors, coordinates, silhouette and detail, not code:

```json
{"direction":{"identity":"Tidal lanterns","palette":["#0a1424","#68e5ed","#ffd978"],"shapes":"Faceted luminous buoys","ui":"Quiet dark panels, cyan action and gold progress","animation":"Two restrained pulse frames","exceptions":"Pink remains the damage cue"},"assets":[{"id":"pilot","author":"Project author","license":"LicenseRef-Project-Owner","usage":"Original player buoy","art":{"width":64,"height":64,"shapes":[{"kind":"ellipse","x":2,"y":2,"width":60,"height":60,"fill":{"from":"#123642","to":"#68e5ed","vertical":true}},{"kind":"polygon","points":[32,10,54,32,32,54,10,32],"fill":"#b9ffff","stroke":"#ffffff","lineWidth":2}]}}]}
```

Then `batch_edit {operations:[{op:"updateObject",scene:"level-1",id:"player",changes:{visual:{kind:"image",asset:"pilot"}}}]}`. Existing object required; a blank game instead uses addObject. This is a composable art recipe, not a whole game template.

Art canvas1–1024 integer pixels per side,1–96 shapes;4M total pixels/pack. Generated-art project caps:128 assets,16M declared pixels and16MiB of embedded source characters; reusing/replacing is preferred. Existing projects still load; this cap governs new official art operations only. Shape kinds rect/ellipse/polygon/line. Rect/ellipse use x/y/width/height (rect optional radius). Polygon/line use flat point pairs, at most64 pairs. Line requires stroke and has no fill; ellipse has no radius field. Paint is #RRGGBB or a two-color `{from,to,vertical?}` linear gradient; stroke #RRGGBB, lineWidth0.1–64, opacity0–1. No SVG, XML, scripts, event handlers, fonts, URLs, image references, arbitrary transforms or custom attributes. Unknown fields fail with a path. Explicit replace:true required to overwrite an asset; no historical export is overwritten.

## Cohesive pack patterns

- Player/enemy/collectible: shared outer rim/palette, contrasting inner silhouette. Make threats visually different; do not rely on hue alone.
- Environment: low-contrast grid/panel/ripple background as one static texture; bright gameplay objects above it. Repeat a small tile using image repeat or existing tilemap rather than many decorative entities.
- UI: existing text/panels with separate accent for progress; preserve pull/charge bars and health. Existing nine-slice images keep panel corners stable; responsive HUD coordinates and tutorial/notice reservations remain.
- Animation: author two same-sized variants and use existing frames/fps. Keep active attack warnings and collision geometry explicit; decorative art creates no damage.

## Provenance and limits

Generated PNGs retain original vector declaration, SHA256, author, explicit licence/attribution, optional sourceRevision/usage/modifiedFrom. CC0 or CC-BY applies only if the author may grant it; CC-BY requires attribution. Project-owner rights do not mean public-domain art. Verification checks the PNG hash and regenerates its declaration; it verifies consistency, not legal ownership or that a user-supplied shape was never copied. Canvas PNG serialization can differ across browser versions; preserve engine/browser provenance and regenerate through the official tool when necessary, never silently bless changed pixels.

New human image/sound/atlas/tile imports record sourceInfo; unknown licences stay unknown. Legacy assets stay compatible; unknown provenance is never automatically approved. Original art is accepted by restricted validation only when its proof verifies. Root MIT/Apache licences do not clear assets/models/demo characters; external generation/provider calls need separate authorization. Never put credentials into declarations.

Inspection uses approved project asset IDs, not paths; no filesystem/network/browser API is exposed. Embedded PNG/JPEG/GIF/WebP/uncompressed24–32bit BMP and WAV headers are supported; MP3/Ogg signatures return unknown duration/channels/rate.4MiB input,4096 side/4M pixels,1–16 IDs,≤24KiB UTF-8 output. Sampled transparency is not a full-image alpha guarantee; frame/loop/usage is declared metadata, not media-frame decoding. No giant decode occurs before dimensions are checked. Small palette bitmaps close after use. Unsupported SVG/audio/media remains explicitly unsupported, not guessed.

CLI equivalents: `node scripts/game.mjs art game.json pack.json`, `assets game.json --ids pilot --fields metadata,palette,provenance`. Editor: object library → «بستهٔ هنر برداری امن (JSON)». Imported pack assets are available in the existing image pickers and game-assets panel. Complete direction metadata is optional/advisory, exceptions intentional, palette deviation never a validation error.

Focused notes via check_game structured: quality.visual-asset-inspection, quality.visual-asset-rights, quality.visual-animation-size, quality.visual-tiny-ui, quality.visual-outside-design. These declaration heuristics ask for inspection; they do not prove unreadability, beauty, offscreen state under every camera or enjoyment. Missing images and unsafe vector declarations remain deterministic validation errors.
