# M4.A coverage
Automated: `scripts/m4a-presentation.smoke.mjs` (12 groups: catalogue sync, apply summary, determinism/idempotence, dry-run, invalid inputs, 4 themes differ, frames+calm, sound identity, environment, diagnostics, screenshots differ, MCP parity, historical JSON untouched); plus `mcp.smoke` 96/96, `learning.smoke` 60/60, `audio.smoke` 63/63 on this branch.
Not covered by tests: UI-identity group (panel/button) beyond identity-level checks, responsive landscape layouts of environments, user-supplied-asset interaction, texture lifecycle under repeated apply, Persian editor UI, CLI-vs-MCP parity for `environment`/`inspect-presentation` beyond the smoke's MCP check. Rendered inspection was manual on contact sheets (screenshots/).
Full CI on the final source: see STATUS.md.
