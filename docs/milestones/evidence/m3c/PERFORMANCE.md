# M3.C — recording and replay cost

Measured in headless Chromium in this container (`scripts/m3c-overhead.mjs`, raw: `overhead.json`).
This is not a phone: it says nothing about frame rate, GPU memory or battery on a device.
Rendering is excluded (manual clock, no `app.render`), so the numbers isolate the gameplay step and the recorder's work.

## Paired stepping (encounter fixture, seed 1234, 3,600 frames, 5 alternating pairs, medians)

| Arm | ms per frame |
|---|---|
| Plain stepping | 0.1076 |
| Stepping + recorder checkpoints (state + hash every 60 frames, bounded keyframe every 600) | 0.1087 |

- One checkpoint costs 0.073 ms, which amortises to 0.0012 ms per frame (about 1 % of the gameplay step).
- One state hash at 14 objects: 0.02 ms. Canonical state JSON: 912 bytes. Kept keyframe: 830 bytes.
- Not measured separately: input capture itself (one array push per admitted event). The recorder UI is DOM-only and idle while you play.

## Recording size (real recordings made by the recording player with trusted touches)

| Recording | Frames (s) | Inputs | Bytes | ≈ bytes per minute |
|---|---|---|---|---|
| Encounter fixture (`m3c-replay.smoke`) | 492 (8.2) | 46 | 4,593 | ≈ 34 KB (dominated by the fixed header) |
| Last Lamp Final controlled demo (playtests `m3c-last-lamp-recording/evidence`) | 2,888 (48.1) | 84 | 15,436 | ≈ 19 KB |

- The 3 MiB recording limit holds hours of tap play well before the 72,000-frame (20 min) limit ends a recording.
- Keyframes are capped at 24 and checkpoints at one per 60 frames.

## Replay wall time (in-page stepping only; opening the page is excluded)

| Recording | Frames | Replays (s) |
|---|---|---|
| Encounter fixture | 492 | 0.09, 0.08, … |
| Last Lamp Final demo | 2,888 | 0.75, 0.89, 0.71 |

- Replay runs unrendered on the manual clock, so it is far faster than real time.
- The 72,000-frame replay limit bounds the work of one request. Only one replay runs at a time per engine.

## Not done

- No long soak: no retention defect was reproduced.
- No F benchmark or D-Final soak repeated.
- The B2 navigation budget, D saturated-VFX cost, profiler overhead target and E shipping-diagnostic overhead remain documented debts. `deterministic: true` budgets navigation builds by count instead of milliseconds; that is a replay-mode setting, off in ordinary play.
