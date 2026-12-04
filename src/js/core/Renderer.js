// Canvas renderer: pre-rendered parallax layers per stage, themed obstacles, lighting, particles, camera shake.
import { W, H, GROUND, PX, PX_PER_M, CHARS, palette, mulberry32 } from './Config.js';
import { LEVELS } from '../levels/levels.js';
import { Particles } from '../systems/Particles.js';
import { drawPlayer } from '../entities/PlayerSprite.js';

const LW = 1280, TAU = Math.PI * 2;
const mk = () => { const cv = document.createElement('canvas'); cv.width = LW; cv.height = H; return cv; };
const wrapAt = (x, w, fn) => { fn(x); if (x + w > LW) fn(x - LW); };
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ridge(c, base, amp, f1, f2, p1, p2, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 80; i++) { const u = i / 80; c.lineTo(u * LW, base - amp * (.5 + .5 * Math.sin(u * TAU * f1 + p1)) * (.6 + .4 * Math.sin(u * TAU * f2 + p2))); } c.lineTo(LW, H); c.closePath(); c.fill(); }
function stars(c, R, n, maxY) { c.fillStyle = '#fff'; for (let i = 0; i < n; i++) { c.globalAlpha = .3 + R() * .7; const s = R() < .12 ? 2 : 1; c.fillRect(R() * LW, R() * maxY, s, s); } c.globalAlpha = 1; }
function glow(c, x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };
const pick = (R, arr) => arr[Math.floor(R() * arr.length)];

// ---- background painters: [far, mid, near] per stage ----
const T = [
  [ (c, R, P) => { glow(c, 820, 140, 170, 'rgba(255,200,150,.55)'); ridge(c, 340, 90, 2, 3, .5, 1.2, 'rgba(30,60,130,.55)'); ridge(c, 385, 70, 3, 5, 2, .3, 'rgba(22,44,100,.75)'); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { c.globalAlpha = .1; c.beginPath(); c.ellipse(R() * LW, 60 + R() * 120, 70 + R() * 60, 14, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; },
    (c, R, P) => { for (let i = 0; i < 9; i++) { const x = i * 142 + R() * 30, h = 110 + R() * 110; wrapAt(x, 16, px => { c.fillStyle = 'rgba(20,40,90,.9)'; c.beginPath(); c.moveTo(px, 440); c.lineTo(px + 4, 440 - h); c.lineTo(px + 12, 440 - h); c.lineTo(px + 16, 440); c.fill(); glow(c, px + 8, 440 - h, 30, 'rgba(94,230,255,.6)'); c.fillStyle = P.acc; c.fillRect(px + 5, 437 - h, 6, 6); }); }
      c.strokeStyle = P.acc; c.lineWidth = 2; c.globalAlpha = .4; for (let i = 0; i < 4; i++) { const x = R() * LW, y = 120 + R() * 150; wrapAt(x, 40, px => { c.beginPath(); c.arc(px, y, 16, 0, TAU); c.stroke(); c.beginPath(); c.arc(px, y, 7, 0, TAU); c.stroke(); }); } c.globalAlpha = 1; },
    (c, R, P) => { ridge(c, 448, 28, 7, 11, .2, 1, 'rgba(10,26,64,.95)'); c.fillStyle = 'rgba(94,230,255,.35)'; for (let x = 0; x < LW; x += 64) c.fillRect(x, 414, 4, 30); c.fillRect(0, 422, LW, 3); } ],
  [ (c, R, P) => { stars(c, R, 90, 260); let x = 0; while (x < LW) { const w = 30 + R() * 40, h = 120 + R() * 170, bx = x; wrapAt(bx, w, px => { c.fillStyle = '#14072e'; c.fillRect(px, 440 - h, w, h); for (let wy = 440 - h + 8; wy < 430; wy += 12) for (let wx = px + 4; wx < px + w - 4; wx += 9) if (R() < .22) { c.globalAlpha = .6; c.fillStyle = pick(R, ['#ff3df2', '#38e8ff', '#ffe14d']); c.fillRect(wx, wy, 4, 6); } c.globalAlpha = 1; }); x += w + 2 + R() * 6; } },
    (c, R, P) => { let x = 10; while (x < LW) { const w = 60 + R() * 50, h = 170 + R() * 150, bx = x, col = pick(R, ['#ff3df2', '#38e8ff', '#ffe14d']); wrapAt(bx, w, px => { c.fillStyle = '#1d0a42'; c.fillRect(px, 440 - h, w, h); c.strokeStyle = P.acc; c.lineWidth = 2; c.globalAlpha = .7; c.strokeRect(px + 1, 441 - h, w - 2, h); c.globalAlpha = .5; c.fillStyle = col; c.fillRect(px + 8, 440 - h + 20 + R() * 40, w - 16, 14); glow(c, px + w / 2, 440 - h + 40, 50, 'rgba(255,61,242,.25)'); c.globalAlpha = 1; }); x += w + 20 + R() * 40; } },
    (c, R, P) => { c.strokeStyle = 'rgba(255,61,242,.5)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= LW; x += 40) c.lineTo(x, 330 + Math.sin(x / LW * TAU * 4) * 14); c.stroke(); for (let x = 40; x < LW; x += 160) { c.fillStyle = '#0a0418'; c.fillRect(x, 330 + Math.sin(x / LW * TAU * 4) * 14 - 4, 6, 120); glow(c, x + 3, 330 + Math.sin(x / LW * TAU * 4) * 14, 40, 'rgba(255,61,242,.5)'); } } ],
  [ (c, R, P) => { glow(c, 700, 170, 230, 'rgba(255,230,160,.6)'); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(700, 170, 58, 0, TAU); c.fill(); ridge(c, 365, 45, 2, 4, 1, .4, 'rgba(200,120,60,.55)'); ridge(c, 400, 38, 3, 6, 2, 1, 'rgba(176,100,50,.7)'); },
    (c, R, P) => { for (let i = 0; i < 5; i++) { const x = i * 250 + R() * 60, w = 120 + R() * 90, h = 70 + R() * 90; wrapAt(x, w, px => { c.fillStyle = '#b0683a'; c.beginPath(); c.moveTo(px, 440); c.lineTo(px + 14, 440 - h); c.lineTo(px + w - 14, 440 - h); c.lineTo(px + w, 440); c.fill(); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(px + w * .55, 440 - h, w * .45, h); }); }
      for (let i = 0; i < 2; i++) { const x = 120 + i * 640; wrapAt(x, 190, px => { c.fillStyle = '#c88650'; c.beginPath(); c.moveTo(px, 440); c.lineTo(px + 95, 340); c.lineTo(px + 190, 440); c.fill(); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(px + 95, 340); c.lineTo(px + 190, 440); c.lineTo(px + 95, 440); c.fill(); }); } },
    (c, R, P) => { for (let i = 0; i < 14; i++) { const x = i * 92 + R() * 40, h = 36 + R() * 34; wrapAt(x, 30, px => { c.fillStyle = '#4a2f14'; if (i % 3 === 0) { c.beginPath(); c.ellipse(px + 10, 440, 22, 12, 0, Math.PI, TAU); c.fill(); } else { rr(c, px + 9, 440 - h, 10, h, 5); c.fill(); rr(c, px, 440 - h * .6, 8, 5, 2); c.fill(); rr(c, px, 440 - h * .6 - 12, 5, 16, 2); c.fill(); rr(c, px + 20, 440 - h * .75, 8, 5, 2); c.fill(); rr(c, px + 23, 440 - h * .75 - 10, 5, 14, 2); c.fill(); } }); } } ],
  [ (c, R, P) => { stars(c, R, 60, 230); for (let b = 0; b < 4; b++) { const y0 = 70 + b * 28, g = c.createLinearGradient(0, y0 - 30, 0, y0 + 90); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.4, b % 2 ? 'rgba(120,255,200,.22)' : 'rgba(170,140,255,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 440); for (let i = 0; i <= 64; i++) { const u = i / 64; c.lineTo(u * LW, y0 + Math.sin(u * TAU * (2 + b) + b) * 24); } c.lineTo(LW, 440); c.closePath(); c.fill(); } ridge(c, 360, 130, 2, 3, 1, 2, 'rgba(120,180,225,.55)'); },
    (c, R, P) => { for (let i = 0; i < 8; i++) { const x = i * 165 + R() * 40, w = 120 + R() * 80, h = 100 + R() * 100; wrapAt(x, w, px => { c.fillStyle = 'rgba(190,230,255,.75)'; c.beginPath(); c.moveTo(px, 440); c.lineTo(px + w * .5, 440 - h); c.lineTo(px + w, 440); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(px + w * .5, 440 - h); c.lineTo(px + w * .36, 440 - h * .68); c.lineTo(px + w * .64, 440 - h * .68); c.fill(); }); } },
    (c, R, P) => { for (let i = 0; i < 14; i++) { const x = i * 92 + R() * 40, h = 60 + R() * 50; wrapAt(x, 40, px => { c.fillStyle = '#0b2a3c'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(px + 20, 440 - h + k * h * .27); c.lineTo(px + 38 - k * 2, 440 - h * (.62 - k * .22) + 10); c.lineTo(px + 2 + k * 2, 440 - h * (.62 - k * .22) + 10); c.fill(); } c.fillStyle = '#fff'; c.fillRect(px + 17, 440 - h - 2, 6, 5); }); } ridge(c, 452, 14, 6, 9, 0, 1, 'rgba(235,248,255,.9)'); } ],
  [ (c, R, P) => { for (let i = 0; i < 14; i++) { const x = R() * LW, w = 20 + R() * 14; wrapAt(x, w, px => { c.fillStyle = 'rgba(8,60,30,.5)'; c.fillRect(px, 0, w, 440); c.fillStyle = 'rgba(10,90,45,.45)'; c.beginPath(); c.ellipse(px + w / 2, 40 + R() * 60, 70, 36, 0, 0, TAU); c.fill(); }); } },
    (c, R, P) => { for (let i = 0; i < 7; i++) { const x = i * 190 + R() * 40; wrapAt(x, 150, px => { c.fillStyle = '#0c3a1e'; c.fillRect(px + 60, 150, 26, 290); c.fillStyle = '#0f4a26'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(px + 73 + (k - 1) * 46, 150 + (k === 1 ? -20 : 8), 56, 40, 0, 0, TAU); c.fill(); } }); } },
    (c, R, P) => { c.strokeStyle = '#0a2a14'; c.lineWidth = 3; for (let i = 0; i < 22; i++) { const x = R() * LW, h = 30 + R() * 30; wrapAt(x, 50, px => { for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(px, 442); c.quadraticCurveTo(px + k * 10, 442 - h * .8, px + k * 17, 442 - h + Math.abs(k) * 6); c.stroke(); } }); }
      c.strokeStyle = 'rgba(10,60,28,.9)'; c.lineWidth = 2.5; for (let i = 0; i < 10; i++) { const x = R() * LW, len = 80 + R() * 130; wrapAt(x, 30, px => { c.beginPath(); c.moveTo(px, 0); c.bezierCurveTo(px + 20, len * .3, px - 20, len * .7, px + 6, len); c.stroke(); c.fillStyle = P.acc; c.globalAlpha = .6; c.beginPath(); c.arc(px + 6, len, 3, 0, TAU); c.fill(); c.globalAlpha = 1; }); } } ],
  [ (c, R, P) => { for (let i = 0; i < 3; i++) { const x = 140 + i * 430, h = 200 + R() * 60; wrapAt(x, 360, px => { glow(c, px + 180, 440 - h, 130, 'rgba(255,120,40,.8)'); c.fillStyle = '#1a0808'; c.beginPath(); c.moveTo(px, 440); c.lineTo(px + 150, 440 - h); c.lineTo(px + 210, 440 - h); c.lineTo(px + 360, 440); c.fill(); c.fillStyle = 'rgba(70,40,40,.45)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(px + 180 + k * 18, 440 - h - 30 - k * 36, 40 + k * 12, 20 + k * 6, 0, 0, TAU); c.fill(); } }); } ridge(c, 405, 40, 3, 5, 0, 2, 'rgba(40,12,10,.8)'); },
    (c, R, P) => { c.fillStyle = '#2a0f0c'; c.strokeStyle = P.obs2; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 440); for (let x = 0; x <= LW; x += 40) c.lineTo(x, 440 - 40 - R() * 110 * (x % 160 === 0 ? 1 : .5)); c.lineTo(LW, 440); c.closePath(); c.fill(); c.globalAlpha = .45; c.stroke(); c.globalAlpha = 1; },
    (c, R, P) => { for (let i = 0; i < 12; i++) { const x = R() * LW, h = 50 + R() * 70, w = 18 + R() * 16; wrapAt(x, w, px => { c.fillStyle = '#150808'; c.beginPath(); c.moveTo(px, 445); c.lineTo(px + w / 2, 445 - h); c.lineTo(px + w, 445); c.fill(); glow(c, px + w / 2, 445, 30, 'rgba(255,100,30,.35)'); }); } c.fillStyle = '#ffb060'; for (let i = 0; i < 30; i++) { c.globalAlpha = .3 + R() * .5; c.fillRect(R() * LW, 330 + R() * 110, 2, 2); } c.globalAlpha = 1; } ],
  [ (c, R, P) => { c.strokeStyle = P.acc; c.globalAlpha = .08; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= LW; x += 64) { c.moveTo(x, 0); c.lineTo(x, 440); } for (let y = 0; y <= 440; y += 54) { c.moveTo(0, y); c.lineTo(LW, y); } c.stroke(); c.globalAlpha = .14; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(160 + i * 340, 250, 110 + (i % 2) * 70, 0, TAU); c.stroke(); } c.globalAlpha = .6; c.fillStyle = P.acc; for (let i = 0; i < 40; i++) c.fillRect(Math.round(R() * LW / 64) * 64 - 1, Math.round(R() * 8) * 54 - 1, 3, 3); c.globalAlpha = 1; },
    (c, R, P) => { for (let i = 0; i < 11; i++) { const x = i * 116 + R() * 20, h = 170 + R() * 120; wrapAt(x, 56, px => { c.fillStyle = '#07303a'; c.fillRect(px, 440 - h, 56, h); c.strokeStyle = P.acc; c.globalAlpha = .3; c.strokeRect(px + .5, 440 - h + .5, 55, h); c.globalAlpha = .75; for (let y = 440 - h + 10; y < 430; y += 12) { c.fillStyle = pick(R, [P.acc, '#ff3d7a', '#ffe14d', '#07303a']); c.fillRect(px + 8, y, 4, 4); c.fillRect(px + 16, y, 12 + R() * 20, 3); } c.globalAlpha = 1; }); } },
    (c, R, P) => { c.strokeStyle = 'rgba(45,255,176,.5)'; c.lineWidth = 2; for (let x = 0; x < LW; x += 200) { c.fillStyle = '#031418'; c.fillRect(x, 300, 8, 150); glow(c, x + 4, 300, 36, 'rgba(45,255,176,.5)'); c.beginPath(); c.moveTo(x + 4, 304); c.quadraticCurveTo(x + 104, 380, x + 204, 304); c.stroke(); } } ],
  [ (c, R, P) => { stars(c, R, 150, 340); glow(c, 760, 210, 260, 'rgba(255,42,109,.35)'); const g = c.createRadialGradient(740, 190, 10, 760, 210, 120); g.addColorStop(0, '#3a0a52'); g.addColorStop(1, '#0a0014'); c.fillStyle = g; c.beginPath(); c.arc(760, 210, 120, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,42,109,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(760, 210, 121, .3, 2.4); c.stroke(); c.strokeStyle = 'rgba(255,225,77,.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(760, 210, 190, 34, -.25, 0, TAU); c.stroke(); ridge(c, 410, 36, 3, 7, 0, 1, 'rgba(20,4,34,.9)'); },
    (c, R, P) => { for (let i = 0; i < 9; i++) { const x = i * 150 + R() * 40, y = 100 + R() * 220, h = 70 + R() * 90, w = 22 + R() * 20; wrapAt(x, w, px => { c.fillStyle = '#2a0b4a'; c.beginPath(); c.moveTo(px + w / 2, y); c.lineTo(px + w, y + h * .5); c.lineTo(px + w / 2, y + h); c.lineTo(px, y + h * .5); c.closePath(); c.fill(); c.strokeStyle = P.obs2; c.globalAlpha = .6; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1; }); } },
    (c, R, P) => { for (let i = 0; i < 10; i++) { const x = i * 128 + R() * 30, h = 90 + R() * 70; wrapAt(x, 14, px => { c.fillStyle = '#12041f'; c.fillRect(px, 440 - h, 10, h); glow(c, px + 5, 440 - h, 36, 'rgba(255,225,77,.6)'); c.fillStyle = P.acc; c.beginPath(); c.arc(px + 5, 440 - h, 4, 0, TAU); c.fill(); }); } } ]
];
function buildLayers(i) {
  const P = LEVELS[i].pal, out = [];
  [.06, .2, .5].forEach((f, k) => { const cv = mk(), c = cv.getContext('2d'); T[i][k](c, mulberry32(7000 + i * 31 + k), P); out.push({ cv, f }); });
  return out;
}
let vigC = null;
function vignette() { if (vigC) return vigC; vigC = document.createElement('canvas'); vigC.width = 480; vigC.height = 270; const c = vigC.getContext('2d'), g = c.createRadialGradient(240, 135, 90, 240, 135, 290); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,.55)'); c.fillStyle = g; c.fillRect(0, 0, 480, 270); return vigC; }

// ---- themed obstacle drawing ----
function drawBlock(c, o, ti, P) {
  const { x, y, w, h } = o;
  switch (ti) {
    case 1: c.fillStyle = '#12062a'; c.fillRect(x, y, w, h); c.strokeStyle = P.acc; c.lineWidth = 2.5; c.strokeRect(x + 1, y + 1, w - 2, h - 2); c.globalAlpha = .4; c.strokeStyle = P.obs2; c.strokeRect(x + 6, y + 6, w - 12, h - 12); c.globalAlpha = 1; break;
    case 2: c.fillStyle = '#2f7a3c'; rr(c, x + w * .28, y, w * .44, h, 7); c.fill(); rr(c, x, y + h * .4, w * .34, 8, 4); c.fill(); rr(c, x, y + h * .4 - 16, 8, 24, 4); c.fill(); rr(c, x + w * .66, y + h * .55, w * .34, 8, 4); c.fill(); rr(c, x + w - 8, y + h * .55 - 14, 8, 22, 4); c.fill(); c.strokeStyle = '#9be0a6'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + w / 2, y + 5); c.lineTo(x + w / 2, y + h - 3); c.stroke(); break;
    case 3: c.fillStyle = 'rgba(165,222,255,.92)'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + 3, y + 9); c.lineTo(x + w * .3, y); c.lineTo(x + w - 4, y + 5); c.lineTo(x + w, y + h); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(x + 8, y + h - 6); c.lineTo(x + 12, y + 14); c.stroke(); break;
    case 4: c.fillStyle = '#5a3a1e'; rr(c, x, y, w, h, 6); c.fill(); c.strokeStyle = '#3a2410'; c.lineWidth = 2; for (let yy = y + 12; yy < y + h - 4; yy += 14) { c.beginPath(); c.moveTo(x + 3, yy); c.lineTo(x + w - 3, yy); c.stroke(); } c.fillStyle = '#4fae3a'; rr(c, x - 1, y - 1, w + 2, 7, 3); c.fill(); break;
    case 5: c.fillStyle = '#2b1612'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + 4, y + h * .3); c.lineTo(x + w * .4, y); c.lineTo(x + w - 4, y + h * .25); c.lineTo(x + w, y + h); c.closePath(); c.fill(); c.strokeStyle = P.obs2; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w * .4, y + 4); c.lineTo(x + w * .5, y + h * .5); c.lineTo(x + w * .3, y + h - 3); c.stroke(); break;
    case 6: c.fillStyle = '#0a3440'; c.fillRect(x, y, w, h); c.strokeStyle = P.acc; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2); for (let yy = y + 8; yy < y + h - 4; yy += 10) { c.fillStyle = (yy / 10 | 0) % 2 ? P.acc : '#ff3d7a'; c.fillRect(x + 7, yy, 4, 3); c.fillRect(x + 16, yy, w - 24, 3); } break;
    case 7: c.fillStyle = '#2a0b4a'; c.fillRect(x, y, w, h); c.strokeStyle = P.acc; c.lineWidth = 2.5; c.strokeRect(x + 1, y + 1, w - 2, h - 2); c.fillStyle = P.obs2; c.beginPath(); c.moveTo(x + w / 2, y + 8); c.lineTo(x + w - 8, y + h / 2); c.lineTo(x + w / 2, y + h - 8); c.lineTo(x + 8, y + h / 2); c.closePath(); c.fill(); break;
    default: c.fillStyle = P.obs; rr(c, x, y, w, h, 4); c.fill(); c.strokeStyle = P.obs2; c.lineWidth = 2.5; c.stroke(); c.globalAlpha = .55; c.beginPath(); c.moveTo(x + 3, y + 3); c.lineTo(x + w - 3, y + h - 3); c.moveTo(x + w - 3, y + 3); c.lineTo(x + 3, y + h - 3); c.stroke(); c.globalAlpha = 1;
  }
}
function drawSpike(c, o, P) {
  const n = o.n, w = o.w / n;
  for (let i = 0; i < n; i++) { const x = o.x + i * w; c.fillStyle = P.spk; c.strokeStyle = P.spe; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 1, o.y + o.h); c.lineTo(x + w / 2, o.y); c.lineTo(x + w - 1, o.y + o.h); c.closePath(); c.fill(); c.stroke(); }
}
function drawDrone(c, o, P, t) {
  const x = o.x + o.w / 2, y = o.y + o.h / 2;
  c.fillStyle = '#171c38'; c.beginPath(); c.ellipse(x, y, 30, 13, 0, 0, TAU); c.fill(); c.strokeStyle = P.acc; c.lineWidth = 2; c.stroke();
  c.fillStyle = P.obs2; c.beginPath(); c.arc(x + 10, y, 5, 0, TAU); c.fill(); glowDot(c, x + 10, y, 14, P.obs2);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; const a = Math.sin(t * 40) * 24; c.beginPath(); c.moveTo(x - 24 - a * .2, y - 14); c.lineTo(x + 24 + a * .2, y - 14); c.stroke(); c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x, y - 8); c.stroke();
  c.fillStyle = P.acc; c.globalAlpha = .5 + .3 * Math.sin(t * 30); c.fillRect(x - 6, y + 12, 12, 6); c.globalAlpha = 1;
}
function glowDot(c, x, y, r, col) { c.globalAlpha = .28; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }

export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.fx = new Particles(360);
    this.layers = null; this.prev = null; this.prevLv = null; this.fade = 1; this.scroll = 0; this.shake = 0; this.flash = 0; this.time = 0; this.theme = -1; this.lv = LEVELS[0]; this.acc = 0; this.sx = 1;
    this.resize();
  }
  resize() {
    const r = this.cv.parentElement.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.min(1920, Math.round(r.width * dpr))); this.cv.width = w; this.cv.height = Math.round(w * H / W); this.sx = w / W;
  }
  setTheme(i, instant) {
    if (this.theme === i && this.layers) return;
    if (this.layers && !instant) { this.prev = this.layers; this.prevLv = this.lv; this.fade = 0; } else { this.prev = null; this.fade = 1; }
    this.theme = i; this.lv = LEVELS[i]; this.layers = buildLayers(i);
  }
  setQuality(q) { this.fx.scale = q === 'low' ? .35 : 1; this.low = q === 'low'; }
  update(dt, speed) {
    this.scroll += speed * dt; this.time += dt; this.fx.update(dt, speed); if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / 1.2); if (this.fade >= 1) { this.prev = null; } }
    this.ambient(dt, speed);
  }
  ambient(dt, speed) {
    if (this.low) return; const th = this.theme, fx = this.fx, P = this.lv.pal; this.acc += dt;
    const step = th === 1 ? .012 : th === 6 ? .03 : .045;
    while (this.acc > step) { this.acc -= step;
      switch (th) {
        case 0: fx.emit(Math.random() * W, 100 + Math.random() * 300, -20, -10, 3, 1.5, 'rgba(255,255,255,.6)', 1, 0, .3); break;
        case 1: fx.emit(Math.random() * (W + 200), -10, -140, 760 + Math.random() * 200, 1, 1.4, 'rgba(160,200,255,.7)', 2, 0, .2); break;
        case 2: fx.emit(W + 10, Math.random() * GROUND, -300 - speed * .7, 8, 1.4, 1.6, 'rgba(255,230,180,.5)', 2, 0, 0); break;
        case 3: fx.emit(Math.random() * (W + 100), -6, -60, 60 + Math.random() * 60, 6, 1.6, 'rgba(255,255,255,.85)', 1, 0, .25); break;
        case 4: if (Math.random() < .5) fx.emit(W + 10, 80 + Math.random() * 340, -30, Math.sin(Math.random() * 6) * 20, 5, 1.8, 'rgba(210,255,140,.8)', 1, 0, .6); else fx.emit(Math.random() * W, -10, -50, 70, 6, 3, 'rgba(60,160,60,.8)', 0, 0, .3); break;
        case 5: fx.emit(Math.random() * W, H, -20, -70 - Math.random() * 120, 3, 1.8, 'rgba(255,150,50,.9)', 1, 0, .3); break;
        case 6: fx.emit(W + 10, Math.random() * GROUND, -200, 0, 1.6, 2, 'rgba(45,255,176,.6)', 0, 0, 1); break;
        case 7: fx.emit(W + 10, Math.random() * GROUND, -500 - speed, 0, .8, 1.4, 'rgba(255,225,77,.5)', 2, 0, 0); break;
      }
    }
    if (speed > 480 && Math.random() < .5) fx.emit(W + 10, Math.random() * GROUND, -speed * 1.3, 0, .35, 1.3, 'rgba(255,255,255,.28)', 2, 0, 0);
  }
  sky(c, lv, dist) {
    const P = lv.pal; let t = P.sT, b = P.sB; if (P.dT) { const m = .5 + .5 * Math.sin(dist / 180); t = mixc(P.sT, P.dT, m); b = mixc(P.sB, P.dB, m); }
    const g = c.createLinearGradient(0, 0, 0, GROUND); g.addColorStop(0, t); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  bg(c, layers, a) {
    c.globalAlpha = a;
    for (const L of layers) { const off = (this.scroll * L.f) % LW; c.drawImage(L.cv, -off, 0); c.drawImage(L.cv, LW - off, 0); }
    c.globalAlpha = 1;
  }
  draw(g, dt) {
    const c = this.c, lv = this.lv, P = lv.pal, run = g.run, t = this.time, sp = g.spawner;
    c.setTransform(this.sx, 0, 0, this.sx, 0, 0);
    const dist = run ? run.dist : this.scroll / PX_PER_M, ti = this.theme;
    c.save();
    if (this.shake > 0.3 && g.store.d.settings.shake) c.translate((Math.random() - .5) * this.shake, (Math.random() - .5) * this.shake);
    if (this.prev) { this.sky(c, this.prevLv, dist); this.bg(c, this.prev, 1); c.globalAlpha = this.fade; this.sky(c, lv, dist); c.globalAlpha = 1; c.globalAlpha = this.fade; this.bg(c, this.layers, 1); c.globalAlpha = 1; }
    else { this.sky(c, lv, dist); this.bg(c, this.layers, 1); }
    this.lighting(c, lv, t);
    // ground
    c.fillStyle = P.ground; c.fillRect(-10, GROUND, W + 20, H - GROUND + 10);
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; c.beginPath(); const off = this.scroll % 80; for (let x = -off; x < W; x += 80) { c.moveTo(x, GROUND + 4); c.lineTo(x - 36, H); } c.stroke();
    c.fillStyle = P.line; c.globalAlpha = .22; c.fillRect(-10, GROUND - 4, W + 20, 10); c.globalAlpha = 1; c.fillRect(-10, GROUND - 1, W + 20, 3);
    for (const o of sp.obs) if (o.k === 'gap') this.pit(c, o, lv, t);
    // finish gate
    if (run && run.mode === 'campaign') { const gx = PX + (run.goal - run.dist) * PX_PER_M; if (gx > -60 && gx < W + 100) this.gate(c, gx, P, t); }
    if (run && run.boss && g.state !== 'complete') this.boss(c, run, t, g);
    // world objects
    for (const o of sp.obs) { if (o.x > W + 80) continue;
      switch (o.k) {
        case 'block': case 'wall': drawBlock(c, o, ti, P); break;
        case 'spike': drawSpike(c, o, P); break;
        case 'drone': drawDrone(c, o, P, t); break;
        case 'plat': c.fillStyle = '#10243f'; rr(c, o.x, o.y, o.w, o.h, 6); c.fill(); c.strokeStyle = P.acc; c.lineWidth = 2; c.stroke(); c.fillStyle = P.acc; c.globalAlpha = .5; c.fillRect(o.x + 10, o.y + o.h, o.w - 20, 3); c.globalAlpha = 1; break;
        case 'laser': this.laser(c, o, P, t); break;
        case 'fall': this.fall(c, o, P, t); break;
      } }
    for (const q of sp.items) { if (q.x > W + 40) continue; if (q.t === 'c') this.crystal(c, q, P); else this.power(c, q, t); }
    this.fx.draw(c);
    // ghost + player
    const p = g.player, pal = palette(g.store.d.char, g.store.d.skin);
    if (run && g.ghost && g.state !== 'menu') { const gp = g.ghost; const i = Math.floor(run.rec.length ? run.t * 30 : 0); if (i < gp.d.length) { const y = gp.d[i], py = gp.d[Math.max(0, i - 1)], vy = (y - py) * 30; drawPlayer(c, { x: PX, y, state: y >= GROUND - .5 ? 'run' : vy < 0 ? 'jump' : 'fall', phase: run.t * 12, t: run.t, vy, squash: 0, flipT: 0, invuln: 0 }, { p: '#cfe9ff', s: '#ffffff' }, 'vex', .28, false); } }
    if (g.state === 'menu' || run) { if (p.dash > 0 || (g.speed > 560 && p.on)) this.trail(c, p, pal); drawPlayer(c, p, pal, g.store.d.char); }
    // floaters
    c.font = '800 18px "Segoe UI",system-ui,sans-serif'; c.textAlign = 'center';
    for (const f of g.floats) { c.globalAlpha = Math.min(1, f.life * 1.6); c.fillStyle = f.col; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 3; c.strokeText(f.txt, f.x, f.y); c.fillText(f.txt, f.x, f.y); } c.globalAlpha = 1;
    c.restore();
    c.drawImage(vignette(), 0, 0, W, H);
    if (this.flash > 0) { c.globalAlpha = Math.min(.8, this.flash); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; this.flash = Math.max(0, this.flash - dt * 2.2); }
    this.shake = Math.max(0, this.shake - dt * 45);
  }
  trail(c, p, pal) { c.fillStyle = pal.p; for (let i = 1; i < 5; i++) { c.globalAlpha = .16 / i * (p.dash > 0 ? 2 : 1); c.fillRect(p.x - 14 - i * 24, p.y - 44, 20, 38); } c.globalAlpha = 1; }
  lighting(c, lv, t) {
    const P = lv.pal; const g = c.createLinearGradient(0, GROUND - 120, 0, GROUND); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, P.line); c.globalAlpha = .1 + .05 * Math.sin(t * 2); c.fillStyle = g; c.fillRect(0, GROUND - 120, W, 120); c.globalAlpha = 1;
    switch (this.theme) {
      case 4: c.fillStyle = '#e8ffb0'; for (let i = 0; i < 3; i++) { c.globalAlpha = .05 + .03 * Math.sin(t + i * 2); const x = 120 + i * 300 + Math.sin(t * .3 + i) * 30; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 70, 0); c.lineTo(x + 20, GROUND); c.lineTo(x - 120, GROUND); c.fill(); } c.globalAlpha = 1; break;
      case 5: c.fillStyle = '#ff6a20'; c.globalAlpha = .06 + .05 * Math.sin(t * 7 + Math.sin(t * 3)); c.fillRect(0, 0, W, H); c.globalAlpha = 1; break;
      case 6: c.fillStyle = '#2dffb0'; c.globalAlpha = .08; c.fillRect(0, (t * 140) % GROUND, W, 3); c.globalAlpha = 1; break;
      case 7: if (Math.sin(t * 1.7) > .995) this.flash = .25; break;
    }
  }
  pit(c, o, lv, t) {
    const P = lv.pal; c.fillStyle = P.pit; c.fillRect(o.x, GROUND - 4, o.w, H - GROUND + 4);
    if (this.theme === 5) { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#ff7a20' : '#ffb040'; c.globalAlpha = .75; c.fillRect(o.x, GROUND + 28 + i * 14 + Math.sin(t * 3 + i + o.x * .01) * 4, o.w, 8); } c.globalAlpha = 1; }
    else { c.fillStyle = P.line; c.globalAlpha = .1 + .07 * Math.sin(t * 3); c.fillRect(o.x, GROUND + 18, o.w, H); c.globalAlpha = 1; }
    c.fillStyle = P.line; c.globalAlpha = .7; c.fillRect(o.x - 2, GROUND - 4, 4, H); c.fillRect(o.x + o.w - 2, GROUND - 4, 4, H); c.globalAlpha = 1;
  }
  laser(c, o, P, t) {
    const cx = o.x + o.w / 2; c.fillStyle = '#10161f'; c.fillRect(cx - 7, GROUND - 132, 14, 8); c.fillRect(cx - 7, GROUND - 8, 14, 8);
    c.fillStyle = P.acc; c.fillRect(cx - 3, GROUND - 126, 6, 3); c.fillRect(cx - 3, GROUND - 5, 6, 3);
    if (o.on) { c.globalAlpha = .28; c.fillStyle = P.acc; c.fillRect(cx - 14, GROUND - 124, 28, 116); c.globalAlpha = 1; const gr = c.createLinearGradient(cx - 5, 0, cx + 5, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(cx - 5, GROUND - 124, 10, 116); }
    else if (o.warn) { c.globalAlpha = Math.floor(t * 20) % 2 ? .65 : .1; c.fillStyle = '#ff4060'; c.fillRect(cx - 1.5, GROUND - 124, 3, 116); c.globalAlpha = 1; }
    else { c.globalAlpha = .18; c.fillStyle = P.acc; for (let y = GROUND - 124; y < GROUND - 10; y += 10) c.fillRect(cx - 1, y, 2, 5); c.globalAlpha = 1; }
  }
  fall(c, o, P, t) {
    const ic = o.mode === 'icicle', cx = o.x + o.w / 2;
    if (o.st !== 'ground') { const a = .35 + .35 * Math.sin(t * 18); c.fillStyle = 'rgba(255,60,60,' + a + ')'; c.beginPath(); c.moveTo(cx - 14, GROUND - 2); c.lineTo(cx + 14, GROUND - 2); c.lineTo(cx, GROUND - 24); c.fill(); c.fillRect(cx - 1.5, GROUND - 120, 3, 96); c.beginPath(); c.ellipse(cx, GROUND, 28, 6, 0, 0, TAU); c.fill(); }
    if (o.st === 'wait') return;
    if (ic) { c.fillStyle = 'rgba(220,244,255,.95)'; c.strokeStyle = '#7ac8ff'; c.lineWidth = 2; c.beginPath(); if (o.st === 'fall') { c.moveTo(o.x, o.y); c.lineTo(o.x + o.w, o.y); c.lineTo(cx, o.y + o.h); } else { c.moveTo(o.x, o.y + o.h); c.lineTo(cx, o.y); c.lineTo(o.x + o.w, o.y + o.h); } c.closePath(); c.fill(); c.stroke(); }
    else { if (o.st === 'fall') { const g = c.createLinearGradient(cx, o.y - 90, cx, o.y); g.addColorStop(0, 'rgba(255,120,30,0)'); g.addColorStop(1, 'rgba(255,170,60,.85)'); c.fillStyle = g; c.fillRect(cx - 14, o.y - 90, 28, 90); }
      c.fillStyle = '#2b1612'; c.beginPath(); c.arc(cx, o.y + o.h / 2, 25, 0, TAU); c.fill(); c.strokeStyle = o.st === 'fall' ? '#ffb040' : P.obs2; c.lineWidth = 3; c.stroke(); c.fillStyle = '#ff8a30'; c.globalAlpha = .7; c.beginPath(); c.arc(cx - 6, o.y + o.h / 2 - 4, 5, 0, TAU); c.arc(cx + 7, o.y + o.h / 2 + 6, 4, 0, TAU); c.fill(); c.globalAlpha = 1; }
  }
  crystal(c, q, P) {
    const s = Math.abs(Math.cos(q.ph)) * .7 + .3, y = q.y + Math.sin(q.ph * .8) * 3;
    glowDot(c, q.x, y, 15, P.acc); c.fillStyle = P.acc; c.strokeStyle = '#fff'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(q.x, y - 10); c.lineTo(q.x + 7 * s, y); c.lineTo(q.x, y + 10); c.lineTo(q.x - 7 * s, y); c.closePath(); c.fill(); c.stroke();
  }
  power(c, q, t) {
    const col = q.k === 'magnet' ? '#ff5a7a' : q.k === 'shield' ? '#5ad2ff' : '#ffe14d', y = q.y + Math.sin(t * 4) * 5;
    glowDot(c, q.x, y, 26, col); c.fillStyle = '#0a0f26'; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(q.x, y, 17, 0, TAU); c.fill(); c.stroke();
    c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
    if (q.k === 'magnet') { c.arc(q.x, y + 1, 7, Math.PI, 0); c.moveTo(q.x - 7, y + 1); c.lineTo(q.x - 7, y + 7); c.moveTo(q.x + 7, y + 1); c.lineTo(q.x + 7, y + 7); }
    else if (q.k === 'shield') { c.arc(q.x, y, 8, 0, TAU); }
    else { c.moveTo(q.x + 3, y - 9); c.lineTo(q.x - 5, y + 1); c.lineTo(q.x + 1, y + 1); c.lineTo(q.x - 3, y + 9); }
    c.stroke();
  }
  gate(c, x, P, t) {
    c.fillStyle = '#10161f'; c.fillRect(x - 6, GROUND - 190, 12, 190); c.fillRect(x - 6 + 0, GROUND - 190, 12, 12);
    for (let i = 0; i < 8; i++) { c.fillStyle = (i % 2) ? '#fff' : '#111'; c.fillRect(x - 30, GROUND - 190 + i * 7 + 14, 24, 7); }
    c.fillStyle = P.acc; c.globalAlpha = .18 + .08 * Math.sin(t * 6); c.fillRect(x - 40, GROUND - 190, 80, 190); c.globalAlpha = 1;
    c.font = '800 20px "Segoe UI",system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('FINISH', x, GROUND - 200);
  }
  boss(c, run, t, g) {
    const x = W - 130 + Math.sin(t * 1.4) * 14, y = 120 + Math.sin(t * 2.1) * 12, P = this.lv.pal;
    glowDot(c, x, y, 90, P.obs2); c.save(); c.translate(x, y); c.rotate(t * .4); c.strokeStyle = P.acc; c.lineWidth = 4; c.fillStyle = '#12041f';
    c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); } c.closePath(); c.fill(); c.stroke(); c.restore();
    c.fillStyle = P.obs2; c.beginPath(); c.ellipse(x - 6, y, 26, 14 + Math.sin(t * 3) * 3, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 12, y, 5, 0, TAU); c.fill();
    c.font = '800 12px "Segoe UI",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.globalAlpha = .7; c.fillText('SENTINEL', x, y + 78); c.globalAlpha = 1;
  }
}
