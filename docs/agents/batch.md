# Atomic incremental edits

MCP:`batch_edit {operations:[...],dryRun:true}`. CLI:`node scripts/game.mjs batch game.json operations.json --dry-run`; omit dry run to save, or use `--out new.json`. Both call the same AgentApi.batch implementation. Existing individual/bulk editing tools remain supported. Editor users can use the existing live MCP editor connection; one successful batch is one undo step.

Limits:1–64 operations,256KiB UTF-8 request JSON,32 nesting levels/32768 JSON nodes. JSON data only; no code, filesystem operations or prototype mutation. Arrays/nested fields in `changes` replace the whole field; as with existing change tools, null removes an optional field (except condition/background/music, whose null is meaningful); unrelated declarations remain unchanged. Operations apply in order to a clone; syntax checks identify index/path immediately, references are checked against the final draft so forward additions work. Any failure writes nothing. Existing projects are migrated through the official API before validation. Final schema validation is strict; staged invalid references must be resolved within the transaction.

Operation types:

| op | fields |
|---|---|
| addObject/addPrefab/addRule | scene id, value with explicit id; optional ifAbsent |
| updateObject/updatePrefab/updateRule | scene id, existing id, shallow changes |
| addBehavior | scene id, object id, value block |
| updateScene | scene id, changes; identity/collections use explicit operations |
| setSequences/setTutorials | scene id, value complete array |
| setEffects | value complete project effects array |
| addVariable | value `{name, initial?, saved?}`: a game-wide number value (no scene); optional ifAbsent. Text and list values: MCP `add_value` |

New objects default to100×100 centred in the scene, visible, empty tags/behaviors and a blue rectangle; all defaults are written into editable JSON. Existing professional behavior defaults are reused; old existing behaviors retain their values. New rules default condition:null/then:[]. No id is guessed. ifAbsent only accepts an identical normalized existing declaration; a different definition is a conflict. Dry run validates and returns changed paths without saving or creating an undo entry.

The following envelope is for MCP `batch_edit`. The CLI accepts the same file (`{ "operations": [...], "dryRun"?: true }`) or the bare `[ ... ]` array; `--dry-run` also works. Each operation names its kind in `op` (not `type`, which actions and behaviors use).

```json
{"operations":[
 {"op":"addObject","scene":"level-1","value":{"id":"foe","x":300,"y":300,"health":3,"tags":["enemy"],"touch":{"padding":8}}},
 {"op":"addRule","scene":"level-1","value":{"id":"tap-foe","when":{"type":"tapObject","target":{"by":"id","id":"foe"}},"then":[{"type":"damage","target":"first","amount":1}]}}
]}
```

Failure receipt example: `code:"validation.choice",index:1,path:"operations[1].value.then[0].space",expected:"runtime | design"`. Human message and suggestion remain. Broader cross-declaration validation may identify the changed declaration/project rather than a unique field/index; it does not invent precise blame when the error has multiple causes. No full-project rewrite is needed to retry a corrected operation. Success receipts return changed paths rather than the whole game.
