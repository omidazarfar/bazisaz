# M4.A.0 root-cause audit — why the M3.F Bazisaz game looked primitive

Evidence base: the frozen candidate `docs/milestones/evidence/m3f/raw/candidates/bazisaz.json` (verified: boat = `rect` 90×150 `#ffcf33` radius 30, `assets` = `{}`, sounds = click/jump/hit/coin) and the repository as it stood before M4.A. The agent's transcript was not inspected, so *why the agent chose a rect* is a hypothesis.

| # | Finding | Status |
|---|---|---|
| 1 | The only stock pictures were Kenney platformer characters/tiles and UI. No boat, vehicle, water or river art. A boat game had nothing to pick. | Supported (library search) |
| 2 | The only way to get custom art was `author_art_pack` with hand-written vector shape JSON (≤96 shapes per asset). Expensive in tokens and artistic skill; a cheap model reasonably skips it. | Supported (format/art.ts, guides) |
| 3 | `quick-start` and the genre guides treated art as polish after gameplay, and pointed away from it; the prototype look was the default result. | Supported (docs read) |
| 4 | Only 3 audio profiles existed, all arcade/electronic; builtin sounds were generic. Games therefore share one sound identity. | Supported (audio-profiles.json) |
| 5 | No concept of a game-wide visual direction: colours, outline, font, UI and effects were chosen per object. | Supported |
| 6 | No automatic signal told the agent a plain rectangle stood in for a boat. | Supported (no such diagnostic existed) |
| 7 | The agent chose a rect because the cheapest valid path was a rect. | Hypothesis |
| 8 | Weak models may under-use docs that are long or late in the loop. | Hypothesis; reinforced (not proven) by the M4.A trial |

Consequence for design: a one-call path (`apply_presentation`) that maps *intent* (identity names) to drawn art, theme, audio profile and animation; selection of defaults without artistic reasoning; advisory diagnostics. Existing systems extended, not duplicated: the vector-v1 art pipeline, `authorArtPack`, audio profiles, image `frames`.
