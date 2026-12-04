// DOM UI: menus, HUD, overlays, toasts. Rendering is plain template strings + event delegation.
import { CHARS, SKINS, DIFF, palette } from '../core/Config.js';
import { LEVELS } from '../levels/levels.js';
import { LIST } from '../systems/Achievements.js';
import { drawPlayer } from '../entities/PlayerSprite.js';

const $ = id => document.getElementById(id);
const fmt = n => Math.floor(n).toLocaleString('en-US');
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export class UI {
  constructor(game, store, audio) {
    this.g = game; this.s = store; this.a = audio; this.root = $('screen'); this.cur = ''; this.back = 'menu'; this.cache = {}; this.pv = null;
    this.root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; this.act(b.dataset.act, b.dataset); });
    this.root.addEventListener('input', e => { const t = e.target; if (t.dataset.set) this.setVal(t.dataset.set, t.type === 'range' ? t.value / 100 : t.checked, false); });
    this.root.addEventListener('change', e => { const t = e.target; if (t.dataset.set) { this.setVal(t.dataset.set, t.type === 'range' ? t.value / 100 : t.checked, true); } });
    $('h-pause').addEventListener('click', () => { this.a.sfx('click'); game.togglePause(); });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && this.cur === 'gameover') { this.act('retry'); } });
  }
  d() { return this.s.d; }
  // ---------- screen management ----------
  show(name, data) {
    this.stopPreview(); this.cur = name; this.data = data;
    this.root.className = 'on ' + name; this.root.innerHTML = this['r_' + name](data);
    if (name === 'chars') this.startPreview();
    if (name === 'gameover' || name === 'complete') { $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); } else if (name === 'pause' || name === 'settings' && this.g.state === 'paused') $('hud').classList.remove('hidden');
    const f = this.root.querySelector('[data-focus]'); if (f) f.focus({ preventScroll: true });
  }
  hide() { this.stopPreview(); this.cur = ''; this.root.className = ''; this.root.innerHTML = ''; }
  fade(cb) { const f = $('fade'); f.classList.add('show'); setTimeout(() => { cb(); f.classList.remove('show'); }, 220); }
  toast(title, sub, quick) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = '<b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : ''); $('toasts').appendChild(t); setTimeout(() => t.remove(), quick ? 1600 : 3400); }
  banner(a, b, c, ms) { const el = $('banner'); el.innerHTML = '<small>' + a + '</small><h2>' + b + '</h2><p>' + (c || '') + '</p>'; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(this._bt); this._bt = setTimeout(() => el.classList.remove('on'), ms); }
  hud(on) { $('hud').classList.toggle('hidden', !on); const touch = on && (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window); $('touch').classList.toggle('hidden', !touch); }
  // ---------- actions ----------
  act(a, ds = {}) {
    const g = this.g, d = this.d(); this.a.unlock();
    if (a === 'back') this.a.sfx('back'); else this.a.sfx('click');
    switch (a) {
      case 'menu': this.fade(() => g.toMenu()); break;
      case 'continue': this.fade(() => g.startCampaign(Math.min(d.unlocked, LEVELS.length - 1))); break;
      case 'play': this.fade(() => g.startCampaign(+ds.i)); break;
      case 'endless': this.fade(() => g.startEndless()); break;
      case 'daily': this.fade(() => g.startDaily()); break;
      case 'retry': case 'restart': this.fade(() => g.restart()); break;
      case 'next': this.fade(() => g.startCampaign(g.run.idx + 1)); break;
      case 'resume': g.resume(); break;
      case 'levels': case 'chars': case 'ach': case 'stats': case 'how': this.back = 'menu'; this.show(a); break;
      case 'settings': this.back = g.state === 'paused' ? 'pause' : 'menu'; this.show('settings'); break;
      case 'back': this.show(this.back); break;
      case 'pickchar': this.pickChar(ds.id); break;
      case 'pickskin': this.pickSkin(ds.id); break;
      case 'diff': d.settings.difficulty = ds.v; this.s.save(); this.show('settings'); break;
      case 'toggle': { const k = ds.k; if (k === 'quality') d.settings.quality = d.settings.quality === 'high' ? 'low' : 'high'; else d.settings[k] = !d.settings[k]; this.s.save(); this.a.apply(); g.renderer.setQuality(d.settings.quality); this.show('settings'); break; }
      case 'reset': this.root.insertAdjacentHTML('beforeend', '<div class="modal"><div class="panel"><h3>Reset all progress?</h3><p>This permanently erases stages, crystals, unlocks, achievements, statistics and ghosts. Settings are kept.</p><div class="row"><button class="btn" data-act="reset-no" data-focus>Cancel</button><button class="btn danger" data-act="reset-yes">Erase everything</button></div></div></div>'); this.root.querySelector('.modal [data-focus]').focus(); break;
      case 'reset-no': this.show('settings'); break;
      case 'reset-yes': this.s.reset(); g.toMenu(); this.toast('Progress reset', 'Fresh start'); break;
    }
  }
  setVal(k, v, commit) { const s = this.d().settings; if (k === 'mute') s.mute = v; else s[k] = v; this.a.apply(); const l = this.root.querySelector('[data-out="' + k + '"]'); if (l) l.textContent = Math.round(v * 100) + '%'; if (commit) this.s.save(); }
  pickChar(id) {
    const d = this.d(), c = CHARS[id]; if (!c) return;
    if (d.owned.chars.includes(id)) { d.char = id; this.g.player.char = id; }
    else if (d.wallet >= c.cost) { d.wallet -= c.cost; d.owned.chars.push(id); d.char = id; this.a.sfx('buy'); this.g.achieve({}); }
    else { this.toast('Not enough crystals', 'Need ' + fmt(c.cost - d.wallet) + ' more'); return; }
    this.s.save(); this.show('chars');
  }
  pickSkin(id) {
    const d = this.d(), k = SKINS[id]; if (!k) return;
    if (d.owned.skins.includes(id)) d.skin = id;
    else if (d.wallet >= k.cost) { d.wallet -= k.cost; d.owned.skins.push(id); d.skin = id; this.a.sfx('buy'); this.g.achieve({}); }
    else { this.toast('Not enough crystals', 'Need ' + fmt(k.cost - d.wallet) + ' more'); return; }
    this.s.save(); this.show('chars');
  }
  // ---------- screens ----------
  logo() { return '<img class="logo" src="src/assets/images/logo.svg" alt="PROJECT VELOCITY" width="560" height="150">'; }
  top(title) { return '<header><button class="btn sm" data-act="back" data-focus>◀ Back</button><h2>' + title + '</h2><div class="wallet"><i class="gem"></i>' + fmt(this.d().wallet) + '</div></header>'; }
  r_menu() {
    const d = this.d(), n = Math.min(d.unlocked, LEVELS.length - 1), all = d.levels.final && d.levels.final.clears > 0;
    return '<div class="menu">' + this.logo() + '<div class="wallet top"><i class="gem"></i>' + fmt(d.wallet) + '</div>' +
      '<div class="mbtns"><button class="btn pri" data-act="continue" data-focus>▶ PLAY<small>Stage ' + (n + 1) + ' · ' + LEVELS[n].name + '</small></button>' +
      '<div class="grid2"><button class="btn" data-act="levels">Level Select</button><button class="btn" data-act="chars">Characters</button>' +
      '<button class="btn" data-act="endless">Endless Mode</button><button class="btn" data-act="daily">Daily Challenge</button>' +
      '<button class="btn" data-act="ach">Achievements</button><button class="btn" data-act="stats">Statistics</button>' +
      '<button class="btn" data-act="settings">Settings</button><button class="btn" data-act="how">How to Play</button></div></div>' +
      '<footer>Best score <b>' + fmt(d.best) + '</b>' + (all ? ' · <b>Campaign complete</b>' : '') + ' · Developed by Barath</footer></div>';
  }
  r_levels() {
    const d = this.d();
    return this.top('Level Select') + '<div class="lvls">' + LEVELS.map((l, i) => {
      const L = d.levels[l.id] || { best: 0, stars: 0 }, lock = i > d.unlocked;
      return '<button class="lvl' + (lock ? ' lock' : '') + '" data-act="play" data-i="' + i + '"' + (lock ? ' disabled' : '') + ' style="--a:' + l.pal.acc + ';--b:' + l.pal.sB + ';--t:' + l.pal.sT + '">' +
        '<span class="n">' + (i + 1) + '</span><b>' + l.name + '</b><em>' + (lock ? 'LOCKED — clear stage ' + i : l.tag) + '</em>' +
        '<span class="st">' + (lock ? '—' : stars(L.stars)) + '</span><small>' + (lock ? '' : (L.best ? 'Best ' + fmt(L.best) : l.goal + ' m')) + '</small></button>';
    }).join('') + '</div>';
  }
  r_chars() {
    const d = this.d();
    return this.top('Characters & Skins') + '<div class="chars">' + Object.keys(CHARS).map(id => {
      const c = CHARS[id], own = d.owned.chars.includes(id), sel = d.char === id;
      return '<div class="card' + (sel ? ' sel' : '') + '"><canvas class="pv" data-ch="' + id + '" width="150" height="150"></canvas><h3>' + c.name + '</h3><em>' + c.role + '</em><p><b>' + c.ability + '</b> — ' + c.desc + '</p>' +
        '<button class="btn sm ' + (sel ? 'pri' : '') + '" data-act="pickchar" data-id="' + id + '">' + (sel ? 'Selected' : own ? 'Select' : 'Unlock · ' + c.cost + ' ◆') + '</button></div>';
    }).join('') + '</div><div class="skins"><b>Skins</b>' + Object.keys(SKINS).map(id => {
      const k = SKINS[id], own = d.owned.skins.includes(id), sel = d.skin === id, pal = palette(d.char, id);
      return '<button class="skin' + (sel ? ' sel' : '') + (own ? '' : ' locked') + '" data-act="pickskin" data-id="' + id + '"><i style="background:linear-gradient(135deg,' + pal.p + ',' + pal.s + ')"></i>' + k.name + '<small>' + (sel ? 'Equipped' : own ? 'Equip' : k.cost + ' ◆') + '</small></button>';
    }).join('') + '</div>';
  }
  r_ach() {
    const d = this.d(), n = LIST.filter(a => d.achievements[a.id]).length;
    return this.top('Achievements · ' + n + '/' + LIST.length) + '<div class="achs">' + LIST.map(a => '<div class="ach' + (d.achievements[a.id] ? ' got' : '') + '"><i>' + (d.achievements[a.id] ? '★' : '☆') + '</i><b>' + a.name + '</b><span>' + a.desc + '</span></div>').join('') + '</div>';
  }
  r_stats() {
    const s = this.d().stats, d = this.d(), cl = LEVELS.filter(l => d.levels[l.id] && d.levels[l.id].clears > 0).length;
    const row = (k, v) => '<div class="stat"><span>' + k + '</span><b>' + v + '</b></div>';
    return this.top('Statistics') + '<div class="stats">' + row('Best score', fmt(d.best)) + row('Total runs', fmt(s.runs)) + row('Total distance', fmt(s.distance) + ' m') + row('Longest run', fmt(s.bestDistance) + ' m') +
      row('Crystals collected', fmt(s.crystals)) + row('Crashes', fmt(s.deaths)) + row('Near misses', fmt(s.nearMisses)) + row('Jumps', fmt(s.jumps)) + row('Best combo', 'x' + s.bestCombo) +
      row('Stages cleared', cl + ' / ' + LEVELS.length) + row('Endless best', fmt(s.endlessBest) + ' m') + row('Time played', mmss(s.time)) + '</div>';
  }
  r_settings() {
    const st = this.d().settings, sl = (k, l) => '<label class="set"><span>' + l + '</span><input type="range" min="0" max="100" value="' + Math.round(st[k] * 100) + '" data-set="' + k + '"><b data-out="' + k + '">' + Math.round(st[k] * 100) + '%</b></label>';
    const tg = (k, l, on, t1, t2) => '<div class="set"><span>' + l + '</span><button class="btn sm' + (on ? ' pri' : '') + '" data-act="toggle" data-k="' + k + '">' + (on ? t1 : t2) + '</button></div>';
    return this.top('Settings') + '<div class="sets">' + sl('master', 'Master volume') + sl('music', 'Music volume') + sl('sfx', 'Effects volume') +
      '<label class="set"><span>Mute all</span><input type="checkbox" data-set="mute"' + (st.mute ? ' checked' : '') + '></label>' +
      '<div class="set"><span>Difficulty</span><div class="seg">' + Object.keys(DIFF).map(k => '<button class="btn sm' + (st.difficulty === k ? ' pri' : '') + '" data-act="diff" data-v="' + k + '">' + DIFF[k].label + '</button>').join('') + '</div></div>' +
      tg('shake', 'Screen shake', st.shake, 'On', 'Off') + tg('ghost', 'Ghost of best run', st.ghost, 'On', 'Off') + tg('quality', 'Effects quality', st.quality === 'high', 'High', 'Low (faster)') +
      '<div class="set"><span>Progress</span><button class="btn sm danger" data-act="reset">Reset progress…</button></div>' +
      (this.s.ok ? '' : '<p class="warn">Browser storage is unavailable — progress will not be saved.</p>') + '</div>';
  }
  r_how() {
    return this.top('How to Play') + '<div class="how"><div><h3>Controls</h3><table>' +
      '<tr><td><kbd>Space</kbd> <kbd>↑</kbd> <kbd>W</kbd></td><td>Jump — hold for height, press again to double-jump</td></tr><tr><td><kbd>S</kbd> <kbd>↓</kbd></td><td>Slide (in air: fast-fall)</td></tr>' +
      '<tr><td><kbd>Shift</kbd> <kbd>E</kbd></td><td>Character ability</td></tr><tr><td><kbd>P</kbd> <kbd>Esc</kbd></td><td>Pause</td></tr><tr><td><kbd>R</kbd></td><td>Restart stage</td></tr><tr><td><kbd>M</kbd></td><td>Mute</td></tr>' +
      '<tr><td>Touch</td><td>Tap = jump · swipe down = slide · on-screen buttons</td></tr></table></div><div><h3>Tips</h3><ul>' +
      '<li>Collect crystals in a row to build a <b>combo</b> up to x8.</li><li><b>Near misses</b> (a hair’s breadth from a hazard) award bonus points.</li>' +
      '<li><b>Magnet</b> pulls crystals, <b>Shield</b> absorbs a hit, <b>2x</b> doubles score.</li><li>Clear a stage for 1–3 stars: collect 60% / 85% of crystals, 3 stars needs no hits.</li>' +
      '<li>Each stage introduces a new hazard. A faint <b>ghost</b> replays your best run.</li><li><b>Daily Challenge</b> is the same seeded course for everyone today.</li></ul></div></div>';
  }
  r_pause() {
    return '<div class="panel pausep"><h2>PAUSED</h2><button class="btn pri" data-act="resume" data-focus>Resume</button><button class="btn" data-act="restart">Restart</button><button class="btn" data-act="settings">Settings</button><button class="btn" data-act="menu">Main Menu</button></div>';
  }
  r_gameover(r) {
    const d = this.d(), pct = r.mode === 'campaign' ? Math.min(100, Math.floor(r.dist / r.goal * 100)) : null;
    return '<div class="panel result"><small>' + r.cause + '</small><h2 class="bad">CRASHED</h2>' + (r.newBest ? '<div class="newbest">NEW BEST!</div>' : '') +
      '<div class="rgrid"><div><span>Score</span><b>' + fmt(r.score) + '</b></div><div><span>Best</span><b>' + fmt(d.best) + '</b></div><div><span>Distance</span><b>' + fmt(r.dist) + ' m</b></div><div><span>Crystals</span><b>' + r.crystals + '</b></div></div>' +
      (pct !== null ? '<div class="pbar"><i style="width:' + pct + '%"></i></div><small>' + pct + '% of ' + r.lv.name + '</small>' : '') +
      (r.dailyReward ? '<p class="ok">Daily bonus +' + r.dailyReward + ' ◆</p>' : '') +
      '<div class="row"><button class="btn pri" data-act="retry" data-focus>Retry ⏎</button><button class="btn" data-act="menu">Menu</button></div></div>';
  }
  r_complete(r) {
    const d = this.d(), last = r.idx >= LEVELS.length - 1, rw = r.rewards;
    return '<div class="panel result"><small>' + r.lv.name + '</small><h2 class="good">' + (last ? 'VELOCITY ACHIEVED' : 'STAGE COMPLETE') + '</h2><div class="starsbig">' + [0, 1, 2].map(i => '<i class="' + (i < r.stars ? 'on' : '') + '" style="animation-delay:' + (.2 + i * .25) + 's">★</i>').join('') + '</div>' +
      (r.newBest ? '<div class="newbest">NEW BEST!</div>' : '') +
      '<div class="rgrid"><div><span>Score</span><b>' + fmt(r.score) + '</b></div><div><span>Time</span><b>' + mmss(r.real) + '</b></div><div><span>Crystals</span><b>' + r.crystals + ' (' + Math.round(r.pct * 100) + '%)</b></div><div><span>Hits taken</span><b>' + r.hits + '</b></div></div>' +
      '<p class="ok">Reward: +' + rw.shards + ' ◆' + (rw.first ? ' (first-clear bonus)' : '') + '</p>' + (r.unlockedLevel ? '<p class="ok">Unlocked: ' + r.unlockedLevel + '</p>' : '') +
      (last ? '<p>You cleared every stage. Try Endless Mode and the Daily Challenge!</p>' : '') +
      '<div class="row">' + (last ? '' : '<button class="btn pri" data-act="next" data-focus>Next Stage ▶</button>') + '<button class="btn" data-act="retry"' + (last ? ' data-focus' : '') + '>Replay</button><button class="btn" data-act="menu">Menu</button></div></div>';
  }
  // ---------- character preview ----------
  startPreview() {
    const cvs = [...this.root.querySelectorAll('canvas.pv')], d = this.d(); let t = 0; this.pvOn = true;
    const tick = () => { if (!this.pvOn) return; t += .016;
      for (const cv of cvs) { const c = cv.getContext('2d'); c.clearRect(0, 0, 150, 150); c.save(); c.translate(75, 135); c.scale(1.7, 1.7); const id = cv.dataset.ch;
        drawPlayer(c, { x: 0, y: 0, state: 'run', phase: t * 11, t, vy: 0, squash: 0, flipT: 0, invuln: 0 }, palette(id, d.owned.chars.includes(id) || true ? d.skin : 'default'), id); c.restore(); }
      this.pv = requestAnimationFrame(tick); };
    tick();
  }
  stopPreview() { this.pvOn = false; if (this.pv) cancelAnimationFrame(this.pv); this.pv = null; }
  // ---------- HUD ----------
  set(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; const el = $(id); if (el) el.textContent = v; } }
  frame(g) {
    const r = g.run; if (!r || g.state === 'menu') return; const p = g.player;
    this.set('h-score', fmt(r.score)); this.set('h-dist', fmt(r.dist)); this.set('h-cry', String(r.crystals));
    this.set('h-stage', r.mode === 'campaign' ? 'STAGE ' + (r.idx + 1) + ' · ' + r.lv.name : (r.mode === 'daily' ? 'DAILY · ' : 'ENDLESS · ') + r.lv.name);
    const pr = r.mode === 'campaign' ? r.dist / r.goal : (r.dist % 900) / 900; const w = Math.min(100, pr * 100).toFixed(1) + '%'; if (this.cache.pr !== w) { this.cache.pr = w; $('h-prog').style.width = w; }
    const cb = r.combo > 1 ? 'x' + r.combo : ''; if (this.cache.cb !== cb) { this.cache.cb = cb; const el = $('h-combo'); el.textContent = cb; el.classList.toggle('on', !!cb); }
    const cw = r.combo > 1 ? Math.min(100, r.comboT / 2.2 * 100).toFixed(0) + '%' : '0%'; if (this.cache.cw !== cw) { this.cache.cw = cw; $('h-combo').style.setProperty('--t', cw); }
    const lv = '♥'.repeat(Math.max(0, p.lives)); this.set('h-lives', lv);
    const sig = (p.shield ? 1 : 0) + '|' + Math.ceil(p.magnet) + '|' + Math.ceil(p.boost);
    if (this.cache.pw !== sig) { this.cache.pw = sig; $('h-pw').innerHTML = (p.shield ? '<span class="pw sh">SHIELD</span>' : '') + (p.magnet > 0 ? '<span class="pw mg">MAGNET ' + Math.ceil(p.magnet) + '</span>' : '') + (p.boost > 0 ? '<span class="pw bo">2x ' + Math.ceil(p.boost) + '</span>' : ''); }
    const c = CHARS[r.char], ready = p.cd <= 0, pc = ready ? 100 : Math.round((1 - p.cd / p.cdMax) * 100);
    this.set('h-abn', c.ability + (ready ? ' · READY' : '')); if (this.cache.abp !== pc) { this.cache.abp = pc; $('h-abf').style.width = pc + '%'; $('h-ab').classList.toggle('ready', ready); }
    const ht = g.hintT > 0 ? g.hint : ''; if (this.cache.hint !== ht) { this.cache.hint = ht; const el = $('h-hint'); el.textContent = ht; el.classList.toggle('on', !!ht); }
  }
}
