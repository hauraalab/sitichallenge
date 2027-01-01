// Papan kekunci, gamepad dan joystick terapung (sentuh / mouse).
import { $ } from './ui.js';

const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
export class Input {
  constructor(canvas, on) {
    this.down = new Set();
    this.stick = [0, 0];
    this.id = null;
    this.pad = {};
    this.on = on;
    addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.target.closest?.('input')) return;
      if (KEYS[e.code]) { this.down.add(e.code); if (on.playing()) e.preventDefault(); return; }
      if (e.repeat || !on.playing()) return;
      const a = { Space: 'call', KeyE: 'act', Enter: 'act', KeyM: 'book', KeyP: 'pause', Escape: 'pause' }[e.code];
      if (a) { e.preventDefault(); on[a](); }
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.clear());
    const s = $('stick');
    const knob = s.firstElementChild;
    canvas.addEventListener('pointerdown', (e) => {
      if (this.id !== null || !on.playing()) return;
      this.id = e.pointerId;
      const r = canvas.getBoundingClientRect();
      this.o = [e.clientX, e.clientY];
      s.style.left = e.clientX - r.left + 'px';
      s.style.top = e.clientY - r.top + 'px';
      knob.style.translate = '0 0';
      s.classList.add('on');
      try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer sintetik */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.id) return;
      let dx = e.clientX - this.o[0];
      let dy = e.clientY - this.o[1];
      const d = Math.hypot(dx, dy);
      const m = Math.min(d, 52);
      if (d > 0) { dx *= m / d; dy *= m / d; }
      knob.style.translate = `${dx}px ${dy}px`;
      this.stick = d < 7 ? [0, 0] : [dx / 46, dy / 46];
    });
    const up = (e) => { if (e.pointerId === this.id) { this.id = null; this.stick = [0, 0]; s.classList.remove('on'); } };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  clear() { this.down.clear(); this.stick = [0, 0]; this.id = null; $('stick').classList.remove('on'); }
  gamepad() {
    const g = [...(navigator.getGamepads?.() || [])].find(Boolean);
    if (!g) return [0, 0];
    const b = (i) => g.buttons[i]?.pressed;
    for (const [i, a] of [[0, 'call'], [2, 'act'], [1, 'act'], [3, 'book'], [9, 'pause']]) { const p = b(i); if (p && !this.pad[i] && this.on.playing()) this.on[a](); this.pad[i] = p; }
    const v = [g.axes[0] || 0, g.axes[1] || 0];
    if (b(14)) v[0] = -1; if (b(15)) v[0] = 1; if (b(12)) v[1] = -1; if (b(13)) v[1] = 1;
    return Math.hypot(...v) < 0.22 ? [0, 0] : v;
  }
  move() {
    let [x, y] = this.stick;
    for (const k of this.down) { x += KEYS[k][0]; y += KEYS[k][1]; }
    const g = this.gamepad();
    x += g[0]; y += g[1];
    const l = Math.hypot(x, y);
    return l > 1 ? [x / l, y / l] : [x, y];
  }
}
