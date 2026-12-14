# M4.A architecture
- `src/format/presentation/`: `identities.ts` (34 role-tagged part generators), `themes.ts` (4 StyleKits + palettes), `compile.ts` (parts→vector-v1 art, animation poses), `environments.ts` (5 backdrop kinds), `catalogue.ts`.
- `src/editor/presentation.ts` `applyPresentation` (atomic, dry-run, idempotent, never touches x/y/size/hitbox/behaviours/rules); `environment.ts` `composeEnvironment`; `presentationReview.ts` `inspectPresentation`.
- Reuses `authorArtPack` (budgets, content addressing). Idle animation = image `frames` (no x/y offsets, so collisions stay put); `ImageVisual.calm` shows frame 0 under reduced motion.
- Audio: sound alternatives `"a|b|c"` per event (cosmetic randomness, never same twice in a row), 16 builtin sounds, 5 profiles.
- Entry points: MCP `suggest_visuals`, `preview_theme`, `apply_presentation`, `compose_environment`, `inspect_presentation`; CLI `present`, `environment`, `inspect-presentation`; AgentApi `applyPresentation`, `composeEnvironment`, `inspectPresentation`. Guide: `docs/agents/presentation.md`; generated catalogue `docs/agents/presentation.json`.
- Unused cost: a game that never calls these carries no new assets; the runtime change is two branches (alternatives, `calm`).
