# Salvage Run — The Kestrel Contract

A complete, original space exploration game: fly the salvage tug **Kestrel** across a
seeded star map, scan six sites, fill the cargo manifest (Ferrite, Helium-3,
Xenocrystal), manage a fuel tank that makes every route a decision, dodge drifting
asteroids, and bring it all home to Beacon Station before the tank runs dry.

- Keyboard + mouse, desktop Chrome, static files only — no network, no libraries.
- Thrust-and-drift flight, fuel, hull, a scan that answers, a salvage channel, a
  ship's log of everything found, a star-map minimap, and a contract that ends
  only when you dock and deliver.
- `main.ts` copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the vendored make.fun library.

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/fiqirealme52-max/SalvageRun/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/fiqirealme52-max/SalvageRun/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

## How to play

- **WASD / arrows** — thrust (burns fuel)
- **Click a site** — scan it and plot a course (dashed line)
- **Hold E near a site** — salvage its cargo
- **Hold E at Beacon** — refuel; hold E when the manifest is full to dock and deliver
- **P** — pause · **R** — restart · **M** — mute

Win by filling the manifest (Ferrite 25, Helium-3 15, Xenocrystal 8) and docking at
Beacon Station. Lose by running out of fuel adrift, or by breaking the hull on
the rocks.
