// Pooled particle system: fixed-size ring buffer, zero allocations during play.
export class Particles {
  constructor(n = 360) { this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, g: 0, s: 2, col: '#fff', t: 0, w: 0 })); this.scale = 1; }
  // t: 0 square, 1 circle, 2 streak. w: how strongly it is dragged by world scroll.
  emit(x, y, vx, vy, life, s, col, t = 0, g = 0, w = 0) {
    if (this.scale < 1 && Math.random() > this.scale) return;
    const q = this.p[this.i]; this.i = (this.i + 1) % this.n;
    q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = q.max = life; q.s = s; q.col = col; q.t = t; q.g = g; q.w = w;
  }
  burst(x, y, n, col, sp = 220, life = .5, g = 600) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, v = sp * (.3 + Math.random() * .7); this.emit(x, y, Math.cos(a) * v, Math.sin(a) * v - 60, life * (.6 + Math.random() * .6), 2 + Math.random() * 2.5, col, 0, g); } }
  update(dt, speed) { for (let k = 0; k < this.n; k++) { const q = this.p[k]; if (q.life <= 0) continue; q.life -= dt; q.vy += q.g * dt; q.x += (q.vx - speed * q.w) * dt; q.y += q.vy * dt; } }
  draw(c) {
    for (let k = 0; k < this.n; k++) {
      const q = this.p[k]; if (q.life <= 0) continue;
      c.globalAlpha = Math.min(1, q.life / q.max * 1.4); c.fillStyle = q.col; c.strokeStyle = q.col;
      if (q.t === 0) c.fillRect(q.x, q.y, q.s, q.s);
      else if (q.t === 1) { c.beginPath(); c.arc(q.x, q.y, q.s, 0, 6.283); c.fill(); }
      else { c.lineWidth = Math.max(1, q.s * .5); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .035, q.y - q.vy * .035); c.stroke(); }
    }
    c.globalAlpha = 1;
  }
  clear() { for (const q of this.p) q.life = 0; }
}
