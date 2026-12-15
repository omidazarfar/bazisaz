# M4.A research note — honest scope

**No new upstream source was inspected in M4.A.** The container's GitHub scope did not allow reading Godot, Phaser, PixiJS, Excalibur, GDevelop or KAPLAY repositories, so no revision is pinned and no code or art was taken from them. The brief's "pin inspected revisions" requirement is therefore **not met** for new research; this is a limitation, not a claim.

What was used: the existing repository research (`docs/research/upstream-adoption.md`, `docs/roadmap/capability-adoption.md`) and the engine's own already-licensed stack (PixiJS renderer, Planck, Kenney CC0 library). Concepts adopted from general, public knowledge of those tools (not their code): semantic/named object templates, theme tokens, nine-slice UI panels, frame-based idle animation, layered backgrounds, sound alternatives. All M4.A art and audio is engine-authored procedural output (see ASSET-PROVENANCE.md). No Defold, GDevelop or proprietary editor material was used.

Follow-up if wanted: a dedicated research pass with the repositories attached (`add_repo`) and pinned SHAs.
