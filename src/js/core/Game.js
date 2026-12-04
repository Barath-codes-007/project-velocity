// Game controller: state machine, fixed-substep simulation, collisions, scoring, progression.
import { W, H, GROUND, PX, PX_PER_M, DIFF, CHARS, PHYS, palette, lerp, clamp, mulberry32, hash, todayKey } from './Config.js';
import { LEVELS } from '../levels/levels.js';
import { Player } from '../entities/Player.js';
import { Spawner } from '../systems/Spawner.js';
import { evaluate } from '../systems/Achievements.js';

const HINTS = {
  block: 'SPACE / tap to jump — hold for a higher jump', tallwall: 'Press jump again in mid-air to DOUBLE JUMP',
  drone: 'Hold S / ↓ (or swipe down) to SLIDE under drones', gap: 'Jump across the chasm', gapPlat: 'Land on the moving platform to cross',
  platRoute: 'Take the high road for bonus crystals', fall: 'Red markers warn of falling hazards', laser: 'Laser gates pulse — time your run through', gauntlet: 'SENTINEL gauntlet! Stay sharp'
};
const SUB = 1 / 120;

export class Game {
  constructor(store, audio, input, renderer) {
    Object.assign(this, { store, audio, input, renderer });
    this.player = new Player(); this.spawner = new Spawner(); this.state = 'menu'; this.prevState = 'menu'; this.run = null; this.timeScale = 1;
    this.last = 0; this.ui = null; this.floats = []; this.hint = ''; this.hintT = 0; this.speed = 0; this.ghost = null; this.runArgs = null;
    input.on.pause = () => this.togglePause(); input.on.restart = () => { if (this.inRun()) this.restart(); };
    input.on.mute = () => this.toggleMute(); input.on.blur = () => { if (this.state === 'playing' || this.state === 'intro') this.pause(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden && (this.state === 'playing' || this.state === 'intro')) this.pause(); });
    this.spawner.onFirst = n => { if (!HINTS[n] || !this.run) return; const L = this.run.mode === 'campaign' ? this.store.d.levels[this.run.lv.id] : null; if (this.run.mode === 'campaign' && L && L.clears > 0) return; this.showHint(HINTS[n]); };
    this.loop = this.loop.bind(this);
  }
  start() { this.renderer.setQuality(this.store.d.settings.quality); this.toMenu(true); requestAnimationFrame(this.loop); }
  inRun() { return ['intro', 'playing', 'finishing', 'paused', 'dead', 'complete'].includes(this.state); }
  showHint(t) { this.hint = t; this.hintT = 3.4; }

  loop(now) {
    requestAnimationFrame(this.loop);
    let dt = (now - (this.last || now)) / 1000; this.last = now;
    if (!(dt >= 0) || !isFinite(dt)) dt = 0; if (dt > .1) dt = .1; // frame-stall protection
    const n = Math.max(1, Math.ceil(dt / SUB)), h = dt / n;
    for (let i = 0; i < n; i++) this.step(h);
    for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.life -= dt; f.y -= 40 * dt; if (f.life <= 0) { this.floats[i] = this.floats[this.floats.length - 1]; this.floats.pop(); } }
    if (this.hintT > 0) this.hintT -= dt;
    this.renderer.draw(this, dt);
    if (this.ui) this.ui.frame(this);
  }
  step(h) {
    const s = this.state;
    if (s === 'menu') { this.player.demo(h, 190); this.renderer.update(h, 190); return; }
    if (s === 'paused' || !this.run) return;
    if (s === 'intro' || s === 'playing' || s === 'finishing') this.sim(h);
    else if (s === 'dead') this.simDead(h);
    else if (s === 'complete') this.simDone(h);
  }

  // ---------- run lifecycle ----------
  startCampaign(i) { this.begin('campaign', i); }
  startEndless() { this.begin('endless', 0); }
  startDaily() { this.begin('daily', 0); }
  restart() { if (this.runArgs) this.begin(...this.runArgs); }
  begin(mode, idx) {
    const d = this.store.d, df = DIFF[d.settings.difficulty], ch = d.char; this.runArgs = [mode, idx];
    let lv, seed, theme0 = 0;
    if (mode === 'campaign') { lv = LEVELS[idx]; seed = hash('velocity-' + lv.id); theme0 = idx; }
    else if (mode === 'daily') { seed = hash('daily-' + todayKey()); theme0 = seed % 8; lv = LEVELS[theme0]; }
    else { seed = (Math.random() * 4294967296) >>> 0; theme0 = 0; lv = LEVELS[0]; }
    this.run = { mode, idx, lv, theme0, themeIdx: theme0, goal: mode === 'campaign' ? lv.goal : Infinity, t: 0, real: 0, introT: 0, finishT: 0, deadT: 0, dist: 0, bonus: 0, score: 0,
      crystals: 0, combo: 1, chain: 0, comboT: 0, maxCombo: 1, hits: 0, near: 0, boss: false, rec: [], recT: 0, char: ch, cause: '', newBest: false, ended: false, zoneT: 0 };
    const p = this.player; p.reset({ lives: df.lives, cd: CHARS[ch].cd }); p.char = ch; if (ch === 'kilo') p.shield = true;
    this.spawner.reset(mulberry32(seed), lv); this.renderer.fx.clear(); this.renderer.setTheme(theme0, true); this.renderer.setQuality(d.settings.quality);
    this.renderer.scroll = 0; this.renderer.shake = 0; this.renderer.flash = 0; this.floats.length = 0; this.hint = ''; this.hintT = 0; this.timeScale = 1; this.speed = 0;
    const gh = mode === 'campaign' && d.settings.ghost ? d.ghosts[lv.id] : null; this.ghost = gh || null;
    this.state = 'intro'; this.input.release(); this.input.active = true;
    this.audio.startMusic(lv.music);
    if (this.ui) { this.ui.hud(true); this.ui.hide(); this.ui.banner(mode === 'campaign' ? 'STAGE ' + (idx + 1) : mode === 'daily' ? 'DAILY CHALLENGE · ' + todayKey() : 'ENDLESS MODE', lv.name, mode === 'campaign' ? lv.mech : 'How far can you go? Zones change every 900 m', 2400); }
  }
  pause() { if (this.state !== 'playing' && this.state !== 'intro' && this.state !== 'finishing') return; this.prevState = this.state; this.state = 'paused'; this.input.active = false; this.input.release(); this.audio.pauseMusic(); if (this.ui) this.ui.show('pause'); }
  resume() { if (this.state !== 'paused') return; this.state = this.prevState; this.input.active = true; this.audio.resumeMusic(); this.last = 0; if (this.ui) this.ui.hide(); }
  togglePause() { if (this.state === 'paused') this.resume(); else this.pause(); }
  toggleMute() { const s = this.store.d.settings; s.mute = !s.mute; this.audio.apply(); this.store.save(); if (this.ui) this.ui.toast(s.mute ? 'Sound muted' : 'Sound on', '', true); if (this.ui && this.ui.cur === 'settings') this.ui.show('settings'); }
  toMenu(first) {
    this.state = 'menu'; this.run = null; this.input.active = false; this.input.release(); this.ghost = null; this.speed = 0;
    this.spawner.clear(); this.renderer.fx.clear(); this.renderer.setTheme(1, true); this.renderer.setQuality(this.store.d.settings.quality); this.floats.length = 0;
    const p = this.player; p.reset({}); p.char = this.store.d.char; this.audio.startMusic({ bpm: 84, root: 98, scale: [0, 3, 5, 7, 10], prog: [0, 5, 3, 7], menu: true });
    if (this.ui) { this.ui.hud(false); this.ui.show('menu'); }
  }

  // ---------- simulation ----------
  sim(h) {
    const r = this.run, p = this.player, sp = this.spawner, inp = this.input, df = DIFF[this.store.d.settings.difficulty], rd = this.renderer;
    r.real += h;
    if (p.chrono > 0) p.chrono = Math.max(0, p.chrono - h); this.timeScale = p.chrono > 0 ? .55 : 1;
    if (p.cd > 0) p.cd = Math.max(0, p.cd - h);
    const dt = h * this.timeScale;
    if (inp.jumpReq) { p.buf = PHYS.buffer; inp.jumpReq = false; }
    if (inp.abReq) { inp.abReq = false; this.useAbility(); }
    // target speed
    let target; const prog = r.mode === 'campaign' ? clamp(r.dist / r.goal, 0, 1) : clamp(r.dist / 3500, 0, 1);
    if (r.mode === 'campaign') target = lerp(r.lv.base, r.lv.max, Math.pow(prog, .8)); else target = Math.min(800, 400 + .12 * r.dist);
    target *= df.speed;
    let k = 1;
    if (this.state === 'intro') { r.introT += h; const u = clamp(r.introT / 1.5, 0, 1); k = u * u * (3 - 2 * u); if (r.introT >= 2.2) this.state = 'playing'; }
    else if (this.state === 'finishing') { r.finishT += h; k = Math.max(0, 1 - r.finishT / 1.6); }
    const speed = this.speed = target * k * (p.dash > 0 ? 2 : 1);
    p.update(dt, inp.jumpHeld, inp.slideHeld, sp, speed); this.playerEvents(speed);
    const canSpawn = this.state === 'playing' && (r.mode !== 'campaign' || (r.goal - r.dist) > 28);
    r.boss = r.mode === 'campaign' && r.lv.id === 'final' && prog > .7;
    sp.update(dt, speed, prog, canSpawn, r.lv, df.react * (r.boss ? .93 : 1));
    for (const e of sp.events) this.spawnEvent(e); sp.events.length = 0;
    if (this.state !== 'finishing') this.collide(df, dt);
    this.collect(dt);
    // distance / score / combo
    const dm = speed * dt / PX_PER_M; r.dist += dm;
    if (p.boost > 0) r.bonus += dm;
    if (r.comboT > 0) { r.comboT -= dt; if (r.comboT <= 0) { r.chain = 0; r.combo = 1; } }
    r.score = Math.floor(r.dist) + Math.floor(r.bonus);
    if (r.mode !== 'campaign') { const ti = (r.theme0 + Math.floor(r.dist / 900)) % 8; if (ti !== r.themeIdx) { r.themeIdx = ti; r.lv = LEVELS[ti]; rd.setTheme(ti); this.audio.startMusic(r.lv.music); if (this.ui) this.ui.banner('NEW ZONE', r.lv.name, '', 1800); } }
    if (!p.dead && p.y > GROUND + 150) this.die('Fell into the chasm');
    if (r.mode === 'campaign' && this.state === 'playing' && r.dist >= r.goal) this.startFinish();
    if (this.state === 'finishing' && r.finishT > 2.1) this.complete();
    // ghost recording
    r.recT += h; while (r.recT >= 1 / 30) { r.recT -= 1 / 30; if (r.rec.length < 6500) r.rec.push(Math.round(p.y)); }
    // visual fx
    const fx = rd.fx;
    if (p.on && p.state === 'run' && Math.random() < dt * 28) fx.emit(p.x - 8, GROUND - 2, -50 - Math.random() * 60, -20 - Math.random() * 40, .35, 2, 'rgba(255,255,255,.4)', 0, 120, .6);
    if (p.dash > 0) fx.emit(p.x - 10, p.y - 10 - Math.random() * 30, -200, 0, .3, 3, palette(p.char, this.store.d.skin).p, 0, 0, .5);
    if (p.chrono > 0 && Math.random() < .5) fx.emit(Math.random() * W, Math.random() * GROUND, 0, 0, .5, 2, 'rgba(180,220,255,.7)', 1, 0, .2);
    rd.update(dt, speed);
  }
  playerEvents(speed) {
    const p = this.player, a = this.audio, fx = this.renderer.fx, st = this.store.d.stats;
    for (const e of p.ev) {
      if (e === 'jump') { a.sfx('jump'); st.jumps++; fx.burst(p.x, GROUND, 5, 'rgba(255,255,255,.5)', 90, .3, 0); }
      else if (e === 'djump') { a.sfx('djump'); st.jumps++; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; fx.emit(p.x, p.y - 20, Math.cos(an) * 160, Math.sin(an) * 160, .35, 2.5, '#9ff', 1); } }
      else if (e === 'land') { a.sfx('land'); fx.burst(p.x, GROUND - 2, 8, 'rgba(255,255,255,.55)', 130, .4, 100); this.renderer.shake = Math.max(this.renderer.shake, 3); }
      else if (e === 'softland') { fx.burst(p.x, p.y, 3, 'rgba(255,255,255,.4)', 60, .25, 0); }
      else if (e === 'slide') a.sfx('slide');
    }
    p.ev.length = 0;
    const seg = Math.floor(p.phase / Math.PI); if (p.state === 'run' && seg !== this._seg) { this._seg = seg; if (seg % 2 === 0) a.sfx('step'); }
  }
  spawnEvent(e) {
    const rd = this.renderer;
    if (e.t === 'impact') { this.audio.sfx('boom'); rd.shake = Math.max(rd.shake, 10); rd.fx.burst(e.x, GROUND - 10, 18, e.mode === 'icicle' ? '#cfeaff' : '#ff9a3c', 260, .6, 700); }
    else if (e.t === 'warn') this.audio.sfx('warn');
    else if (e.t === 'zap') { if (e.x < W) this.audio.sfx('warn'); }
  }
  hitRect(o) {
    switch (o.k) {
      case 'block': case 'wall': return { x: o.x + 3, y: o.y + 3, w: o.w - 6, h: o.h - 3 };
      case 'spike': return { x: o.x + 7, y: o.y + 10, w: o.w - 14, h: o.h - 10 };
      case 'drone': return { x: o.x + 8, y: o.y + 5, w: o.w - 16, h: o.h - 10 };
      case 'laser': return o.on ? { x: o.x - 4, y: o.y, w: o.w + 8, h: o.h } : null;
      case 'fall': return o.st === 'wait' ? null : { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 4 };
    }
    return null;
  }
  collide(df, dt) {
    const p = this.player, sp = this.spawner, box = p.box(df.forgive);
    for (const o of sp.obs) {
      if (o.dead) continue; const rb = this.hitRect(o); if (!rb) continue;
      const ov = box.x < rb.x + rb.w && box.x + box.w > rb.x && box.y < rb.y + rb.h && box.y + box.h > rb.y;
      if (ov) { if (p.dash > 0) this.smash(o); else { this.hit(o.k === 'drone' ? 'Hit by a drone' : o.k === 'laser' ? 'Zapped by a laser' : o.k === 'fall' ? 'Crushed by a falling hazard' : 'Hit an obstacle'); } continue; }
      if (!o.passed) {
        const dx = Math.max(rb.x - (box.x + box.w), box.x - (rb.x + rb.w)), dy = Math.max(rb.y - (box.y + box.h), box.y - (rb.y + rb.h));
        if (dx <= 0 && dy > 0 && dy < o.mg) o.mg = dy;
        if (rb.x + rb.w < box.x) { o.passed = true; if (o.mg < 13 && o.mg > 0) this.nearMiss(); }
      }
    }
    for (let i = sp.obs.length - 1; i >= 0; i--) if (sp.obs[i].dead) { sp.obs[i] = sp.obs[sp.obs.length - 1]; sp.obs.pop(); }
  }
  smash(o) { o.dead = true; this.run.bonus += 25; this.audio.sfx('boom'); this.renderer.shake = Math.max(this.renderer.shake, 6); this.renderer.fx.burst(o.x + o.w / 2, o.y + o.h / 2, 14, this.renderer.lv.pal.acc, 260, .5, 500); }
  hit(cause) {
    const p = this.player, r = this.run, rd = this.renderer;
    if (p.invuln > 0 || p.dash > 0 || p.dead || this.state === 'finishing') return;
    if (p.shield) { p.shield = false; p.invuln = 1; this.audio.sfx('shield'); rd.fx.burst(p.x, p.y - 26, 20, '#aef', 260, .5, 0); rd.shake = 8; return; }
    r.hits++; r.chain = 0; r.combo = 1;
    if (p.lives > 1) { p.lives--; p.invuln = 1.6; this.audio.sfx('hit'); rd.shake = 14; rd.flash = .45; rd.fx.burst(p.x, p.y - 26, 16, '#ff6a6a', 250, .5, 400); return; }
    this.die(cause);
  }
  die(cause) {
    const p = this.player, r = this.run, rd = this.renderer; if (p.dead) return;
    p.dead = true; p.state = 'crash'; p.fallDead = p.y > GROUND + 4; if (!p.fallDead) p.vy = -560; p.spinT = 0; r.cause = cause; this.state = 'dead'; r.deadT = 0; this.input.active = false; this.input.release();
    this.audio.sfx('hit'); this.audio.sfx('fail'); rd.shake = 22; rd.flash = .6; rd.fx.burst(p.x, p.y - 26, 28, '#ff6a6a', 340, .8, 500);
    this.audio.stopMusic(); this.endRun(false);
  }
  simDead(h) {
    const r = this.run, p = this.player; r.deadT += h; this.speed *= .96; p.update(h * .5, false, false, this.spawner, 0); this.renderer.update(h * .3, this.speed * .3);
    if (r.deadT > 1.0 && !r.shown) { r.shown = true; if (this.ui) this.ui.show('gameover', r); }
  }
  simDone(h) {
    const r = this.run; r.deadT += h; this.player.t += h; this.speed = 0; this.renderer.update(h, 0);
    if (Math.random() < h * 14) this.renderer.fx.emit(Math.random() * W, -5, (Math.random() - .5) * 60, 160 + Math.random() * 120, 2, 3, ['#ffe14d', '#ff3df2', '#5ee6ff'][Math.floor(Math.random() * 3)], 0, 160);
    if (r.deadT > .8 && !r.shown) { r.shown = true; if (this.ui) this.ui.show('complete', r); }
  }
  startFinish() {
    const r = this.run, p = this.player; this.state = 'finishing'; r.finishT = 0; p.invuln = 5; this.spawner.obs.forEach(o => { if (o.k !== 'gap' && o.k !== 'plat') o.dead = true; });
    this.spawner.obs = this.spawner.obs.filter(o => !o.dead); this.renderer.flash = .35; this.audio.sfx('complete');
    if (r.boss) { this.renderer.shake = 16; this.audio.sfx('boom'); for (let i = 0; i < 6; i++) this.renderer.fx.burst(W - 130, 120, 14, i % 2 ? '#ffe14d' : '#ff2a6d', 360, 1, 200); }
    r.boss = false;
  }
  collect(dt) {
    const p = this.player, sp = this.spawner, r = this.run, px = p.x, py = p.y - (p.slide ? 13 : 28);
    for (let i = sp.items.length - 1; i >= 0; i--) {
      const it = sp.items[i];
      if (p.magnet > 0 && it.t === 'c') { const dx = px - it.x, dy = py - it.y, d = Math.hypot(dx, dy); if (d < 270 && d > 1) { const v = 950 * dt; it.x += dx / d * v; it.y += dy / d * v; } }
      if (Math.hypot(it.x - px, it.y - py) < (it.t === 'c' ? 27 : 33)) { this.pick(it); sp.items[i] = sp.items[sp.items.length - 1]; sp.items.pop(); }
    }
  }
  pick(it) {
    const r = this.run, p = this.player, rd = this.renderer;
    if (it.t === 'c') {
      r.chain++; r.combo = Math.min(8, 1 + Math.floor(r.chain / 6)); r.comboT = 2.2; if (r.combo > r.maxCombo) r.maxCombo = r.combo;
      const pts = 10 * r.combo * (p.boost > 0 ? 2 : 1); r.bonus += pts; r.crystals++; this.audio.sfx('crystal', r.combo);
      rd.fx.burst(it.x, it.y, 5, rd.lv.pal.acc, 150, .4, 0); if (r.chain % 6 === 0) this.float('COMBO x' + r.combo, '#ffe14d');
      if (r.combo >= 8 && this.store.d.stats.bestCombo < 8) { this.store.d.stats.bestCombo = 8; this.achieve({ run: r }); }
    } else {
      this.audio.sfx('power');
      if (it.k === 'magnet') { p.magnet = 9; this.float('MAGNET', '#ff5a7a'); } else if (it.k === 'shield') { p.shield = true; this.float('SHIELD', '#5ad2ff'); } else { p.boost = 10; this.float('2x SCORE', '#ffe14d'); }
      rd.fx.burst(it.x, it.y, 14, '#fff', 220, .5, 0);
    }
  }
  nearMiss() { const r = this.run; r.near++; r.chain += 3; r.bonus += 75; this.audio.sfx('near'); this.float('CLOSE! +75', '#7dffb0'); if (r.near >= 5) this.achieve({ run: r }); }
  float(txt, col) { if (this.floats.length < 8) this.floats.push({ x: this.player.x + 30, y: this.player.y - 70, txt, col, life: .9 }); }
  useAbility() {
    const p = this.player, r = this.run; if (this.state !== 'playing' || p.cd > 0 || p.dead) return;
    switch (r.char) {
      case 'vex': p.chrono = 2.6; break;
      case 'nova': p.dash = .45; p.invuln = Math.max(p.invuln, .55); break;
      case 'kilo': if (p.shield) return; p.shield = true; this.spawner.obs.forEach(o => { if (o.k !== 'gap' && o.k !== 'plat' && o.x < PX + 320 && o.x > PX - 40) this.smash(o); }); this.spawner.obs = this.spawner.obs.filter(o => !o.dead); break;
    }
    p.cd = p.cdMax; this.audio.sfx('ability', r.char); this.renderer.flash = .25;
  }

  // ---------- results / persistence ----------
  achieve(ctx) { const got = evaluate(this.store.d, ctx); for (const a of got) { this.audio.sfx('unlock'); if (this.ui) this.ui.toast('Achievement unlocked', a.name); } if (got.length) this.store.save(); }
  endRun(done) {
    const d = this.store.d, r = this.run, st = d.stats; if (r.ended) return; r.ended = true;
    r.score = Math.floor(r.dist) + Math.floor(r.bonus);
    st.runs++; st.distance += Math.floor(r.dist); st.crystals += r.crystals; st.nearMisses += r.near; st.time += r.real; if (!done) st.deaths++;
    st.bestCombo = Math.max(st.bestCombo, r.maxCombo); st.bestDistance = Math.max(st.bestDistance, Math.floor(r.dist));
    d.wallet += r.crystals; r.newBest = r.score > d.best; if (r.newBest) d.best = r.score;
    r.modeBest = 0;
    if (r.mode === 'campaign') { const L = this.store.level(r.lv.id); const prev = L.best; if (r.score > L.best) L.best = r.score; r.modeBest = L.best; if (r.score > prev && d.settings.ghost && r.rec.length > 10) d.ghosts[r.lv.id] = { score: r.score, d: r.rec.slice() }; }
    else if (r.mode === 'endless') { st.endlessBest = Math.max(st.endlessBest, Math.floor(r.dist)); r.modeBest = st.endlessBest; }
    else { const k = todayKey(); const dd = d.daily[k] || (d.daily[k] = { best: 0, reward: false }); if (r.score > dd.best) dd.best = r.score; r.modeBest = dd.best; if (!dd.reward) { dd.reward = true; d.wallet += 75; r.dailyReward = 75; }
      const keys = Object.keys(d.daily).sort(); while (keys.length > 14) delete d.daily[keys.shift()]; }
    this.achieve({ run: r, done });
    this.store.save();
  }
  complete() {
    const d = this.store.d, r = this.run, p = this.player, sp = this.spawner; if (this.state === 'complete') return;
    p.victory = true; p.state = 'victory'; p.t = 0; this.state = 'complete'; r.deadT = 0; this.input.active = false; this.input.release();
    const pct = r.crystals / Math.max(1, sp.spawnedC); r.pct = pct;
    r.stars = 1 + (pct >= .6 ? 1 : 0) + (pct >= .85 && r.hits === 0 ? 1 : 0);
    const L = this.store.level(r.lv.id), first = L.clears === 0;
    r.rewards = { shards: 60 + 40 * r.stars + (first ? 100 : 0), first };
    d.wallet += r.rewards.shards;
    L.clears++; L.stars = Math.max(L.stars, r.stars); if (!L.time || r.real < L.time) L.time = r.real; d.stats.cleared++;
    r.unlockedLevel = null; if (r.idx + 1 < LEVELS.length && d.unlocked < r.idx + 1) { d.unlocked = r.idx + 1; r.unlockedLevel = LEVELS[r.idx + 1].name; }
    this.audio.stopMusic(); this.endRun(true);
    this.audio.sfx('complete');
  }
}
