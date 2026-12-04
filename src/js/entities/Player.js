// Player physics and state machine. World support (ground / platforms / gaps) comes from the Spawner.
import { GROUND, PX, PHYS } from '../core/Config.js';
export class Player {
  constructor() { this.reset({}); }
  reset(o) {
    Object.assign(this, { x: PX, y: GROUND, vy: 0, on: true, jumps: 0, maxJumps: 2, coy: 0, buf: 0, slide: false, slideT: 0, landT: 0, phase: 0, state: 'idle', stateT: 0,
      lives: o.lives || 1, invuln: 0, shield: false, magnet: 0, boost: 0, dash: 0, chrono: 0, cd: 0, cdMax: o.cd || 10, dead: false, victory: false, squash: 0, flipT: 0, t: 0, ev: [], spinT: 0, char: 'vex' });
  }
  get h() { return this.slide ? 26 : 52; }
  box(f = 0) { const w = 11 - f * .5; return { x: this.x - w, y: this.y - this.h + f, w: w * 2, h: this.h - f }; }
  demo(dt, speed) { this.t += dt; this.y = GROUND; this.on = true; this.state = 'run'; this.phase += dt * speed / 38; }
  update(dt, jh, sh, sp, speed) {
    this.t += dt; this.stateT += dt; if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 5); if (this.flipT > 0) this.flipT -= dt;
    if (this.dead) { this.vy += PHYS.gravity * dt; this.y += this.vy * dt; if (!this.fallDead && this.y > GROUND) { this.y = GROUND; this.vy = 0; } this.spinT += dt; return; }
    if (this.victory) { this.state = 'victory'; return; }
    if (this.buf > 0) this.buf -= dt; if (this.coy > 0) this.coy -= dt; if (this.landT > 0) this.landT -= dt; if (this.invuln > 0) this.invuln -= dt;
    if (this.magnet > 0) this.magnet -= dt; if (this.boost > 0) this.boost -= dt; if (this.dash > 0) this.dash -= dt;
    if (sh && this.on && !this.slide) { this.slide = true; this.slideT = PHYS.slideMin; this.ev.push('slide'); }
    if (this.slide) { this.slideT -= dt; if (!this.on || (!sh && this.slideT <= 0)) this.slide = false; }
    if (this.buf > 0) {
      if (this.on || this.coy > 0) { this.vy = -PHYS.jump; this.on = false; this.coy = 0; this.jumps = 1; this.buf = 0; this.slide = false; this.ev.push('jump'); }
      else if (this.jumps < this.maxJumps) { this.vy = -PHYS.djump; this.jumps = this.maxJumps; this.buf = 0; this.flipT = .42; this.ev.push('djump'); }
    }
    if (this.dash > 0) this.vy = 0;
    else { let g = PHYS.gravity; if (this.vy < 0 && !jh) g *= PHYS.cut; if (!this.on && sh && this.vy > -150) g = PHYS.fastFall; this.vy = Math.min(PHYS.maxFall, this.vy + g * dt); }
    const py = this.y; this.y += this.vy * dt;
    let s = null;
    if (this.on) s = sp.support(this.x, this.y - 10, this.y + 10);
    else if (this.vy >= 0) s = sp.support(this.x, py, this.y);
    if (s !== null) {
      if (!this.on) { this.ev.push(this.vy > 500 ? 'land' : 'softland'); this.landT = .13; this.squash = 1; }
      this.y = s; this.vy = 0; this.on = true; this.jumps = 0;
    } else if (this.on) { this.on = false; this.coy = PHYS.coyote; this.jumps = Math.max(this.jumps, 1); }
    this.phase += dt * speed / 38;
    this.state = this.dash > 0 ? 'dash' : this.slide ? 'slide' : !this.on ? (this.vy < 0 ? 'jump' : 'fall') : this.landT > 0 ? 'land' : speed < 40 ? 'idle' : 'run';
  }
}
