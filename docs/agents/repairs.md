# Known repairs (verified repair knowledge)

`known_repairs` (CLI `game.mjs repairs`) returns at most 5 verified repairs for a problem. Best query: paste one
`check_game` line as `message`; also `diagnostic` (a structured code), `field` (a declaration path), `block`,
`symptom` words or `id` (+ `expand:true` for the whole record). `check_game` names matching repairs when the game
cannot run. Each result says why it may apply, its preconditions, the official change (scene/rule/object ids filled
from your message) and how to verify. Nothing is applied for you.

Statuses: **verified** (reproduced, repaired with an official operation, the specific failure passes and the project
validates; checked by `scripts/m3b-repairs.smoke.mjs` on every CI run), **experimental**, **proposed** (an agent's
suggestion, unverified), **deprecated** (fixed in the engine; kept so old reports make sense), **incompatible**.
Normal results are only **applicable** records: verified or experimental, and not for another project format version
(the open game's or the file's version is used; with none, `compatibility:"unknown"`). `includeInactive:true` adds
deprecated/proposed records, labelled `applicable:false`, but never another version; `history:true` (CLI `--history`)
also shows records for another version, labelled `incompatible`, for inspection only. Every verified record says its
`scope`: **validation** (the specific problem is gone and the project validates; how it then plays is not asserted:
check that in the Lab) or **behaviour** (a Lab assertion also passed). A verified repair holds within its
preconditions, not everywhere. A signature matches by its pattern; one without a pattern matches only a structured
error whose code and block are both listed, never plain text.

Proposing: `known_repairs {propose:{id, title, signature:{pattern, symptoms}, declaration, rootCause, failing, repair:
{tool, operations}, expected, source}}` stores it as proposed in `REPAIR-PROPOSALS.repairs` in the games folder (at
most 32). Promotion is reviewed: a person adds the record to docs/agents/repairs.json with a failing fixture in the
test that must reproduce and then pass. Fewer errors is never verification. Records hold data only: no code, URLs or
permissions.
