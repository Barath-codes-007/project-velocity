// Procedural character art. All poses are drawn with canvas strokes: idle, run, jump, fall, slide, land, crash, victory (+dash).
const DARK = '#0c1226';
function limb(c, x, y, a1, l1, a2, l2, w, col, trim, al) {
  const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1, fx = kx + Math.sin(a2) * l2, fy = ky + Math.cos(a2) * l2;
  c.globalAlpha *= al; c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
  c.strokeStyle = trim; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
  c.fillStyle = trim; c.beginPath(); c.arc(fx, fy, w * .55, 0, 6.283); c.fill();
  c.globalAlpha /= al;
}
function pose(P) {
  const st = P.state, ph = P.phase, s = Math.sin(ph), co = Math.cos(ph);
  const o = { hip: 26, lean: .16, bl: [0, 0], fl: [0, 0], ba: [0, 0], fa: [0, 0], rot: 0 };
  switch (st) {
    case 'run': { const k = a => Math.max(0, -Math.cos(a)) * 1.0 + .25; const a1 = Math.sin(ph) * 1.0, b1 = Math.sin(ph + Math.PI) * 1.0;
      o.fl = [a1 + .1, a1 - k(ph)]; o.bl = [b1 + .1, b1 - k(ph + Math.PI)]; o.fa = [-s * 1.0 - .1, -s * 1.0 + .9]; o.ba = [s * 1.0 - .1, s * 1.0 + .9]; o.hip = 25 + Math.abs(co) * 1.5; o.lean = .2; break; }
    case 'idle': o.hip = 26 + Math.sin(P.t * 3) * .8; o.lean = .02; o.fl = [.12, .1]; o.bl = [-.12, -.1]; o.fa = [.15, .25]; o.ba = [-.2, -.1]; break;
    case 'jump': o.hip = 24; o.lean = .12; o.fl = [1.05, .15]; o.bl = [-.5, -1.1]; o.fa = [2.4, 2.0]; o.ba = [-2.2, -2.6]; break;
    case 'fall': o.hip = 27; o.lean = .05; o.fl = [.6, .5]; o.bl = [-.5, -.45]; o.fa = [1.9, 2.3]; o.ba = [-1.9, -2.3]; break;
    case 'slide': o.hip = 11; o.lean = -1.15; o.fl = [1.4, 1.3]; o.bl = [1.05, 1.5]; o.fa = [2.2, 1.7]; o.ba = [2.0, 1.6]; break;
    case 'land': o.hip = 17; o.lean = .5; o.fl = [1.3, -.4]; o.bl = [.2, -1.0]; o.fa = [1.2, 1.9]; o.ba = [.8, 1.6]; break;
    case 'dash': o.hip = 24; o.lean = .75; o.fl = [-1.2, -1.5]; o.bl = [-1.0, -1.35]; o.fa = [-2.2, -2.3]; o.ba = [-1.9, -2.0]; break;
    case 'crash': { const f = Math.sin(P.t * 22); o.hip = 24; o.lean = 0; o.fl = [1 + f, .5 - f]; o.bl = [-1 - f, -.5 + f]; o.fa = [2.3 + f, 1.5]; o.ba = [-2.3 - f, -1.5]; o.rot = P.spinT * 9; break; }
    case 'victory': o.hip = 26; o.lean = -.05; o.fl = [.35, .3]; o.bl = [-.3, -.25]; o.fa = [2.8 + Math.sin(P.t * 9) * .25, 2.9]; o.ba = [-2.8 - Math.sin(P.t * 9 + 1) * .25, -2.9]; break;
  }
  return o;
}
export function drawPlayer(c, P, pal, ch, alpha = 1, scarf = true) {
  const o = pose(P); let { x, y } = P;
  if (P.state === 'victory') y -= Math.abs(Math.sin(P.t * 6)) * 18;
  const sq = P.squash || 0, sx = 1 + .18 * sq + (P.state === 'jump' ? -.06 : 0), sy = 1 - .18 * sq + (P.state === 'jump' ? .08 : 0);
  c.save(); c.translate(x, y); c.scale(sx, sy);
  let rot = o.rot; if (P.flipT > 0) rot += (1 - P.flipT / .42) * Math.PI * 2;
  if (rot) { c.translate(0, -26); c.rotate(rot); c.translate(0, 26); }
  c.globalAlpha = alpha * (P.invuln > 0 && P.state !== 'crash' ? (Math.floor(P.t * 18) % 2 ? .35 : 1) : 1);
  const hy = -o.hip, tl = 17, lx = Math.sin(o.lean), ly = Math.cos(o.lean);
  const sxp = lx * tl, syp = hy - ly * tl, hx = sxp + lx * 9, hyp = syp - ly * 9 - 1;
  if (P.state === 'dash') { c.fillStyle = pal.p; for (let i = 1; i < 5; i++) { c.globalAlpha = alpha * .18 / i; c.fillRect(-i * 22 - 8, -46, 16, 40); } c.globalAlpha = alpha; }
  if (scarf) { c.strokeStyle = pal.s; c.lineCap = 'round'; const sp = P.state === 'run' || P.state === 'dash' ? 1 : .5;
    for (let i = 0; i < 7; i++) { const a = P.t * 14 - i * .8, x0 = sxp - i * 6.5 * sp - 2, y0 = syp - 3 + i * 1.1 * (1 - sp * .5) + Math.sin(a) * 2.4 * (i / 3); const x1 = sxp - (i + 1) * 6.5 * sp - 2, y1 = syp - 3 + (i + 1) * 1.1 * (1 - sp * .5) + Math.sin(a - .8) * 2.4 * ((i + 1) / 3);
      c.lineWidth = 5 - i * .6; c.globalAlpha = alpha * (1 - i * .09); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } c.globalAlpha = alpha; }
  limb(c, 0, hy, o.bl[0], 13, o.bl[1], 13, 6.5, DARK, pal.p, .65);
  limb(c, sxp, syp + 2, o.ba[0], 10, o.ba[1], 10, 5, DARK, pal.s, .65);
  c.lineCap = 'round'; c.strokeStyle = DARK; c.lineWidth = ch === 'kilo' ? 15 : 12; c.beginPath(); c.moveTo(0, hy); c.lineTo(sxp, syp); c.stroke();
  c.strokeStyle = pal.p; c.lineWidth = ch === 'kilo' ? 9 : 6.5; c.beginPath(); c.moveTo(lx * 3, hy - ly * 3); c.lineTo(lx * 14, hy - ly * 14); c.stroke();
  c.fillStyle = pal.s; c.beginPath(); c.arc(lx * 9, hy - ly * 9, 2.4, 0, 6.283); c.fill();
  if (ch === 'kilo') { c.fillStyle = pal.p; c.beginPath(); c.arc(sxp, syp + 1, 6, 0, 6.283); c.fill(); c.strokeStyle = DARK; c.lineWidth = 1.5; c.stroke(); }
  limb(c, 0, hy, o.fl[0], 13, o.fl[1], 13, 6.5, DARK, pal.p, 1);
  // head
  c.fillStyle = DARK; c.beginPath(); c.arc(hx, hyp, 8, 0, 6.283); c.fill(); c.strokeStyle = pal.p; c.lineWidth = 2; c.stroke();
  c.fillStyle = pal.s; c.beginPath(); c.ellipse(hx + 3.2, hyp - .5, ch === 'kilo' ? 5.2 : 4.4, ch === 'kilo' ? 3.6 : 2.6, 0, 0, 6.283); c.fill();
  c.strokeStyle = pal.p; c.lineWidth = 2.4;
  if (ch === 'vex') { c.beginPath(); c.moveTo(hx - 3, hyp - 7); c.lineTo(hx - 10, hyp - 14); c.stroke(); }
  else if (ch === 'nova') { c.beginPath(); c.moveTo(hx - 4, hyp - 5); c.lineTo(hx - 14, hyp - 9); c.moveTo(hx - 4, hyp - 1); c.lineTo(hx - 13, hyp + 1); c.stroke(); }
  else { c.beginPath(); c.moveTo(hx - 5, hyp - 6); c.lineTo(hx + 5, hyp - 8); c.stroke(); }
  limb(c, sxp, syp + 2, o.fa[0], 10, o.fa[1], 10, 5, DARK, pal.s, 1);
  c.restore(); c.globalAlpha = 1;
  if (P.shield) { c.save(); c.translate(x, y - 27); const pu = 1 + Math.sin(P.t * 8) * .04; c.scale(pu, pu); c.strokeStyle = 'rgba(160,240,255,.85)'; c.lineWidth = 2.5; c.fillStyle = 'rgba(120,220,255,.14)'; c.beginPath(); c.arc(0, 0, 36, 0, 6.283); c.fill(); c.stroke(); c.restore(); }
}
