// Persistent save data (localStorage) with validation: corrupted/missing data falls back to defaults.
import { CHARS, SKINS } from '../core/Config.js';
const KEY = 'project-velocity-save-v1';
export const defaults = () => ({
  v: 1, best: 0, wallet: 0, unlocked: 0, char: 'vex', skin: 'default',
  owned: { chars: ['vex'], skins: ['default'] },
  levels: {}, achievements: {}, daily: {}, ghosts: {},
  settings: { master: .8, music: .6, sfx: .8, mute: false, difficulty: 'normal', shake: true, quality: 'high', ghost: true },
  stats: { runs: 0, distance: 0, crystals: 0, deaths: 0, nearMisses: 0, jumps: 0, time: 0, cleared: 0, bestCombo: 1, bestDistance: 0, endlessBest: 0 }
});
function merge(d, s) {
  if (!s || typeof s !== 'object') return d;
  for (const k in d) {
    if (!(k in s)) continue;
    const dv = d[k], sv = s[k];
    if (Array.isArray(dv)) { if (Array.isArray(sv)) d[k] = sv.filter(x => typeof x === 'string'); }
    else if (dv && typeof dv === 'object') {
      if (Object.keys(dv).length === 0) { if (sv && typeof sv === 'object' && !Array.isArray(sv)) d[k] = sv; }
      else d[k] = merge(dv, sv);
    } else if (typeof dv === typeof sv && (typeof sv !== 'number' || Number.isFinite(sv))) d[k] = sv;
  }
  return d;
}
const num = (v, a, b, f) => (typeof v === 'number' && Number.isFinite(v)) ? Math.min(b, Math.max(a, v)) : f;
function sanitize(d) {
  const s = d.settings;
  s.master = num(s.master, 0, 1, .8); s.music = num(s.music, 0, 1, .6); s.sfx = num(s.sfx, 0, 1, .8);
  if (!['easy', 'normal', 'hard'].includes(s.difficulty)) s.difficulty = 'normal';
  if (!['low', 'high'].includes(s.quality)) s.quality = 'high';
  d.unlocked = Math.floor(num(d.unlocked, 0, 7, 0)); d.wallet = Math.floor(num(d.wallet, 0, 1e9, 0)); d.best = Math.floor(num(d.best, 0, 1e9, 0));
  if (!CHARS[d.char]) d.char = 'vex'; if (!SKINS[d.skin]) d.skin = 'default';
  d.owned.chars = d.owned.chars.filter(c => CHARS[c]); d.owned.skins = d.owned.skins.filter(c => SKINS[c]);
  if (!d.owned.chars.includes('vex')) d.owned.chars.push('vex'); if (!d.owned.skins.includes('default')) d.owned.skins.push('default');
  if (!d.owned.chars.includes(d.char)) d.char = 'vex'; if (!d.owned.skins.includes(d.skin)) d.skin = 'default';
  for (const id in d.levels) { const L = d.levels[id]; if (!L || typeof L !== 'object') { delete d.levels[id]; continue; }
    L.best = num(L.best, 0, 1e9, 0); L.stars = Math.floor(num(L.stars, 0, 3, 0)); L.clears = Math.floor(num(L.clears, 0, 1e6, 0)); L.time = num(L.time, 0, 1e6, 0); }
  for (const id in d.ghosts) { const g = d.ghosts[id]; if (!g || !Array.isArray(g.d) || g.d.length > 7000 || !g.d.every(Number.isFinite)) delete d.ghosts[id]; }
  for (const k in d.stats) d.stats[k] = num(d.stats[k], 0, 1e12, defaults().stats[k]);
  return d;
}
export class Store {
  constructor() { this.ok = true; this.d = this.load(); }
  load() {
    let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { this.ok = false; }
    let src = null; if (raw) { try { src = JSON.parse(raw); } catch (e) { src = null; } }
    return sanitize(merge(defaults(), src));
  }
  save() { if (!this.ok) return; try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { this.ok = false; } }
  reset() { const s = this.d.settings; this.d = defaults(); this.d.settings = s; this.save(); }
  level(id) { return this.d.levels[id] || (this.d.levels[id] = { best: 0, stars: 0, clears: 0, time: 0 }); }
}
