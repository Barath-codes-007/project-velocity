// Obstacle / collectible manager. Builds procedural patterns from a seeded RNG (campaign stages are deterministic).
import { W, GROUND, PX, clamp, lerp } from '../core/Config.js';

const U = s => Math.max(380, s.speed * .72); // reaction-safe spacing inside multi-part patterns
const PAT = {
  block(s, x, d) { const n = d > .35 && s.rng() < .45 ? 2 : 1; for (let i = 0; i < n; i++) { const bx = x + i * (s.speed * .62 + s.rng() * 50); s.block(bx, 42 + s.rng() * 14); s.arc(bx + 23, 5, 110); } return n > 1 ? s.speed * .62 + 110 : 60; },
  spikes(s, x, d) { const n = 1 + Math.floor(s.rng() * (d > .5 ? 3 : 2)); s.spike(x, n); s.arc(x + 20 * n, 5, 110); return 40 * n; },
  tallwall(s, x) { s.wall(x); s.arc(x + 20, 6, 200); return 40; },
  drone(s, x, d) { s.drone(x, d > .3); s.row(x - 10, GROUND - 16, 4, 30); return 70; },
  droneBlock(s, x) { const u = U(s); s.block(x, 50); s.arc(x + 23, 4, 110); s.drone(x + u, true); s.row(x + u - 20, GROUND - 16, 4, 30); return u + 80; },
  gap(s, x) { const w = clamp(s.speed * .42, 150, 300); s.gap(x, w); s.arc(x + w / 2, 6, 120); return w; },
  gapPlat(s, x) { const w = clamp(s.speed * .8, 300, 520); s.gap(x, w); s.plat(x + w / 2 - 70, 140, GROUND - 100, s.lv.id === 'jungle' ? 22 : 0); s.row(x + w / 2 - 45, GROUND - 130, 4, 30); return w; },
  platRoute(s, x) { s.spike(x + 40, 3); s.plat(x, 200, GROUND - 100, 0); s.row(x + 30, GROUND - 130, 5, 32); return 200; },
  laser(s, x, d) { const u = U(s); s.laser(x); s.row(x - 90, GROUND - 30, 3, 30); if (d > .5) s.laser(x + u); return d > .5 ? u + 60 : 60; },
  laserBlock(s, x) { const u = U(s); s.block(x, 50); s.laser(x + u); return u + 60; },
  fall(s, x) { s.fall(x, s.lv.fall || 'meteor'); s.arc(x + 25, 4, 100); return 70; },
  fallCombo(s, x) { const u = U(s); s.fall(x, s.lv.fall || 'meteor'); s.spike(x + u, 2); s.arc(x + u + 20, 4, 110); return u + 80; },
  gauntlet(s, x) { const u = U(s) * 1.05; s.block(x, 50); s.arc(x + 23, 4, 110); s.drone(x + u, true); s.laser(x + u * 2); s.spike(x + u * 3, 2); s.arc(x + u * 3 + 20, 4, 110); s.fall(x + u * 4.2, 'meteor'); return u * 4.2 + 60; }
};

export class Spawner {
  constructor() { this.obs = []; this.items = []; this.events = []; this.speed = 400; this.lv = null; this.rng = Math.random; this.seen = new Set(); this.cursor = 0; this.spawnedC = 0; this.sincePw = 0; this.onFirst = null; }
  reset(rng, lv) { this.obs.length = 0; this.items.length = 0; this.events.length = 0; this.rng = rng; this.lv = lv; this.cursor = W + 400; this.spawnedC = 0; this.sincePw = 0; this.seen.clear(); }
  clear() { this.obs.length = 0; this.items.length = 0; }
  add(o) { o.t = 0; o.mg = 999; this.obs.push(o); return o; }
  block(x, h = 50, w = 46) { return this.add({ k: 'block', x, y: GROUND - h, w, h }); }
  spike(x, n = 1) { return this.add({ k: 'spike', x, y: GROUND - 34, w: 40 * n, h: 34, n }); }
  wall(x) { return this.add({ k: 'wall', x, y: GROUND - 170, w: 40, h: 170 }); }
  drone(x, bob) { const y = GROUND - 72; return this.add({ k: 'drone', x, y, y0: y, w: 64, h: 32, amp: bob ? 10 : 0, ph: this.rng() * 6 }); }
  gap(x, w) { return this.add({ k: 'gap', x, y: GROUND, w, h: 0 }); }
  plat(x, w, top, amp) { return this.add({ k: 'plat', x, y: top, y0: top, w, h: 16, amp: amp || 0, ph: this.rng() * 6 }); }
  laser(x, period = 2.3) { return this.add({ k: 'laser', x, y: GROUND - 130, w: 14, h: 130, period, on: false, warn: false, off: this.rng() * period }); }
  fall(x, mode) { const ic = mode === 'icicle'; return this.add({ k: 'fall', x, y: -100, w: ic ? 26 : 50, h: ic ? 66 : 50, mode, st: 'wait', vy: 0 }); }
  cr(x, y) { this.items.push({ t: 'c', x, y, ph: this.rng() * 6 }); this.spawnedC++; }
  row(x, y, n, g = 36) { for (let i = 0; i < n; i++) this.cr(x + i * g, y); }
  arc(cx, n, peak) { const half = (n - 1) / 2; for (let i = 0; i < n; i++) { const u = (i - half) / Math.max(1, half); this.cr(cx + (i - half) * 38, GROUND - 28 - peak * (1 - u * u)); } }
  pw(x, y, k) { this.items.push({ t: 'p', k, x, y, ph: 0 }); }

  support(x, y0, y1) {
    let best = null, ground = true;
    for (const b of this.obs) {
      if (b.k === 'gap') { if (x > b.x + 10 && x < b.x + b.w - 10) ground = false; }
      else if (b.k === 'plat' && x > b.x - 6 && x < b.x + b.w + 6) { const s = b.y; if (y0 <= s + 1 && y1 >= s - .01 && (best === null || s < best)) best = s; }
    }
    if (ground && y0 <= GROUND + 1 && y1 >= GROUND - .01 && (best === null || GROUND < best)) best = GROUND;
    return best;
  }

  update(dt, speed, prog, spawn, lv, react) {
    this.speed = speed; this.lv = lv; const dx = speed * dt, o = this.obs;
    for (let i = o.length - 1; i >= 0; i--) {
      const b = o[i]; b.x -= dx; b.t += dt;
      switch (b.k) {
        case 'drone': case 'plat': if (b.amp) b.y = b.y0 + Math.sin(b.t * (b.k === 'plat' ? 1.7 : 2.6) + b.ph) * b.amp; break;
        case 'laser': { const ph = (b.t + b.off) % b.period; const was = b.on; b.on = ph < b.period * .5; b.warn = !b.on && b.period - ph < .38; if (b.on && !was && b.x < W && b.x > 0) this.events.push({ t: 'zap', x: b.x }); break; }
        case 'fall':
          if (b.st === 'wait' && b.x <= PX + 210 + speed * .5) { b.st = 'fall'; b.vy = b.mode === 'icicle' ? 1200 : 1000; this.events.push({ t: 'warn' }); }
          else if (b.st === 'fall') { b.y += b.vy * dt; if (b.y >= GROUND - b.h) { b.y = GROUND - b.h; b.st = 'ground'; this.events.push({ t: 'impact', x: b.x + b.w / 2, mode: b.mode }); } }
          break;
      }
      if (b.x + b.w < -140) { o[i] = o[o.length - 1]; o.pop(); }
    }
    const it = this.items;
    for (let i = it.length - 1; i >= 0; i--) { const q = it[i]; q.x -= dx; q.ph += dt * 5; if (q.x < -60) { it[i] = it[it.length - 1]; it.pop(); } }
    this.cursor -= dx;
    let guard = 0; while (spawn && this.cursor < W + 240 && guard++ < 4) this.spawnPattern(prog, react);
  }

  spawnPattern(prog, react) {
    const lv = this.lv, pool = [], late = prog > .4;
    for (const k in lv.pats) if (lv.pats[k] > 0 && PAT[k]) pool.push([k, lv.pats[k]]);
    if (late) for (const k in lv.late) if (PAT[k]) pool.push([k, lv.late[k]]);
    let tot = 0; for (const p of pool) tot += p[1]; let r = this.rng() * tot, name = pool[0][0];
    for (const p of pool) { r -= p[1]; if (r <= 0) { name = p[0]; break; } }
    const x = Math.max(this.cursor, W + 60), len = PAT[name](this, x, prog);
    const space = Math.max(300, this.speed * lerp(lv.react[0], lv.react[1], clamp(prog, 0, 1)) * react);
    this.cursor = x + len + space;
    if (!this.seen.has(name)) { this.seen.add(name); if (this.onFirst) this.onFirst(name); }
    this.sincePw++;
    if ((this.sincePw >= 3 && this.rng() < .35) || this.sincePw >= 7) { const k = ['magnet', 'shield', 'boost'][Math.floor(this.rng() * 3)]; this.pw(x + len + space * .5, GROUND - 70, k); this.sincePw = 0; }
  }
}
