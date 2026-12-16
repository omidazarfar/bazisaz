# M5: one finished game first, then games made from it

You are working in `omidazarfar/bazisaz`. Read only the top log entry of `HANDOFF.md`, the section "Real-look proof" in `PROJECT-STATE.md`, and `CLAUDE.md`. Do not read the older history.

## What the owner decided (2026-12-16)

- M4.B-Final's look is refused. His reasons: the art itself, and gameplay that is too simple.
- **The rule "no templates or starter games" is dropped.** Finished base games that agents start from are now wanted.
- He does not want more checklists, kits or infrastructure. He wants good games.

## What is already shown

Branch `claude/real-look-proof` (on top of `claude/m4b-looks-finished`, not merged) holds `examples/village-survivors.json` and its builder. It runs on this engine. Three engine gaps were closed for it: `faces`, `stands`, and `frameBy` on a paused screen. Work on this branch. Do not open a new milestone structure.

## Goal

A fresh agent starts from a finished, good-looking game, changes it into a different game, and the owner calls the result good. It must cost clearly less than starting from an empty page.

## Step 1: finish Village Survivors as the base

1. Review the three engine changes and their test (`scripts/topdown.smoke.mjs`). Correct them if needed.
2. Fix panels that drift apart on tall phones: the parts of one card or panel must keep their places without setting `anchor` on each part. Check old games before and after.
3. Make houses, ruins and big stumps solid for the hero. Enemies must not get stuck on them.
4. Give every weapon its own look, hit effect and sound. Give each boss one attack of its own that the player can see coming.
5. Replace the enlarged small sprites used as bosses. The artist's full pack (https://pixel-boy.itch.io/ninja-adventure-asset-pack, CC0) lists animated bosses, effects, sounds and music. Try to get it. If your machine cannot reach it, tell the owner in one line which file to download. Never take art from a source whose licence you have not read.
6. Play whole runs with at least three simulated players of different skill. The weakest should normally die before the last boss. The best should normally win.

**Owner gate 1.** Publish nothing without his yes. Send him one playable file and one picture, and ask one question: is this good, yes or no? If no, fix what he names. Do not start step 2 before his yes.

## Step 2: make it a base that agents change

1. One command starts a new game from it: `node scripts/game.mjs new my-game.json --from village-survivors`.
2. Move the useful parts of `examples/village-survivors/build.py` into tools an agent can call, in the CLI and in MCP:
   - a map tool: places first (square, roads, houses), then forest in what is left, with paths that join by the artist's own rules;
   - a cast tool: a whole character sheet gives a character that faces four ways, with its shadow;
   - one interface set: panels, buttons, icons and one letter, for every screen.
3. Write one page, at most 120 lines: what to change (place, hero, enemies, weapons, goal, one new rule), what to leave alone, and how to check it. An agent must be able to make a game from that page alone, without the older guides.
4. Stop falling back to `ember-dungeon`. When no art fits the subject, say so. Never dress a fishing game as a dungeon.
5. Stop showing the automatic standard as a score. It gave plain circles 8 of 9 and this game 5 of 7. Keep only checks that find a real fault. For looks, put the new game's picture beside the base game's picture and tell the agent to compare them.

## Step 3: one honest trial

One fresh agent, one run, not repeated for a better result. Task: from the base, make a game that differs in place, heroes, enemies and goal, and has at least one rule the base does not have. Not a recolour. Record tokens and calls.

Compare with what we have: 215,569 tokens and 91 calls (run B), 122,000 tokens (Tide Hopper), 72,000 tokens (plain Canvas). Report the number as it is, also if it is worse.

**Owner gate 2.** Send him that game and ask one question: is it good, yes or no?

## Rules

- Simple Finglish to the owner, short, with an example. At most one question at a time.
- `npm run build`, then the tests, before saying a thing is done. Report failures as they are.
- Simulated players show that a game works. They do not show that it is fun. Only the owner's answer does.
- No merge, no publishing and no second base game without his yes.
- At the end of a session, one short entry at the top of `HANDOFF.md`. No new report files.
