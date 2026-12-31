'use strict';
(() => {
  const $ = id => document.getElementById(id), canvas = $('game');
  let renderer;
  try { renderer = new AS.Renderer(canvas); }
  catch (e) { console.error(e); $('fatal').classList.add('show'); $('fatalMsg').textContent = e.message; return; }
  const ui = new AS.UI(), game = new AS.Game(renderer, ui);
  AS.game = game;
  AS.Input.init(canvas);
  const touchLike = matchMedia('(pointer: coarse)').matches;
  const cfg = Object.assign({ quality: 'auto', music: 55, sfx: 80, muted: false, shake: false, numbers: true, diff: 'normal' }, AS.store.get('cfg', {}));
  let autoLevel = touchLike ? 'medium' : 'high';
  function apply() {
    const q = cfg.quality === 'auto' ? autoLevel : cfg.quality;
    if (renderer.qName !== q) renderer.setQuality(q);
    Object.assign(game.opts, { shake: cfg.shake, numbers: cfg.numbers, diff: cfg.diff });
    Object.assign(AS.Audio, { muted: cfg.muted, musicVol: cfg.music / 100, sfxVol: cfg.sfx / 100 }); AS.Audio.apply();
    $('mute').textContent = cfg.muted ? '🔇' : '🔊';
    AS.store.set('cfg', cfg);
  }
  for (const k of ['quality', 'music', 'sfx', 'shake', 'numbers', 'diff']) {
    const el = $('s_' + k), box = el.type === 'checkbox';
    if (box) el.checked = cfg[k]; else el.value = cfg[k];
    el.oninput = () => { cfg[k] = box ? el.checked : el.type === 'range' ? +el.value : el.value; apply(); };
  }
  apply();

  let back = 'title';
  const goTitle = () => { game.reset(); game.state = 'title'; AS.Audio.playing = false; ui.hudVisible(false); $('banner').classList.remove('show'); ui.screen('title'); };
  const play = () => {
    AS.Audio.init(); apply(); ui.screen(null); ui.hudVisible(true); AS.Input.pressed.length = 0; game.start();
    if (touchLike && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  };
  const pause = () => { if (game.state !== 'playing' || game.hero.dead >= 0) return; game.state = 'paused'; AS.Input.mouse.down = false; ui.screen('pause'); };
  const resume = () => { game.state = 'playing'; ui.screen(null); };
  const open = name => { back = game.state === 'paused' ? 'pause' : 'title'; ui.screen(name); };
  const actions = {
    play, retry: play, resume, pause, menu: goTitle, how: () => open('how'), settings: () => open('settings'), back: () => ui.screen(back),
    mute: () => { AS.Audio.init(); cfg.muted = !cfg.muted; apply(); },
    full: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
  };
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { AS.Audio.init(); AS.Audio.play('click'); actions[b.dataset.go](); b.blur(); }));
  document.querySelectorAll('#slots .slot').forEach(s => s.addEventListener('click', () => AS.Input.pressed.push('w' + (Object.keys(AS.WEAPONS).indexOf(s.dataset.w) + 1))));
  addEventListener('keydown', e => {
    if (game.state === 'levelup') { const i = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code); if (i >= 0) $('cards').children[i % 3]?.click(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); AS.Audio.ctx?.suspend(); } else AS.Audio.ctx?.resume(); });
  addEventListener('pointerdown', () => AS.Audio.init(), { once: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });

  function handle() {
    for (const a of AS.Input.pressed.splice(0)) {
      if (a === 'mute') actions.mute();
      else if (a === 'pause') { if (game.state === 'playing') pause(); else if (game.state === 'paused') resume(); }
      else if (game.state === 'playing') game.ability(a);
    }
  }
  let last = performance.now(), frames = 0, acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = Math.min(.1, (now - last) / 1000); last = now; if (dt <= 0) return;
    // خفض الجودة تلقائياً على الأجهزة الضعيفة
    if (cfg.quality === 'auto' && game.state === 'playing') { frames++; acc += dt; if (acc > 4) { if (frames / acc < 42 && autoLevel !== 'low') { autoLevel = autoLevel === 'high' ? 'medium' : 'low'; apply(); } frames = acc = 0; } }
    AS.Input.pollPad(); handle();
    let left = dt; while (left > 1e-4) { const s = Math.min(left, 1 / 60); game.update(s); left -= s; }
    if (game.state === 'playing') ui.update(game, dt); else if (ui.bannerT > 0 && game.state !== 'paused') ui.update(game, dt);
    game.render(game.state === 'paused' || game.state === 'levelup' ? 0.0001 : dt);
    ui.overlay(game);
  }
  requestAnimationFrame(loop);
  $('loading').remove();
})();
