# Architecture notes

**Loop.** `Game.loop` (requestAnimationFrame) clamps the frame delta to 0.1 s (stall protection) and advances the simulation in equal sub-steps of at most 1/120 s, so gameplay is identical at 60, 120 or 144 Hz and collisions stay accurate at high speed. Rendering happens once per frame.

**State machine.** `menu → intro → playing → finishing → complete`, or `playing → dead`; `paused` can be entered from the in-run states. `Game` owns the run record (score, combo, hits…) and all transitions; `UI` only calls public methods (`startCampaign`, `pause`, `restart`, `toMenu`…).

**World model.** Obstacles scroll in screen space at the current speed. The player has a fixed X; `Spawner.support()` answers "what is under me" (ground, gaps, one-way platforms), so gaps, lava and moving platforms need no special cases in `Player`.

**Content.** `levels/levels.js` is pure data (palette, speed curve, pattern weights, music). `Spawner` PAT functions build patterns from a seeded RNG; spacing inside multi-part patterns scales with speed so reaction time stays constant as the game accelerates.

**Rendering.** Each stage's three parallax layers are painted once into off-screen canvases (tileable) and drawn with two `drawImage` calls per layer. Obstacles, pickups and the character are drawn procedurally. The canvas backing store is capped at 1920 px wide.

**Persistence.** `Storage.js` merges saved JSON over defaults key-by-key and clamps/validates every field, so any corrupt or partial save degrades to safe values.

**Audio.** One `AudioContext` created on the first user gesture; SFX are short oscillator/noise voices; music is a lookahead step sequencer (kick/snare/hat/bass/arp) parameterised per stage.

**Determinism.** Campaign stages seed the RNG from the stage id, so the layout is the same every attempt, which is what makes the ghost replay meaningful.
