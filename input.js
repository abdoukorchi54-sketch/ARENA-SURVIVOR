'use strict';
/* لوحة المفاتيح + الفأرة + اللمس (عصا افتراضية) + يد التحكم */
(() => {
  const I = AS.Input = { keys: {}, mouse: { x: 0, y: 0, down: false, used: false }, stick: { x: 0, y: 0, id: null }, touchAtk: false, pressed: [], touch: false, pad: { x: 0, y: 0, ax: 0, ay: 0, atk: false, prev: [] } };
  const press = a => I.pressed.push(a);
  const KEYMAP = { Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyQ: 'q', KeyE: 'e', KeyR: 'r', Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', Escape: 'pause', KeyP: 'pause', KeyM: 'mute' };
  I.init = canvas => {
    addEventListener('keydown', e => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') e.preventDefault(); I.keys[e.code] = true; if (!e.repeat && KEYMAP[e.code]) press(KEYMAP[e.code]); });
    addEventListener('keyup', e => I.keys[e.code] = false);
    addEventListener('blur', () => { I.keys = {}; I.mouse.down = false; I.touchAtk = false; resetStick(); });
    addEventListener('mousemove', e => { I.mouse.x = e.clientX; I.mouse.y = e.clientY; I.mouse.used = true; });
    canvas.addEventListener('mousedown', e => { if (I.touch) return; if (e.button === 0) I.mouse.down = true; if (e.button === 2) press('dash'); });
    addEventListener('mouseup', e => { if (e.button === 0) I.mouse.down = false; });
    addEventListener('contextmenu', e => e.preventDefault());
    const zone = document.getElementById('stickZone'), base = document.getElementById('stick'), knob = document.getElementById('knob');
    let ox = 0, oy = 0;
    function resetStick() { I.stick.id = null; I.stick.x = I.stick.y = 0; base.classList.remove('on'); base.style.left = base.style.top = ''; knob.style.transform = ''; }
    const move = e => {
      let dx = e.clientX - ox, dy = e.clientY - oy; const R = 55, l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; }
      knob.style.transform = `translate(${dx}px,${dy}px)`; I.stick.x = dx / R; I.stick.y = dy / R;
    };
    zone.addEventListener('pointerdown', e => { e.preventDefault(); if (I.stick.id !== null) return; I.stick.id = e.pointerId; zone.setPointerCapture(e.pointerId); ox = e.clientX; oy = e.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on'); move(e); });
    zone.addEventListener('pointermove', e => { if (e.pointerId === I.stick.id) move(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(ev, e => { if (e.pointerId === I.stick.id) resetStick(); });
    document.querySelectorAll('[data-act]').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); if (b.dataset.act === 'atk') { I.touchAtk = true; b.setPointerCapture(e.pointerId); } else press(b.dataset.act); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { b.classList.remove('down'); if (b.dataset.act === 'atk') I.touchAtk = false; });
    });
    const setTouch = () => { I.touch = true; document.body.classList.add('touch'); };
    addEventListener('touchstart', setTouch, { passive: true });
    if (matchMedia('(pointer: coarse)').matches) setTouch();
  };
  I.pollPad = () => {
    const p = navigator.getGamepads && [...navigator.getGamepads()].find(g => g); const d = I.pad;
    if (!p) { d.x = d.y = d.ax = d.ay = 0; d.atk = false; return; }
    const dz = v => Math.abs(v) > .18 ? v : 0;
    d.x = dz(p.axes[0]); d.y = dz(p.axes[1]); d.ax = dz(p.axes[2] || 0); d.ay = dz(p.axes[3] || 0);
    const b = i => p.buttons[i] && p.buttons[i].pressed; d.atk = b(7) || b(2);
    const map = { 0: 'dash', 1: 'e', 3: 'q', 5: 'r', 4: 'nextw', 9: 'pause' };
    for (const i in map) { if (b(i) && !d.prev[i]) press(map[i]); d.prev[i] = b(i); }
  };
  I.move = () => {
    const k = I.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    x += I.stick.x + I.pad.x; y += I.stick.y + I.pad.y;
    const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : l < .12 ? [0, 0] : [x, y];
  };
})();
