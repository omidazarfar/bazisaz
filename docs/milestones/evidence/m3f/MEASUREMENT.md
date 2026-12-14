# M3.F.1 — Measurement infrastructure

Implemented: `server/benchmark.mjs`, `scripts/m3f-benchmark.mjs`, `scripts/m3f-benchmark.smoke.mjs` (18 checks, offline, no model, no browser). Opt-in; nothing ships in games.

Schema `bazisaz-benchmark-trial/1` **wraps** the existing M3.A manifest v1 (`manifest`), adding `usage`, `behavior`, `infrastructure`, `outcome`, `human`. No competing format.

## Rules
- Unknown is `null`. Never estimated from time or bytes.
- `cachedInputTokens ≤ inputTokens`; `reasoningTokens ≤ outputTokens`; `total = input + output` (cached/reasoning are inside, never added again). A platform total without a split is allowed with `attribution:"platform-reported-total"`.
- Any reported usage/cost needs `evidence` and `attribution`; cost needs `currency` and `costBasis` (`provider-receipt` or `calculated-from-tokens`, the latter with pricing source and date). Mixed currencies are never added.
- Acceptance (predeclared): all functional requirements met, 0 critical defects, ≥12 of 15 criteria rated, mean ≥3.5, enjoyment ≥3, desire ≥3. Missing evidence → `accepted:null` (unknown), never false/true.
- Cost per accepted = total cost of **all** attempts ÷ accepted; `null` with a reason when 0 accepted or any attempt's cost is unknown.
- Reports are deterministic (no clock) and contain no winner.

## Commands
```
node scripts/m3f-benchmark.mjs new <trial.json> --brief <id> --method canvas|phaser|bazisaz [--rep N]
node scripts/m3f-benchmark.mjs check <trial.json>...
node scripts/m3f-benchmark.mjs report <trial.json>... [--json out] [--md out]
node scripts/m3f-benchmark.mjs blind <seed> <trial.json>...
```

## Availability in the current Claude environment

| Metric | Available? | How |
|---|---|---|
| Per-agent total tokens | yes, as one platform-reported number | Agent tool result |
| Input/cached/output/reasoning split | **no** | — |
| Monetary cost / receipts | **no** | not exposed |
| Tool-call counts, bytes, timings | yes | wrapper log (`bz`-style) / agent self-report is *not* used |
| Authoring wall time | yes | start/end timestamps |
| Context over time | no | — |
| Engine timings (build/validate/export) | yes | wrapper |
| Human ratings | only from the owner | blind page |

Consequence: cost-per-accepted is **unavailable**; token-per-accepted is available only as platform totals. No economic superiority can be claimed.
