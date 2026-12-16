# M4.B — a game looks finished without the agent asking for it (STATUS)

Branch `claude/m4b-looks-finished` (from main 0a77f76). **Stopped at Gate 1** (owner decision). Gate 2 (one independent run) is NOT started and needs the owner's yes.
States: implemented + focus-tested; not independently reviewed; no human acceptance; not merged.

## M4.B-Final (2026-12-16) — real art kits, roles, check picture. GATE ANSWERED: NO («واقعا نه، نیست»); Gate 2 not run
States: implemented + focus-tested locally; not independently reviewed; no human acceptance; not merged; the independent run (Gate 2) is NOT started.
- **Art**: three complete pixel kits cut from CC0 art by Pixel-boy (`sparklinlabs/superpowers-asset-packs` e8674a0): ember-dungeon, green-village, pixel-space (`assets/kits/`, 124 files, each kit < 400 KB: ember 216 KB, green 216 KB, space 160 KB on disk). Credits + sha256 in `CREDITS.md`, `assets/kits/SHA256SUMS.txt`; other sources only listed in `docs/roadmap/art-sources.md`.
- **Roles**: `{"visual":{"role":"enemy.fast"}}` becomes an image visual on load/save in CLI and MCP; unknown role = error with the valid list. `new` picks a kit from a short description and prints name, roles, example (<= 15 lines). `dress` is kit-based (`--drawn` keeps the old look). Kit pictures pass restricted-mode provenance only when byte-identical to the shipped file.
- **Check**: `check` saves `<game>-check.png` (every scene, tall phone), prints its path and asks the agent to look; names every gameplay object that is still a plain shape with the exact role. Recipes use roles (test fails otherwise). One-page start `docs/agents/quick-start.md` (4.5 KB; AGENTS-GAMES.md is reference).
- **Export policy**: auto-dress only when no kit, no art direction, no deliberate style (`meta.style/vfx`), no sky/weather/vignette/bloom/darkness/look, no pictures, no assets. Still Line, d/independent-agent and pulse-harbor-baseline are left alone with one line; Ash Arena is dressed. (`server/dresspolicy.mjs`, test in m4b-kits.)
- **Same seed**: Ash Arena original vs ember-dungeon and vs pixel-space: rules, objects (apart from visual/visible/z), prefabs, variables identical; 2400 frames, 64 inputs, positions/health/waves/outcomes identical at 40 samples (`same-seed-ash-ember.json`, `same-seed-ash-space.json`).
- **Pictures** (360x640, 390x844, 412x880; `screenshots/final/`): Ash Arena in ember-dungeon and pixel-space, Berry Patch (made with roles) in green-village.
- **Size per exported game**: Ash Arena plain 2,046,901 B zip; ember-dungeon 2,393,817 (+347 KB); pixel-space 2,368,537 (+322 KB); one kit-dressed small game about 2.07 MB.
- **Still wrong (honest)**: heroes and enemies are small on a phone (grow helps a little); ground props can clutter; green-village pickup looks like an orange box, not a berry; upgrade cards in the runtime level-up screen got no icons (their text is filled at runtime; not touched, to keep rules identical); no measurement on a real phone; the kit audio profile is applied but not listened to; only three kits and no platformer kit.
- **CI**: run 49781292736 on ae2cf75 (workflow_dispatch, bots none): success (first run 49775937223 on aed4714 failed one job, agent.smoke, fixed: check ignored spawners; wording test).
- **CI (standard added)**: run 49807471198 on 23e7148: success.
- **Not done / limits**: Bazisaz is still NOT cheaper than plain Canvas/Phaser (Run B 215,569 tokens, 91 calls, 1,486 s; Gate 2 not run). Owner has not said the look is good enough.

## The five facts from the brief, and what was done
| # | Fact | Fix | Test |
|---|------|-----|------|
| 1 | inspect said `car` for cards, `rock` for all enemies, missed `swarmer` | one casting function `src/format/presentation/cast.ts` (controls/behaviours/rules/health/size/speed first, names as whole words with plurals second); inspect, suggest and dress all use it; unsure objects are listed in `leftAlone` | m4b-dress (cards, 4 enemy pictures, unsure list) |
| 2 | `present --suggest` ignored plurals / ordinary words | stemming + stop words in `server/presentation.mjs` | m4b-dress suggest group |
| 3 | darkened label kept the author's dark outline | step 4b replaces an outline with contrast < 2 | m4b-dress: 43 outlined texts contrast ≥ 2 |
| 4 | no top-down look | `arena` environment (ash ground, stone-rimmed disc, ember cracks), `ash` palette, identities ranger/grunt/swarmer/brute/spitter/shot/icon, panel variant `dark`; `ImageVisual.grow` (picture-only enlargement, hitbox untouched) | m4b-dress, m4a-variants (41 identities) |
| 5 | Lab drops taps silently | `advance` returns `taps[]` receipts (accepted / ignored + why / hit nothing + nearest tappable in view coords); input handling untouched | m4b-dress Lab group on the real player |

## New commands
`node scripts/game.mjs dress game.json [--out f] [--dry-run] [--theme t] [--palette p] [--seed n]`, MCP `dress_game`. Reply on Ash Arena: 748 bytes. Second run → `dressed:false`. `abstract` untouched. Export via CLI/MCP dresses a copy when every gameplay object is a plain shape (one stderr line, original untouched, `--plain` off, not for `--recording`).

## Checks
- Ash Arena mechanics proof (`scripts/m4b-dress-proof.mjs`, raw/ash-proof.json): static — all rules, prefabs, variables, objects identical apart from `visual`/`visible` (floor, ring and 3 backgrounds hidden; 13 env objects added per scene); dynamic — seed 42, 2400 frames, 64 real taps, 40 samples: scene, variables and the positions of player/enemies/shots identical at every sample, 0 errors. The run only reached start→arena (wave 2), not win; win/lose logic is covered by the static identity of the rules.
- Survey: `dress` run on 6 saved games, screenshots 390x844 and 412x880 (montages in screenshots/survey). last-lamp: already dressed → `dressed:false` (correct).
- Focused suites: m4b-dress 7/7, m4a-presentation, m4a-variants, m4a-final, m3b-design, learning, e-playtest, playtest, web, mcp 96/96 passed locally.

## What still looks wrong (honest list)
- Ash Arena: ground is murky grey-brown, the arena is flat; enemies and the hero are still small on a phone (picture grow helps a little); no icons on upgrade cards (card texts are filled by a rule at runtime, so there is no static card to put an icon on); dressed cards lose the author's gold border and look plainer; "WAVE" HUD unchanged; on the upgrade screen the arena shows through and an enemy can overlap the heading.
- The start screen of Ash Arena has the arena ring behind the title text (busy).
- Survey: dress over-dresses games that already had their own look (night-survivors gets an ash arena and hidden sky; star-catch and needle-run switch to neon-grid and change fonts/colours). Needle-run (landscape) and night-survivors (4000x4000 world) were not examined closely. night-survivors: `pivot` was cast as a star. deep-lantern: walls and seabed left alone, so only 3 groups changed.
- No measurement of runtime cost on a phone.

## Second look (CC0 top-down art): NOT done
kenney.nl answered HTTP 403 from the site itself (not the proxy); not worked around. OpenGameArt was reachable: "Top down simple monsters" (monsters_2.zip, 615,197 B, CC0) and "Top down shooter character" (TopDownShooter.zip, 132,745 B, CC0) were downloaded and viewed only. The monsters are bright cartoon faces and the character is a head-on 600 px drawing with two pistols; they do not fit an ash/ember look without recolouring, and nothing was added to the repo, so `CREDITS.md` is unchanged. Added download size: 0.

## Next
1. Owner looks at `screenshots/ash-arena/` and answers QUESTIONS-FOR-OWNER.md (which look, good enough?, publish a playable version?).
2. Only on his yes: Gate 2 — one independent run of brief B3, prompt without any look tool, compare with Run B (215,569 tokens, 91 calls, 1,486 s, no Lab win/loss).

## CI receipts
- Run 49588994869 (dispatch with `inputs.ref` set = bots only, suites skipped; not a full CI): `bot (tower-levels)` and `bot (physics)` failed. Locally the same bot also loses `tower-levels` on main 0a77f76 (twice), so not caused by M4.B; cause not found. physics passed locally.
- Run 49594499588 on f514779 (suites, bots off): 80 success, 2 skipped, 1 failure = `catalogue.smoke` — a real defect of mine: `docs/agents/catalogue.{md,json}` not regenerated after adding `grow`/arena. Fixed by `npm run catalogue`; catalogue.smoke 37/37 locally. A new full run is needed on the fixed commit (recorded below when done).
- Run 49600096402 on 078a31b (suites, bots off): conclusion success; 81 jobs success, 2 expected skips, 0 failed. Bots (tower-levels, physics) were not part of this run; their earlier failures remain unexplained (see above).
