# PROJECT VELOCITY

An original, multi-stage endless runner built with **HTML5 Canvas, vanilla ES6+ JavaScript, CSS3 and the Web Audio API**.
No frameworks, no backend, no dependencies, no downloaded assets: all artwork is drawn procedurally and all sound and music is synthesised at runtime.

## Overview
Run through eight handcrafted worlds, from the Training Grounds to the Sentinel's final gauntlet. Each stage introduces one new hazard, has its own palette, parallax scenery, weather/ambient effects, music and speed curve. Beyond the campaign there is an Endless mode that cycles through every zone and a seeded Daily Challenge.

**▶ [Play the live demo](https://barath-codes-007.github.io/project-velocity/)**

## Features
- **8 campaign stages** with stage intro banners, completion screen, stars (1–3), rewards and sequential unlocks. See the table below.
- **Core runner mechanics**: variable-height jump, double jump, slide (and fast-fall), jump buffering and coyote time, accelerating speed, accurate AABB collisions.
- **Original mechanics**: character abilities (slow-motion, phase dash, shield-barrier), **combo multiplier** (up to x8), **near-miss bonuses**, power-ups (Magnet, Shield, 2x Score), moving platforms, falling hazards with warning markers, pulsing laser gates, and a boss-style "Sentinel" finale.
- **3 playable characters** (Vex, Nova, Kilo) with different abilities and silhouettes, plus **5 skins**, unlocked with crystals (collectible economy).
- **Procedural obstacle patterns** from a seeded RNG. Campaign stages are deterministic, which enables the **ghost run** (a translucent replay of your best attempt on that stage, toggle in Settings).
- **Endless mode**, **Daily Challenge** (same course for everyone on a given day, first play of the day pays a bonus), **3 difficulty levels**.
- **16 achievements**, **statistics**, personal bests, level select with stars/best scores.
- **Full UI**: main menu, HUD (score, distance, stage, progress bar, crystals, combo, power-ups, ability cooldown, lives, pause), pause menu, game-over and level-complete screens, settings, how-to-play.
- **Audio**: master / music / effects volume, mute (also key `M`), procedural per-stage music, jump/land/slide/crystal/power-up/hit/ability/UI sounds. Audio starts on first user interaction (browser autoplay rules).
- **Save system** (localStorage): best scores, unlocked stages, character/skin, purchases, achievements, settings, statistics, ghosts. Missing/corrupt data falls back to safe defaults; "Reset progress" asks for confirmation.
- **Responsive**: scales to any window, keyboard + touch controls (on-screen buttons, tap = jump, swipe down = slide), a rotate-device hint on portrait phones.
- **Performance**: delta-time simulation in sub-steps of at most 1/120 s (refresh-rate independent, frame-stall protected), pooled particles, prerendered parallax layers, capped canvas resolution, a "Low" effects mode for weak GPUs, auto-pause when the tab loses focus.

### Stages
| # | Stage | New element |
|---|-------|-------------|
| 1 | Training Grounds | Jump, hold for height, double-jump |
| 2 | Neon City | Security drones: slide underneath |
| 3 | Desert Rush | Chasms in the ground |
| 4 | Frozen Frontier | Icicles drop at red warning markers |
| 5 | Jungle Escape | Moving platforms over wide gaps |
| 6 | Volcanic Run | Meteors, lava pits |
| 7 | Cyber Tunnel | Pulsing laser gates |
| 8 | Final Velocity | Everything + the Sentinel gauntlet |

## Controls
| Action | Keyboard | Touch |
|---|---|---|
| Jump (hold = higher, press again in air = double jump) | `Space` / `↑` / `W` | Tap, or JUMP button |
| Slide (in the air: fast-fall) | `S` / `↓` | Swipe down, or SLIDE button |
| Character ability | `Shift` / `E` / `X` | ABILITY button |
| Pause | `P` / `Esc` | Pause button |
| Restart stage | `R` | — |
| Mute | `M` | — |

## Run it (Microsoft Edge)
The game uses ES modules, which browsers block on `file://` URLs, so it must be served from a local web server. Pick **one** of these:

**Option A: Node.js (recommended, no `npm install` needed).**
1. Install [Node.js](https://nodejs.org) 16 or newer.
2. Windows: double-click **`start-edge.bat`**. It starts the server and opens Microsoft Edge at `http://localhost:5173/`.
   Any OS: run `node server.js --edge` (or `npm run edge`) in this folder.
3. Prefer to open Edge yourself? Run `node server.js` (or `npm start`) and browse to <http://localhost:5173/>.
   Port busy? `node server.js --port=8080`.

**Option B: Python.** Run `python -m http.server 5173` in this folder, then open <http://localhost:5173/> in Edge.

Also works in Chrome and Firefox. Stop the server with `Ctrl+C`.

## Testing
Testing is manual, in Microsoft Edge, with DevTools open. **No automated browser-testing framework is required or included.**
Follow [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md): console errors (F12 → Console), missing assets (F12 → Network), keyboard and touch input (F12 → device toolbar `Ctrl+Shift+M`), every stage, pause/restart, save/load and responsive layouts.

Developer helper: the running game is exposed as `window.__velocity` in the console, e.g. `__velocity.store.d.unlocked = 7` unlocks all stages, `__velocity.player.invuln = 999` makes you temporarily invulnerable (chasms still kill).

## Project structure
```
project-velocity/
├── index.html            page shell (canvas, HUD, containers)
├── server.js             zero-dependency static server (+ --edge launcher)
├── start-edge.bat        Windows one-click launcher
├── package.json          scripts only; no dependencies, so no lockfile
├── src/
│   ├── css/style.css
│   ├── assets/images/    logo.svg, favicon.svg  (audio & fonts are generated/system)
│   └── js/
│       ├── main.js               wiring + layout
│       ├── core/                 Config (tuning), Game (controller/state machine/sim), Input, Renderer
│       ├── entities/             Player (physics) · PlayerSprite (procedural animation)
│       ├── systems/              Spawner (patterns, platforms, gaps), Particles (pool), Achievements
│       ├── levels/levels.js      the 8 stage definitions
│       ├── audio/Audio.js        Web Audio SFX + music sequencer
│       ├── storage/Storage.js    validated localStorage
│       └── ui/UI.js              menus, HUD, overlays
└── docs/                 QA_CHECKLIST.md, ARCHITECTURE.md
```
See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for design notes.

## Credits & licenses
- Code, artwork (procedural canvas drawing + two SVGs), sound effects and music: created for this project, released under the MIT license.
- No third-party libraries, fonts, images or audio. Text uses your system's UI font (Segoe UI on Windows).
- Not affiliated with any other endless-runner game; no code or assets were copied from Chromium or any other project.

## Known limitations
- Developed and smoke-tested in headless Chromium (the engine behind Edge). Real-device and real-Edge testing is for you to run using the checklist. Touch controls were exercised only through emulation, never on a physical device.
- The UI is built for landscape; on portrait phones a rotate hint is shown.
- No online leaderboard, cloud save or multiplayer (there is no backend); saves live in this browser's localStorage and are lost if site data is cleared.
- The ghost replay is time-aligned and approximate. Frame-rate differences can shift it by a few pixels.
- Audio is synthesised: it is functional, not studio-grade, and needs a first click/keypress before sound starts.
- Hard difficulty is demanding; the double-jump walls need two-press timing.
- Private/incognito windows or blocked storage mean progress isn't saved (a warning is shown in Settings).
