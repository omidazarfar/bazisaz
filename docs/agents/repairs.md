# Known repairs (verified repair knowledge)

`known_repairs` (CLI `game.mjs repairs`) returns at most 5 verified repairs for a problem. Best query: paste one
`check_game` line as `message`; also `diagnostic` (a structured code), `field` (a declaration path), `block`,
`symptom` words or `id` (+ `expand:true` for the whole record). `check_game` names matching repairs when the game
cannot run. Each result says why it may apply, its preconditions, the official change (scene/rule/object ids filled
from your message) and how to verify. Nothing is applied for you.

Statuses: **verified** (reproduced, repaired with an official operation, the specific failure passes and the project
validates; checked by `scripts/m3b-repairs.smoke.mjs` on every CI run), **experimental**, **proposed** (an agent's
suggestion, unverified), **deprecated** (fixed in the engine; kept so old reports make sense), **incompatible**.
Only verified and experimental records are returned unless `includeInactive:true`; records for another project
format version are left out. A verified repair holds within its preconditions, not everywhere.

Proposing: `known_repairs {propose:{id, title, signature:{pattern, symptoms}, declaration, rootCause, failing, repair:
{tool, operations}, expected, source}}` stores it as proposed in `REPAIR-PROPOSALS.repairs` in the games folder (at
most 32). Promotion is reviewed: a person adds the record to docs/agents/repairs.json with a failing fixture in the
test that must reproduce and then pass. Fewer errors is never verification. Records hold data only: no code, URLs or
permissions.
