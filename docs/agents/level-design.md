# Level design: principles for a level worth playing

Read this before building levels. It is about the player's experience, not about the tools. Each principle says what
to check in the playtest lab.

1. **Show the goal before it can be reached.** A door, a flag, a key on a ledge: seen first, reached later. Check: the
   first observation of the level shows the goal or the way to it.
2. **One new idea at a time.** Introduce it safely (a gap over ground before a gap over spikes), then test it, then
   combine it with an earlier one. A second level should add an idea, not only more of the same.
3. **Use things where they stand.** Doors, levers, chests and signs are `interactable`; never a far "activate"
   button. The thing must look like what it is (library search "gate", "lever") and visibly change state.
4. **Every action answers.** Jumps, landings, pickups, hits, doors and wins answer with `meta.feedback` and the
   `feedback` action. Check `feedback.recent` in observations.
5. **Fair challenge.** Measure the controller first (jump height and length in the lab), then size gaps to about
   70–85% of the measured jump. Hazards are visible and readable before they matter. Failure costs little: restart
   the scene or respawn at a checkpoint.
6. **Rhythm.** Alternate tension and rest: a hard jump, then a safe stretch with a reward.
7. **Guide with the level, not with text.** Coins along the path, a lit goal, the camera looking ahead
   (`lookAhead`). A one-line caption is fine; a paragraph is not.
8. **Readable at phone size.** Text 24 px or more at the design size, important things not under the on-screen
   buttons, and `layout: "phone-landscape"`/`"phone-portrait"` playtests.
9. **Keyboard and touch.** Arrows/Space to move, E/Enter to use, `key` on every on-screen button.
10. **An ending.** A win screen or a next level, and a way to play again.

`check_game` gives quality notes for several of these (stiff movement, silent moments, a far door button, a door
drawn as a shape, one level, no ending), each with its confidence. They are hints, not a score: only a person
playing can say whether it is fun.
