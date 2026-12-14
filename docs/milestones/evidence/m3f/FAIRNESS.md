# Fairness and known threats

Equalized: model and settings (same Agent tool), brief text, 15-minute limit, empty start directory, no web assets, equivalent Chromium available for self-testing, same delivery format requirement.

Not equalized / known threats (recorded, not hidden):
1. Shared container. Fresh agents run in the same machine as the repository; isolation of Canvas/Phaser agents from Bazisaz source is by instruction and working directory only, **not enforced by sandbox**. Inverse: the Bazisaz agent is told not to read engine source; compliance is checked from its tool transcript where available.
2. Time budget is instructed, not enforced by a hard kill; durations are measured by the supervisor from timestamps.
3. Token usage is the platform total only; no cost. Methods are not comparable on cost.
4. n = 1 per method on one brief: no statistical claim, no winner.
5. Evaluator and supervisor know which method is which; the owner's ratings use anonymous labels, seeded order, and a clue scan (`disclosureClues`) — unavoidable clues are recorded (e.g. Phaser's runtime file name, Bazisaz's export boilerplate).
6. Supervisor interventions are logged in the trial's `behavior.humanInterventions`.
7. Bazisaz-specific tools (Lab, design review) are *available* to its agent and counted as method capabilities, not extra quality points.
