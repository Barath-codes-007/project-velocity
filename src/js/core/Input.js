// Keyboard, touch buttons and swipe gestures -> simple flags the game loop consumes.
const J = ['Space', 'ArrowUp', 'KeyW'], S = ['ArrowDown', 'KeyS'], A = ['ShiftLeft', 'ShiftRight', 'KeyE', 'KeyX'];
export class Input {
  constructor(stage, canvas) {
    this.jumpReq = false; this.abReq = false; this.jumpHeld = false; this.slideHeld = false;
    this.active = false; this.on = {};
    addEventListener('keydown', e => {
      const c = e.code, game = J.includes(c) || S.includes(c) || A.includes(c);
      if (c === 'KeyP' || c === 'Escape') { if (!e.repeat) this.on.pause && this.on.pause(); return; }
      if (c === 'KeyM') { if (!e.repeat) this.on.mute && this.on.mute(); return; }
      if (c === 'KeyR') { if (!e.repeat && this.active) this.on.restart && this.on.restart(); return; }
      if (!this.active || !game) return;
      e.preventDefault(); if (e.repeat) return;
      if (J.includes(c)) { this.jumpReq = true; this.jumpHeld = true; }
      else if (S.includes(c)) this.slideHeld = true;
      else this.abReq = true;
    });
    addEventListener('keyup', e => { if (J.includes(e.code)) this.jumpHeld = false; if (S.includes(e.code)) this.slideHeld = false; });
    addEventListener('blur', () => { this.release(); this.on.blur && this.on.blur(); });
    // on-screen buttons
    stage.querySelectorAll('[data-t]').forEach(b => {
      const k = b.dataset.t;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!this.active) return;
        if (k === 'jump') { this.jumpReq = true; this.jumpHeld = true; } else if (k === 'slide') this.slideHeld = true; else this.abReq = true; b.classList.add('down'); });
      const up = e => { e.stopPropagation(); if (k === 'jump') this.jumpHeld = false; if (k === 'slide') this.slideHeld = false; b.classList.remove('down'); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    });
    // swipe / tap on the playfield
    let sy = 0, sx = 0, id = null, swiped = false;
    canvas.addEventListener('pointerdown', e => { if (!this.active || e.pointerType === 'mouse') return; id = e.pointerId; sy = e.clientY; sx = e.clientX; swiped = false;
      canvas.setPointerCapture(id); this.jumpReq = true; this.jumpHeld = true; });
    canvas.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dy = e.clientY - sy;
      if (dy > 36 && !swiped) { swiped = true; this.jumpHeld = false; this.jumpReq = false; this.slideHeld = true; } });
    const end = e => { if (e.pointerId !== id) return; id = null; this.jumpHeld = false; this.slideHeld = false; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  }
  release() { this.jumpHeld = this.slideHeld = false; this.jumpReq = this.abReq = false; }
}
