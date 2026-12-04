// Fully synthesised audio (Web Audio API): SFX + procedural music. No audio files needed.
export class AudioSys {
  constructor(store) { this.store = store; this.ctx = null; this.cfg = null; this.pending = null; this.timer = null; this.step = 0; this.nextT = 0; }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      const c = this.ctx; this.master = c.createGain(); const comp = c.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(c.destination);
      this.sfxG = c.createGain(); this.sfxG.connect(this.master);
      this.musF = c.createBiquadFilter(); this.musF.type = 'lowpass'; this.musF.frequency.value = 12000;
      this.musG = c.createGain(); this.musG.connect(this.musF); this.musF.connect(this.master);
      const n = c.sampleRate; this.nb = c.createBuffer(1, n, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.apply();
    if (this.pending) { const p = this.pending; this.pending = null; this.startMusic(p); }
  }
  apply() {
    if (!this.ctx) return; const s = this.store.d.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.mute ? 0 : s.master, t, .02);
    this.musG.gain.setTargetAtTime(s.music * .5, t, .05);
    this.sfxG.gain.setTargetAtTime(s.sfx, t, .02);
  }
  tone(f, d, type = 'square', v = .15, f2 = null, delay = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.sfxG); o.start(t); o.stop(t + d + .03);
  }
  noise(d, v, f = 2000, type = 'lowpass', delay = 0, dest) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nb; fl.type = type; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(dest || this.sfxG); s.start(t, Math.random() * .5); s.stop(t + d + .03);
  }
  sfx(n, a) {
    if (!this.ctx) return;
    switch (n) {
      case 'click': this.tone(660, .06, 'square', .07, 880); break;
      case 'back': this.tone(440, .07, 'square', .07, 330); break;
      case 'jump': this.tone(300, .16, 'square', .1, 720); break;
      case 'djump': this.tone(480, .2, 'triangle', .14, 1200); break;
      case 'land': this.noise(.08, .16, 500); break;
      case 'slide': this.noise(.22, .12, 1800, 'bandpass'); break;
      case 'step': this.noise(.03, .035, 1400); break;
      case 'crystal': { const f = 880 * (1 + .07 * Math.min(a || 1, 8)); this.tone(f, .09, 'triangle', .13); this.tone(f * 1.5, .12, 'sine', .09, null, .05); break; }
      case 'power': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .12, 'square', .08, null, i * .06)); break;
      case 'hit': this.noise(.35, .35, 900); this.tone(140, .35, 'sawtooth', .22, 40); break;
      case 'shield': this.tone(800, .25, 'sine', .18, 200); this.noise(.15, .15, 3000, 'highpass'); break;
      case 'ability': if (a === 'vex') this.tone(600, .6, 'sine', .2, 120); else if (a === 'nova') { this.noise(.3, .25, 2500, 'bandpass'); this.tone(200, .3, 'sawtooth', .12, 900); } else { this.tone(300, .4, 'triangle', .2, 900); this.noise(.2, .2, 600); } break;
      case 'near': this.tone(1200, .08, 'square', .07, 1800); break;
      case 'boom': this.noise(.5, .3, 300); this.tone(80, .4, 'sine', .25, 30); break;
      case 'warn': this.tone(900, .07, 'square', .05); break;
      case 'complete': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, .22, 'triangle', .15, null, i * .11)); break;
      case 'fail': this.tone(300, .55, 'sawtooth', .18, 60); break;
      case 'unlock': this.tone(988, .1, 'square', .09); this.tone(1319, .25, 'square', .09, null, .1); break;
      case 'buy': this.tone(700, .08, 'triangle', .12); this.tone(1050, .15, 'triangle', .12, null, .07); break;
    }
  }
  startMusic(cfg) {
    if (!this.ctx) { this.pending = cfg; return; }
    this.stopMusic(); this.cfg = cfg; this.step = 0; this.nextT = this.ctx.currentTime + .05;
    this.musF.frequency.setTargetAtTime(12000, this.ctx.currentTime, .05);
    this.timer = setInterval(() => this.tick(), 30);
  }
  stopMusic() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  pauseMusic() { this.stopMusic(); if (this.ctx) this.musF.frequency.setTargetAtTime(400, this.ctx.currentTime, .05); }
  resumeMusic() { if (!this.ctx || !this.cfg || this.timer) return; this.nextT = this.ctx.currentTime + .05; this.musF.frequency.setTargetAtTime(12000, this.ctx.currentTime, .05); this.timer = setInterval(() => this.tick(), 30); }
  tick() {
    const c = this.ctx, cfg = this.cfg; if (!c || !cfg) return;
    if (this.nextT < c.currentTime - .2) this.nextT = c.currentTime + .05;
    while (this.nextT < c.currentTime + .15) { this.play(this.step, this.nextT); this.nextT += 60 / cfg.bpm / 4; this.step = (this.step + 1) % 64; }
  }
  note(f, t, d, type, v, cut) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    if (cut) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); fl.connect(g); } else o.connect(g);
    g.connect(this.musG); o.start(t); o.stop(t + d + .02);
  }
  play(s, t) {
    const cfg = this.cfg, fr = n => cfg.root * Math.pow(2, n / 12), bar = s >> 4, st = s & 15, pr = cfg.prog[bar & 3], sd = 60 / cfg.bpm / 4;
    if (cfg.menu) { if (st === 0) this.note(fr(pr - 12), t, sd * 14, 'sine', .5); if (st % 4 === 2) this.note(fr(pr + 12 + cfg.scale[(st + bar) % cfg.scale.length]), t, sd * 3, 'triangle', .12); return; }
    if (st % 4 === 0) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g); g.connect(this.musG); o.start(t); o.stop(t + .17); }
    if (st === 4 || st === 12) this.noise(.12, .22, 2500, 'bandpass', t - this.ctx.currentTime, this.musG);
    if (st % 2 === 1) this.noise(.04, .07, 7000, 'highpass', t - this.ctx.currentTime, this.musG);
    if ([0, 3, 6, 8, 11, 14].includes(st)) this.note(fr(pr - 12), t, sd * 2.4, 'sawtooth', .28, 520);
    if (st % 2 === 0) this.note(fr(pr + 12 + cfg.scale[(st * 3 + bar * 2) % cfg.scale.length]), t, sd * 1.6, 'square', .07, 3000);
  }
}
