// Shared constants, tuning values and small helpers.
export const W = 960, H = 540, GROUND = 440, PX = 170, PX_PER_M = 40;
export const PHYS = { gravity: 2500, jump: 880, djump: 780, cut: 2.6, fastFall: 3600, slideMin: .42, coyote: .09, buffer: .12, maxFall: 1600 };
export const DIFF = {
  easy:   { label: 'Easy',   lives: 2, speed: .88, forgive: 7, react: 1.12 },
  normal: { label: 'Normal', lives: 1, speed: 1,   forgive: 3, react: 1 },
  hard:   { label: 'Hard',   lives: 1, speed: 1.12, forgive: 0, react: .9 }
};
export const CHARS = {
  vex:  { name: 'VEX',  role: 'Balanced runner',    ability: 'Chrono Focus',  desc: 'Slows time for 2.6 seconds.', cost: 0,   cd: 14 },
  nova: { name: 'NOVA', role: 'Aggressive sprinter', ability: 'Phase Dash',    desc: 'Blast through hazards and hover across gaps.', cost: 250, cd: 8 },
  kilo: { name: 'KILO', role: 'Heavy defender',      ability: 'Aegis Barrier', desc: 'Raises a shield and shatters nearby hazards.', cost: 500, cd: 16 }
};
export const SKINS = {
  default: { name: 'Signature', cost: 0 },
  ember:   { name: 'Ember',  cost: 120, p: '#ff7a3c', s: '#ffd166' },
  toxic:   { name: 'Toxic',  cost: 120, p: '#7dff4f', s: '#e1ff9a' },
  aurora:  { name: 'Aurora', cost: 200, p: '#b78bff', s: '#6df3ff' },
  mono:    { name: 'Mono',   cost: 200, p: '#e8edf7', s: '#9aa7c4' }
};
const BASE = { vex: { p: '#38e8ff', s: '#b6f7ff' }, nova: { p: '#ff3df2', s: '#ffc0fa' }, kilo: { p: '#ffb02e', s: '#ffe6a6' } };
export const palette = (c, s) => (SKINS[s] && SKINS[s].p) ? { p: SKINS[s].p, s: SKINS[s].s } : (BASE[c] || BASE.vex);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
