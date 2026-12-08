# Contact presentation captures

Actual sequential headless screenshots,50 ms after tapping each comparison button. Command: `node scripts/vfx/capture.mjs /workspace/work/d-final-games/vfx-showcase-final.json <out> --at .05`. The captures correspond to the source included in a47f65e; the later lifecycle fixes do not alter `src/runtime/vfx.ts` or the slash profiles. No screenshot pixels were edited. The small lunge example continues between captures, so its independent phase can differ in the background.

The previous column reproduces ac3f32e preset data on the corrected renderer. Custom parts without the new taper/entrance controls retain the previous rendering contract. This is profile reproduction, not a separately running original engine. The original profiles and their source are in `../previous-presets.json`.

| Previous profile | Corrected profile |
|---|---|
| ![Previous slash](previous-slash-50ms.png) | ![Final slash](final-slash-50ms.png) |
| ![Previous heavy slash](previous-heavy-50ms.png) | ![Final heavy slash](final-heavy-50ms.png) |

The changes are fast entrance, pointed taper, leading contour and contact placement; particle count was not increased. Actual locked direction/progress, a normal-input dodge and contact are independently observed in `../independent-trial/screenshots/` and its recording. The owner still must judge whether the presentation reaches4/5. These pictures do not supply a human rating or a phone performance result.
