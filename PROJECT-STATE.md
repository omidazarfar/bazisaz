# Bazisaz — living project state and recovery checkpoint

Last updated: 2026-12-05
Owner: project owner; ChatGPT: architecture, planning, critical review; Claude Code: implementation and test evidence; independent game-making agents: benchmark creation. Owner makes final product and merge decisions.

## Mandatory continuity protocol
Every agent working on Bazisaz must read this file before starting. Update it at every completed increment, human evaluation, material decision, PR/merge, blocker or handoff, before ending the session. Keep it on main, coordinate concurrent edits, and preserve the decision history. Record exact commit/PR links, evidence, unverified claims, owner scores verbatim, next action and acceptance gate. Never infer approval from a score or claim a merge/test without verification. If a chat is lost, start here, then read the linked milestone and current PR. This file is a checkpoint, not a substitute for detailed milestone reports.

## Product north star
Agent-first, declarative 2D game engine for genuinely engaging, polished, publishable games. Agents create game JSON (scenes, objects, behaviors, rules) through official MCP/CLI, validate, play adaptively, inspect observations, iterate and export. Improve general reusable engine capabilities, not one benchmark via bespoke hacks. Human enjoyment is distinct from automated validity and creative realization.

## Workflow and guardrails
Independent game experiment → human playtest → classify root causes (engine, assets, documentation, tooling, design, environment) → scoped increment → tests and comparison builds → owner review → merge only with owner approval. Preserve historical builds and backwards compatibility; make professional defaults visible and overridable; distinguish measured evidence from subjective or device-unverified claims. Do not silently advance stages.

## Repositories and sources
- Engine: https://github.com/omidazarfar/bazisaz
- Playtests: https://github.com/omidazarfar/bazisaz-playtests
- Agent guide: AGENTS-GAMES.md; docs/agents/; HANDOFF.md
- Milestone 1: docs/milestones/good-by-default.md
- Milestone 2: docs/milestones/professional-gameplay.md (currently in engine PR #4)
- Independent experiment: https://github.com/omidazarfar/bazisaz-playtests/blob/main/blinkstrike/docs/08-ENGINE-EVALUATION.md

## Roadmap and evidence
- Phase 0 persistent agent playtesting: engine PR #2, completed.
- Milestone 1 Good by Default: engine PR #3, completed. Controller profiles, feedback, interactions, assets, diagnostics, verified exports.
- Human scores (distinct games/builds): Needle Run 3/100; improved Needle Run 13.5/100; BLINKSTRIKE 48/100. Original BLINKSTRIKE and engine-A audio both 0/10.
- Milestone 2 Professional Gameplay Experience:
  - A Audio foundations: implemented.
  - A2 Audio content/design: implemented; current human evaluation gate. Three profiles: retro-arcade, neon-arcade, minimal-electronic. Curated CC0 effects/music, sound discovery, signal measurements, redesigned BLINKSTRIKE audio.
  - B Encounters: spawn constraints, group caps, spread, attack slots, telegraphs.
  - C Onboarding: declarative tutorial.
  - D Visuals: streaks, afterimages, slash/impact, abstract assets.
  - E Touch and lab: aim assist, swept collision, pointer inputs, state observations and diagnostics.
  - F Diagnostics and demonstrations: authoring helpers and controlled comparison.
  - B–F not started as of last documented milestone.

## Current checkpoint
- Playtests PR #4: https://github.com/omidazarfar/bazisaz-playtests/pull/4 — verified merged.
- Engine PR #4: https://github.com/omidazarfar/bazisaz/pull/4 — verified open/unmerged at checkpoint; head adc023fcb6e0161638ee272829492aada993b622. Owner reports having asked Claude Code to merge; verify resulting status before treating as merged. No merge performed by ChatGPT.
- Owner reports playing the new game; ratings pending.
- Audition: https://omidazarfar.github.io/bazisaz-playtests/audio-audition/
- Redesigned game: https://omidazarfar.github.io/bazisaz-playtests/blinkstrike-audio-designed/
- Audio target: human score >=5/10; device/listening quality not established by signal tests.
- Next: collect human scores and comments for redesigned BLINKSTRIKE, profiles, individual sounds and music as applicable; record raw ratings here or in a linked evaluation report; analyze weaknesses, verify engine PR status and decide whether A2 needs another correction or can proceed to B. Merge alone does not establish human acceptance.
- Chat context recovered from repository docs and PRs, not the lost conversation. Full independent source audit/test run not yet performed.

## Decision log
- 2026-12-05: Owner confirmed reconstructed project direction and requested a durable, mandatory per-stage checkpoint to survive chat loss. Created this file. Owner reported asking Claude Code to merge and playing the new build; evaluation pending.

## Required update template
Date / increment / status:
Owner decision and scores:
Changes and rationale:
PRs and exact commit IDs:
Tests and evidence (including failures/skips):
Unverified areas and blockers:
Next action and acceptance gate:
