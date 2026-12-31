'use strict';
/* كل الأصوات والموسيقى مولّدة عبر WebAudio — لا ملفات خارجية */
(() => {
  const A = AS.Audio = { ctx: null, muted: false, sfxVol: .8, musicVol: .55, last: {}, boss: false, playing: false };
  A.init = () => {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = A.ctx = new C();
    const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    A.master = c.createGain(); A.master.connect(comp);
    A.sfx = c.createGain(); A.sfx.connect(A.master); A.music = c.createGain(); A.music.connect(A.master);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; A.noise = buf;
    // صدى للقاعة
    const ir = c.createBuffer(2, c.sampleRate * 2.2 | 0, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
    A.verb = c.createConvolver(); A.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .3; A.verb.connect(vg); vg.connect(A.music);
    A.apply(); A.next = c.currentTime + .1; A.step = 0; setInterval(A.schedule, 100);
  };
  A.apply = () => { if (!A.ctx) return; A.master.gain.value = A.muted ? 0 : 1; A.sfx.gain.value = A.sfxVol; A.music.gain.value = A.musicVol; };
  function tone(f0, f1, dur, type, vol, when = 0, dest, filter, attack = .005) {
    const c = A.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = o; if (filter) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filter; o.connect(fl); n = fl; }
    n.connect(g); g.connect(dest || A.sfx); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol, ftype, f0, f1, when = 0, dest, q = 1, attack = .005) {
    const c = A.ctx, t = c.currentTime + when, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = A.noise; f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || A.sfx); s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  const S = {
    sword: () => { noise(.2, .5, 'bandpass', 600, 4200, 0, null, 2, .05); tone(1800, 900, .08, 'triangle', .05); },
    axe: () => { noise(.34, .55, 'bandpass', 250, 1500, 0, null, 1.5, .12); },
    slam: () => { tone(130, 32, .6, 'sine', 1); noise(.55, .8, 'lowpass', 1400, 80); },
    bow: () => { tone(330, 90, .14, 'sawtooth', .2, 0, null, 1800); noise(.18, .25, 'highpass', 3000, 7000); },
    hit: () => { noise(.09, .55, 'lowpass', 2600, 300); tone(190, 60, .1, 'square', .16, 0, null, 900); },
    clang: () => { for (const f of [820, 1370, 2210]) tone(f, f * .98, .22, 'triangle', .07); noise(.05, .3, 'highpass', 4000, 4000); },
    die: () => { tone(AS.rand(220, 320), 50, .32, 'sawtooth', .18, 0, null, 1100); noise(.28, .35, 'lowpass', 1800, 120); },
    growl: () => { const f = AS.rand(60, 110); tone(f * 1.4, f, .5, 'sawtooth', .14, 0, null, 500, .1); tone(f * 1.47, f * .93, .5, 'sawtooth', .12, 0, null, 600, .1); },
    screech: () => { tone(1500, 700, .25, 'sawtooth', .06, 0, null, 3200); },
    cast: () => { tone(220, 880, .5, 'sine', .14, 0, null, null, .2); tone(331, 1320, .5, 'triangle', .07, 0, null, null, .2); },
    xp: () => { const f = 700 * Math.pow(2, ((A.xpN = (A.xpN || 0) + 1) % 8) / 12); tone(f, f * 1.5, .09, 'sine', .13); },
    coin: () => { tone(1250, 1250, .06, 'square', .05); tone(1660, 1660, .12, 'square', .05, .06); },
    heal: () => { [392, 494, 587, 784].forEach((f, i) => tone(f, f, .6, 'sine', .15, i * .08, null, null, .05)); },
    level: () => { [392, 523, 659, 784, 1046].forEach((f, i) => { tone(f, f, .45, 'triangle', .17, i * .07); }); },
    evolve: () => { noise(1.6, .5, 'bandpass', 150, 5000, 0, null, 1.2, 1.2); [196, 247, 294, 392, 494, 587].forEach((f, i) => tone(f, f, 1.6, 'sawtooth', .08, .9 + i * .02, null, 2600, .05)); tone(100, 30, 1.2, 'sine', 1, .9); },
    hurt: () => { tone(240, 90, .25, 'sawtooth', .3, 0, null, 800); noise(.15, .4, 'lowpass', 900, 200); },
    dash: () => { noise(.3, .4, 'bandpass', 2400, 300, 0, null, 1.2, .03); },
    burst: () => { tone(90, 30, .8, 'sine', 1); noise(.8, .7, 'lowpass', 4000, 100); tone(440, 110, .4, 'sawtooth', .15, 0, null, 2000); },
    boom: () => { tone(100, 30, .5, 'sine', .7); noise(.45, .5, 'lowpass', 1800, 90); },
    zap: () => { noise(.14, .3, 'highpass', 2500, 6000); tone(900, 120, .12, 'square', .07); },
    horn: () => { [73, 110, 146].forEach(f => tone(f, f * 1.01, 1.7, 'sawtooth', .17, 0, null, 700, .35)); },
    roar: () => { tone(110, 45, 1.3, 'sawtooth', .4, 0, null, 600, .15); tone(117, 41, 1.3, 'square', .2, 0, null, 400, .15); noise(1.2, .35, 'lowpass', 900, 150, 0, null, 1, .2); },
    click: () => { tone(520, 700, .07, 'triangle', .15); },
    over: () => { [220, 208, 175, 146].forEach((f, i) => tone(f, f * .97, 1.1, 'sawtooth', .13, i * .45, null, 900, .1)); }
  };
  A.play = (name, gap = .045) => {
    if (!A.ctx || A.muted || A.ctx.state !== 'running') return;
    const now = A.ctx.currentTime; if (now - (A.last[name] || 0) < gap) return; A.last[name] = now; S[name]();
  };
  /* موسيقى ملحمية: وسادة أوتار + طبول + لحن هادئ في سلم ري الصغير */
  const CHORDS = [[38, 50, 53, 57], [34, 46, 50, 53], [41, 48, 53, 57], [36, 48, 52, 55]];
  const MELODY = [74, 0, 0, 72, 69, 0, 0, 0, 70, 0, 69, 0, 65, 0, 0, 0, 69, 0, 72, 0, 77, 0, 76, 0, 72, 0, 0, 0, 0, 0, 0, 0];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  A.schedule = () => {
    const c = A.ctx; if (!c || c.state !== 'running') return;
    const beat = A.boss ? .21 : .3;
    if (A.next < c.currentTime) A.next = c.currentTime + .05;
    while (A.next < c.currentTime + .3) {
      const s = A.step % 16, bar = (A.step / 16 | 0) % 4, w = A.next - c.currentTime, ch = CHORDS[bar];
      if (!A.muted && A.musicVol > 0) {
        if (s === 0) ch.forEach(n => { for (const d of [.997, 1.004]) tone(hz(n) * d, hz(n) * d, beat * 17, 'sawtooth', .022, w, A.music, 850, beat * 5); tone(hz(n + 12), hz(n + 12), beat * 16, 'triangle', .012, w, A.verb, null, beat * 6); });
        if (A.playing) {
          if (s % 8 === 0 || s === 6 || (A.boss && s % 4 === 2)) { tone(95, 38, .45, 'sine', .42, w, A.music); noise(.2, .12, 'lowpass', 400, 80, w, A.music); }
          if (s === 4 || s === 12) { noise(.25, .1, 'bandpass', 900, 300, w, A.music); tone(150, 80, .2, 'sine', .16, w, A.music); }
          if (A.boss && s % 2 === 0) tone(hz(ch[0]), hz(ch[0]), beat * .9, 'square', .05, w, A.music, 420);
        }
        const note = MELODY[(A.step % 64) / 2 | 0];
        if (A.step % 2 === 0 && note && (A.step / 64 | 0) % 2 === 1) { tone(hz(note), hz(note), beat * 4, 'triangle', .05, w, A.verb, null, .04); tone(hz(note), hz(note), beat * 3, 'sine', .03, w, A.music, null, .04); }
      }
      A.next += beat; A.step++;
    }
  };
})();
