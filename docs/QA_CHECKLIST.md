# Manual QA checklist (Microsoft Edge)

Launch with `start-edge.bat` (or `node server.js --edge`). Open DevTools with **F12** and keep the **Console** and **Network** tabs handy. Tip: use the console helper `__velocity.store.d.unlocked = 7` to unlock every stage for testing, then reopen Level Select.

## A. Load
- [ ] Page loads with the logo, menu and animated background; no red errors in **Console**.
- [ ] **Network** tab (reload with cache disabled): every request is 200, no 404s (logo.svg, favicon.svg, JS modules, CSS).
- [ ] Click anywhere/press a key: menu music starts (check volume/mute).

## B. Menus
- [ ] Play, Level Select, Characters, Endless Mode, Daily Challenge, Achievements, Statistics, Settings, How to Play all open; Back returns.
- [ ] Locked stages are greyed out and not clickable; stage 1 is playable.

## C. Core gameplay (Stage 1)
- [ ] Intro banner appears; speed ramps up smoothly.
- [ ] `Space`/`↑`/`W` jumps; holding jumps higher than a tap; second press in mid-air double-jumps (flip animation).
- [ ] `S`/`↓` slides (small hitbox) and fast-falls in the air.
- [ ] Hitting an obstacle shows the crash animation, then the Game Over screen (score, best, distance, retry, menu).
- [ ] Retry (`Enter` or button) and `R` restart cleanly; no leftover obstacles.
- [ ] `P`/`Esc` and the pause button pause and resume; music pauses; Settings from pause returns to pause.
- [ ] Switching tabs or windows auto-pauses.
- [ ] Crystals raise score and combo (x2…x8); power-ups (magnet/shield/2x) appear in the HUD; near misses show "CLOSE!".
- [ ] Character ability (`Shift`) works and its cooldown bar fills.

## D. Stages 1–8
For each stage: intro banner shows name and new mechanic; unique background, colours, ambient effects and music; the hint for the new hazard appears; progress bar reaches the FINISH gate; Stage Complete shows stars, rewards, and the next stage unlocks.
- [ ] 1 Training (jump/double jump) [ ] 2 Neon City (drones) [ ] 3 Desert (chasms) [ ] 4 Frozen (icicles + markers) [ ] 5 Jungle (moving platforms) [ ] 6 Volcanic (meteors, lava) [ ] 7 Cyber (laser gates) [ ] 8 Final (Sentinel boss, gauntlet, victory screen with no "Next" button).
- [ ] Endless mode: zones change every 900 m with a banner. Daily Challenge starts and pays the one-time bonus.

## E. Persistence
- [ ] Complete a stage, press F5: unlocked stages, stars, best scores, crystals, settings survive.
- [ ] Characters: buying with enough crystals works and deducts; not enough shows a message. Selection persists.
- [ ] Corruption test: in Console run `localStorage.setItem('project-velocity-save-v1','{oops')`, reload: game starts fresh without errors.
- [ ] Settings → Reset progress → Cancel does nothing; "Erase everything" resets progress but keeps settings.

## F. Settings & audio
- [ ] Master/Music/Effects sliders and Mute change volume instantly (also `M`); difficulty, shake, ghost and quality toggles work.

## G. Touch and responsive
- [ ] DevTools device toolbar (`Ctrl+Shift+M`), choose a phone in **landscape**: on-screen JUMP / SLIDE / ABILITY buttons appear; tap jumps, swipe down slides; menus fit the screen.
- [ ] Portrait shows the "Rotate your device" notice.
- [ ] Resize the window from 800×450 up to 4K: canvas keeps 16:9, text stays crisp and readable, nothing overflows.

## H. Performance
- [ ] DevTools → Performance monitor / FPS: smooth ~60 fps (or your refresh rate); game speed is the same on 60 Hz and 144 Hz monitors. If slow, set Settings → Effects quality → Low.
