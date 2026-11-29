# Bazisaz for AI agents

Material for an AI agent that makes games with Bazisaz without reading the engine code.

- **`catalogue.md`**: every block a game is made of — triggers, conditions, actions, behaviors, visuals and
  amounts — each with its purpose, its fields (type, allowed values, editor range, value when absent, which are
  required), one small JSON example and related blocks; and the parts of a project (scenes, objects, prefabs,
  values, rules, screens, groups) in short.
- **`catalogue.json`**: the same, for tools.

Both are made from the engine code by `npm run catalogue` (scripts/catalogue.mjs): a block's purpose is the note on
its type in `src/format/types.ts` or its block file, its example its `@example` (or what the editor starts it with),
its fields the type's members joined with the editor's fields. Do not edit them by hand; `npm test`
(scripts/catalogue.smoke.mjs) fails when they are out of date, when a block has no purpose or example, or when an
example does not pass the checks.

How to make a game, step by step: `AGENTS-GAMES.md` at the top of the engine folder.
