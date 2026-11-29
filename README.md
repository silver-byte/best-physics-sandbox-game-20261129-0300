# Stacklab: Build, Stack & Demolish

A 3D physics sandbox: pick a part, stack a tower, span a gap, or knock it all down.

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/silver-byte/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/silver-byte/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

## Controls

| Control | Action |
| --- | --- |
| Keys 1–5 | Select Box / Ball / Cylinder / Plank / Wheel |
| Click part | Pick it up |
| Drag part | Move it; release to throw |
| Click empty / left-drag | Spawn tool part, or orbit the camera |
| Right-drag | Orbit the camera |
| Mouse wheel | Zoom |
| R | Rotate the selected part |
| Del | Delete the selected part |
| X or Explode | Radial explosion where you click |
| M | Toggle sound (off by default) |
| Gravity slider / Moon / Zero-G | Set gravity 0.2x–2x, 0.16x, or 0 |
| Tower / Bridge / Pyramid | One-click presets |
| Reset / Settle | Clear all / let the sim rest |

## How to run

```
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Everything loads from game/ offline — no network requests, no build step.

## Screenshots

1. **1-build.jpg** — a tower mid-construction with parts in motion and the toolbar visible
2. **2-collapse.jpg** — the tower mid-collapse from an explosion, debris flying
3. **3-play.jpg** — a completed bridge holding the test weight
4. **4-tools.jpg** — the preset bar, gravity slider example, and a wheel rolling
