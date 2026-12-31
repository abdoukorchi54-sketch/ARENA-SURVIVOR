'use strict';
/* منطق اللعبة: البطل، الوحوش، القتال، الموجات، المؤثرات */
(() => {
  const { clamp, lerp, rand, pick, angDiff, TAU, M4 } = AS;
  const sin = Math.sin, cos = Math.cos, hyp = Math.hypot;
  const sfx = (n, g) => AS.Audio.play(n, g);
  const C = { fire: [1, .34, .04], ember: [1, .5, .1], white: [1, .85, .65], blue: [.15, .5, 1], gold: [1, .68, .12], red: [1, .06, .03], purple: [.55, .15, 1], smoke: [.25, .2, .3], cyan: [.4, .8, 1] };
  const root = M4.create();

  AS.Game = class {
    constructor(renderer, ui) {
      this.r = renderer; this.ui = ui;
      const a = AS.buildArena();
      renderer.statics = renderer.rawMesh(a.statics); renderer.floor = renderer.rawMesh(a.floor);
      this.braziers = a.braziers; this.obstacles = a.obstacles;
      this.opts = { shake: false, numbers: true, diff: 'normal' };
      this.capeData = new Float32Array(6 * 9 * 6 * 14); this.cape = renderer.rawMesh(this.capeData, true);
      this.time = 0; this.camPos = [0, 14, 13]; this.camT = [0, 0, 0];
      this.reset(); this.state = 'title';
    }

    reset() {
      this.hero = { x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: 0, hp: 120, maxHp: 120, level: 1, xp: 0, weapon: 'sword', unlocked: ['sword'], atk: -1, atkDone: false, combo: 0, comboT: 0, atkCd: 0, dashT: 0, dashCd: 0, inv: 0, hurtT: 0, cast: 0, dead: -1, phase: 0, speedK: 0, moveDir: 1, healT: 0 };
      this.s = { dmg: 1, move: 1, aspd: 1, range: 1, crit: .07, armor: 1, magnet: 1, dashCd: 1, dashDmg: 0, leech: 0, orbit: 0, bolt: 0, burst: 0, multi: 0, pierce: 1 };
      this.taken = {}; this.cd = { q: 0, e: 0 }; this.rage = 0;
      this.enemies = []; this.shots = []; this.drops = []; this.fx = []; this.parts = []; this.debris = []; this.texts = []; this.meteors = []; this.queue = []; this.bolts = [];
      this.wave = 0; this.waveT = 1.2; this.waveState = 'break'; this.spawnT = 0; this.kills = 0; this.coins = 0; this.score = 0; this.streak = 0; this.streakT = 0; this.bestStreak = 0;
      this.pending = 0; this.slow = 0; this.stop = 0; this.shake = 0; this.evo = 0; this.overT = 0; this.played = 0; this.boss = null; this.rerolls = 0; this.hurtFx = 0; this.abFx = 0;
      this.capeInit = false; AS.Audio.boss = false;
    }
    start() { this.reset(); this.state = 'playing'; AS.Audio.playing = true; this.ui.hud(this); }

    /* ---------- المؤثرات ---------- */
    spark(x, y, z, col, n, speed = 6, size = .14, life = .5, grav = 12, type = 2) {
      n = Math.ceil(n * this.r.q.parts);
      for (let i = 0; i < n && this.parts.length < 2600; i++) {
        const a = rand(0, TAU), u = rand(-.3, 1), v = rand(.3, 1) * speed;
        this.parts.push({ x, y, z, vx: cos(a) * v, vy: u * v * .8, vz: sin(a) * v, t: 0, life: life * rand(.6, 1.3), size: size * rand(.6, 1.5), col, grav, type, a: 2.2 });
      }
    }
    glow(x, y, z, col, size, life, vy = 0, a = 1.4) { if (this.parts.length < 2600) this.parts.push({ x, y, z, vx: 0, vy, vz: 0, t: 0, life, size, col, grav: 0, type: 0, a }); }
    ring(x, z, r0, r1, col, life, a = 1.6, type = 0, y = .08) { this.fx.push({ kind: 'ring', x, z, y, r0, r1, col, t: 0, life, a, type }); }
    slash(dir, half, radius, col, life, y = 1.1) { this.fx.push({ kind: 'slash', t: 0, life, dir, half, radius, col, y }); }
    text(x, y, z, str, color, size = 18) { if (this.texts.length < 70) this.texts.push({ x: x + rand(-.3, .3), y, z, str, color, size, t: 0 }); }
    addShake(v) { if (this.opts.shake) this.shake = Math.min(.5, this.shake + v); }

    /* ---------- القتال ---------- */
    damage(e, amount, from, knock = 0, noBolt = false) {
      if (e.dead || e.spawn > 0) return false;
      const crit = Math.random() < this.s.crit; const d = amount * (crit ? 1.9 : 1) * rand(.9, 1.1);
      e.hp -= d; e.flash = .12;
      const y = (e.y || 0) + e.def.h * .7;
      if (this.opts.numbers) this.text(e.x, y + .4, e.z, Math.round(d), crit ? '#ffd23f' : '#fff2e0', crit ? 27 : 17);
      this.spark(e.x, y * .85, e.z, e.def.color, crit ? 18 : 9, 7, .13);
      this.glow(e.x, y * .85, e.z, C.white, crit ? 1.3 : .8, .1);
      if (from && knock) { const dx = e.x - from[0], dz = e.z - from[1], l = hyp(dx, dz) || 1, k = knock / (e.def.boss ? 8 : e.def.r > 1 ? 3 : 1); e.kx += dx / l * k; e.kz += dz / l * k; }
      if (!e.def.boss && e.def.r < 1 && knock > 6 && e.atk >= 0 && e.atk < e.def.hitAt) e.atk = -1;
      sfx('hit');
      if (this.s.bolt && !noBolt && Math.random() < .09 * this.s.bolt) this.chain(e, amount * .6);
      if (e.hp <= 0) this.kill(e);
      return true;
    }
    chain(start, dmg) {
      let cur = start; const seen = new Set([start]);
      for (let i = 0; i < 2 + this.s.bolt; i++) {
        let best = null, bd = 7;
        for (const o of this.enemies) { if (o.dead || seen.has(o) || o.spawn > 0) continue; const d = hyp(o.x - cur.x, o.z - cur.z); if (d < bd) { bd = d; best = o; } }
        if (!best) break; seen.add(best);
        this.bolts.push({ a: [cur.x, cur.y + 1, cur.z], b: [best.x, best.y + 1, best.z], t: 0 });
        this.damage(best, dmg, null, 0, true); cur = best;
      }
      sfx('zap', .1);
    }
    kill(e) {
      e.dead = true; this.kills++; this.streak++; this.streakT = 3; this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.score += Math.round(e.def.xp * 10 * (1 + Math.min(this.streak, 50) * .04));
      this.rage = Math.min(100, this.rage + (e.def.boss ? 100 : 1.6 + e.def.xp * .25));
      if (this.s.leech) this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + this.s.leech);
      // تناثر الأشلاء
      this.enemyMatrix(e, root);
      const rig = AS.RIGS[e.def.rig], pose = this.enemyPose(e), h = this.hero;
      const away = Math.atan2(e.x - h.x, e.z - h.z);
      for (const p of AS.worldParts(rig, root, pose)) {
        if (this.debris.length > 420) break;
        const m = p.m, sx = hyp(m[0], m[1], m[2]), sy = hyp(m[4], m[5], m[6]), sz = hyp(m[8], m[9], m[10]);
        const a = away + rand(-1.2, 1.2), v = rand(1, e.def.boss ? 9 : 5);
        this.debris.push({ mesh: p.mesh, mat: p.mat, x: m[12], y: m[13], z: m[14], sx, sy, sz, rx: rand(0, 3), ry: rand(0, 3), rz: 0, wx: rand(-8, 8), wz: rand(-8, 8), vx: sin(a) * v, vy: rand(2, 7), vz: cos(a) * v, t: 0, life: rand(1.1, 2) });
      }
      const y = e.y + e.def.h * .5;
      this.spark(e.x, y, e.z, e.def.color, e.def.boss ? 200 : 26, e.def.boss ? 14 : 7, .18, .8);
      for (let i = 0; i < 5; i++) this.glow(e.x + rand(-.4, .4), y + rand(-.4, .4), e.z + rand(-.4, .4), e.def.color, rand(.5, 1.2), rand(.25, .5), 1.5, .8);
      this.ring(e.x, e.z, .2, e.def.r * 3, e.def.color, .4, 1);
      sfx(e.def.boss ? 'roar' : 'die', .06);
      const gems = e.def.boss ? 30 : Math.max(1, Math.round(e.def.xp / 3));
      for (let i = 0; i < gems; i++) this.drop('xp', e.x, e.z, e.def.xp / gems);
      if (Math.random() < e.def.coin) for (let i = 0; i < Math.ceil(e.def.coin); i++) this.drop('coin', e.x, e.z, 1);
      if (Math.random() < (e.def.boss ? 1 : .035)) this.drop('heart', e.x, e.z, 25);
      if (e.def.boss) { this.slow = 1.6; this.addShake(.5); this.ring(e.x, e.z, 1, 16, C.gold, 1.2, 2); if (!this.enemies.some(o => o.def.boss && !o.dead)) { AS.Audio.boss = false; this.boss = null; this.ui.banner('سقط سيد الهاوية!', 'غنيمة عظيمة', 'gold'); } }
    }
    drop(type, x, z, v) { if (this.drops.length > 500) { const d = this.drops.find(d => d.type === type); if (d) { d.v += v; return; } } const a = rand(0, TAU), s = rand(1, 4); this.drops.push({ type, v, x, z, y: .8, vx: cos(a) * s, vz: sin(a) * s, vy: rand(3, 6), t: 0 }); }
    hurtHero(amount, from) {
      const h = this.hero; if (h.inv > 0 || h.dead >= 0 || this.state !== 'playing') return false;
      const d = amount * this.s.armor * AS.DIFFICULTY[this.opts.diff].dmg;
      h.hp -= d; h.inv = .45; h.hurtT = .3; this.hurtFx = .65; this.abFx = 1; this.streak = 0; this.addShake(.25);
      this.text(h.x, 2.7, h.z, '-' + Math.round(d), '#ff4a3a', 22); this.spark(h.x, 1.3, h.z, C.red, 14, 6); sfx('hurt', .2);
      if (navigator.vibrate && AS.Input.touch) navigator.vibrate(40);
      if (from) { const dx = h.x - from[0], dz = h.z - from[1], l = hyp(dx, dz) || 1; h.vx += dx / l * 6; h.vz += dz / l * 6; }
      if (h.hp <= 0) { h.hp = 0; h.dead = 0; h.atk = -1; this.slow = 2; this.overT = 2.4; AS.Audio.playing = false; sfx('over'); }
      return true;
    }
    wstats(w = this.hero.weapon) { const W = AS.WEAPONS[w]; return { ...W, dmg: W.dmg * this.s.dmg, cd: W.cd / this.s.aspd, range: (W.range || 0) * this.s.range, slam: (W.slam || 0) * this.s.range }; }

    nearest(x, z, max, facing, cone = Math.PI) {
      let best = null, bd = max;
      for (const e of this.enemies) { if (e.dead || e.spawn > 0) continue; const d = hyp(e.x - x, e.z - z) - e.def.r; if (d < bd && (facing === undefined || Math.abs(angDiff(Math.atan2(e.x - x, e.z - z), facing)) < cone)) { bd = d; best = e; } }
      return best;
    }
    startAttack() {
      const h = this.hero, W = this.wstats();
      h.combo = h.weapon === 'sword' && h.comboT > 0 ? (h.combo + 1) % 3 : 0;
      h.atk = 0; h.atkDone = false; h.atkDur = W.cd * (h.combo === 2 ? 1.25 : 1);
      if (h.weapon !== 'bow') { // اندفاعة صغيرة نحو الهدف
        const t = this.nearest(h.x, h.z, W.range + 1.6, h.yaw, 1);
        if (t && hyp(t.x - h.x, t.z - h.z) > 1.8 + t.def.r) { h.vx += sin(h.yaw) * 7; h.vz += cos(h.yaw) * 7; }
      }
    }
    melee(range, arc, dmg, knock) {
      const h = this.hero; let n = 0;
      for (const e of this.enemies) {
        if (e.dead) continue; const dx = e.x - h.x, dz = e.z - h.z, d = hyp(dx, dz);
        if (d - e.def.r > range || (d > 1.1 && Math.abs(angDiff(Math.atan2(dx, dz), h.yaw)) > arc + e.def.r / Math.max(d, 1))) continue;
        if (this.damage(e, dmg, [h.x, h.z], knock)) n++;
      }
      return n;
    }
    releaseAttack() {
      const h = this.hero, W = this.wstats();
      if (h.weapon === 'sword') {
        const spin = h.combo === 2, range = W.range * (spin ? 1.12 : 1), arc = spin ? Math.PI : W.arc;
        this.slash(h.yaw, arc, range + .25, W.color, spin ? .34 : .24);
        if (spin) this.slash(h.yaw + Math.PI, arc, range * .72, C.ember, .3, .7);
        if (h.combo === 1) this.fx[this.fx.length - 1].flip = true;
        const n = this.melee(range, arc, W.dmg * (spin ? 1.6 : 1), spin ? 11 : 6);
        sfx('sword'); if (n) { this.stop = spin ? .07 : .035; this.addShake(.06); }
        for (let i = 0; i < 10 * this.r.q.parts; i++) { const a = h.yaw + rand(-arc, arc), r = rand(range * .6, range); this.glow(h.x + sin(a) * r, rand(.7, 1.5), h.z + cos(a) * r, C.ember, rand(.08, .2), rand(.2, .45), rand(.5, 2), 2); }
      } else if (h.weapon === 'axe') {
        const cx = h.x + sin(h.yaw) * 2.1, cz = h.z + cos(h.yaw) * 2.1;
        this.slash(h.yaw, W.arc, W.range + .3, W.color, .3);
        this.melee(W.range, W.arc, W.dmg * .6, 9);
        this.explode(cx, cz, W.slam, W.dmg * .75, 10);
        this.fx.push({ kind: 'crack', x: cx, z: cz, t: 0, life: 1.8, r: W.slam });
        for (let i = 0; i < 14 * this.r.q.parts; i++) { const a = rand(0, TAU), v = rand(2, 6); this.debris.push({ mesh: 'rock', mat: AS.MAT.stoneDark, x: cx, y: .1, z: cz, sx: rand(.1, .28), sy: rand(.1, .24), sz: rand(.1, .28), rx: 0, ry: 0, rz: 0, wx: rand(-9, 9), wz: rand(-9, 9), vx: cos(a) * v, vy: rand(3, 8), vz: sin(a) * v, t: 0, life: rand(.8, 1.3) }); }
        sfx('slam'); this.stop = .08; this.addShake(.3);
      } else {
        const n = 1 + this.s.multi;
        for (let i = 0; i < n; i++) {
          const a = h.yaw + (i - (n - 1) / 2) * .13;
          this.shots.push({ kind: 'arrow', x: h.x + sin(h.yaw) * .8, y: 1.4, z: h.z + cos(h.yaw) * .8, vx: sin(a) * W.speed, vz: cos(a) * W.speed, dmg: W.dmg, pierce: this.s.pierce, hit: new Set(), t: 0, life: 1.1, yaw: a });
        }
        this.glow(h.x + sin(h.yaw), 1.4, h.z + cos(h.yaw), W.color, 1.2, .15);
        sfx('bow');
      }
    }
    explode(x, z, radius, dmg, knock, col = C.fire) {
      for (const e of this.enemies) if (!e.dead && hyp(e.x - x, e.z - z) - e.def.r < radius) this.damage(e, dmg, [x, z], knock);
      this.ring(x, z, .4, radius * 1.15, col, .45, 2.2); this.ring(x, z, radius * .3, radius, col, .55, 1.4, 1);
      this.spark(x, .3, z, col, 40, radius * 3.2, .2, .7); this.glow(x, .9, z, C.white, radius * .9, .14);
      for (let i = 0; i < 8; i++) this.glow(x + rand(-1, 1), rand(.2, 1.4), z + rand(-1, 1), col, rand(.5, 1.3), rand(.25, .55), rand(1, 3), .9);
    }

    /* ---------- القدرات ---------- */
    ability(k) {
      const h = this.hero; if (h.dead >= 0) return;
      if (k === 'dash') {
        if (h.dashCd > 0) return;
        const m = this.moveVec || [0, 0]; let dx = m[0], dz = m[1]; if (!dx && !dz) { dx = sin(h.yaw); dz = cos(h.yaw); }
        const l = hyp(dx, dz); h.dx = dx / l; h.dz = dz / l; h.dashT = .2; h.dashCd = 1.1 * this.s.dashCd; h.inv = Math.max(h.inv, .34); h.atk = -1; h.yaw = Math.atan2(dx, dz); h.dashHit = new Set();
        this.ring(h.x, h.z, .3, 1.8, C.fire, .3, 1.2); sfx('dash');
      } else if (k === 'q') {
        if (this.cd.q > 0) return; this.cd.q = 9 - this.s.burst * 1.2; h.cast = .5;
        const R = 6 * (1 + this.s.burst * .12) * Math.sqrt(this.s.range);
        this.explode(h.x, h.z, R, 55 * this.s.dmg * (1 + this.s.burst * .35), 16);
        this.ring(h.x, h.z, .5, R * 1.3, C.gold, .7, 2); this.spark(h.x, 1, h.z, C.gold, 80, 16, .2, .8, 4);
        for (const s of this.shots) if (s.kind !== 'arrow' && hyp(s.x - h.x, s.z - h.z) < R) s.life = 0;
        sfx('burst'); this.addShake(.35); this.abFx = 1;
      } else if (k === 'e') {
        if (this.cd.e > 0 || h.hp >= h.maxHp) return; this.cd.e = 18; h.healT = 2; h.cast = .5;
        this.ring(h.x, h.z, 2.5, .5, C.gold, .6, 1.8); sfx('heal');
      } else if (k === 'r') {
        if (this.rage < 100) return; this.rage = 0; h.cast = .5; h.inv = Math.max(h.inv, 1);
        for (let i = 0; i < 22; i++) this.meteors.push({ delay: i * .13, t: 0, x: 0, z: 0, set: false });
        this.ui.banner('مطر الجحيم', '', 'fire', 1.2); sfx('horn');
      } else if (k[0] === 'w' || k === 'nextw') {
        const u = h.unlocked; const w = k === 'nextw' ? u[(u.indexOf(h.weapon) + 1) % u.length] : Object.keys(AS.WEAPONS)[+k[1] - 1];
        if (u.includes(w) && w !== h.weapon) { h.weapon = w; h.atk = -1; this.spark(h.x, 1.3, h.z, AS.WEAPONS[w].color, 25, 5, .14, .5, 2); this.ring(h.x, h.z, 1.6, .3, C.fire, .3, 1.5); sfx('clang'); this.ui.hud(this); }
      }
    }

    /* ---------- التقدم ---------- */
    need(l = this.hero.level) { return Math.round(10 + 6 * (l - 1) + 1.4 * (l - 1) * (l - 1)); }
    gainXp(v) {
      const h = this.hero; h.xp += v;
      while (h.xp >= this.need()) {
        h.xp -= this.need(); h.level++; this.pending++;
        for (const [k, W] of Object.entries(AS.WEAPONS)) if (W.level === h.level && !h.unlocked.includes(k)) this.evolve(k);
        this.ring(h.x, h.z, .5, 4, C.gold, .7, 2); this.spark(h.x, 1, h.z, C.gold, 40, 6, .16, .9, -2);
        this.levelDelay = this.evo > 0 ? 0 : .5;
        sfx('level', .2);
      }
    }
    evolve(k) {
      const h = this.hero; h.unlocked.push(k); h.weapon = k; h.atk = -1; this.evo = 2.6; h.inv = Math.max(h.inv, 3);
      this.ui.banner('تطور السلاح: ' + AS.WEAPONS[k].name, AS.WEAPONS[k].tip, 'fire', 2.6); sfx('evolve');
      for (const e of this.enemies) { const d = hyp(e.x - h.x, e.z - h.z); if (d < 8) { e.kx += (e.x - h.x) / (d || 1) * 14; e.kz += (e.z - h.z) / (d || 1) * 14; } }
    }
    choices() {
      const pool = AS.UPGRADES.filter(u => (this.taken[u.id] || 0) < u.max && (!u.need || this.hero.unlocked.includes(u.need)));
      const out = [];
      while (out.length < 3 && pool.length) {
        const w = pool.map(u => [10, 5, 2.4][u.rarity]); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
        while ((r -= w[i]) > 0) i++;
        out.push(pool.splice(i, 1)[0]);
      }
      return out;
    }
    choose(u) { this.taken[u.id] = (this.taken[u.id] || 0) + 1; u.apply(this.s, this.hero); this.pending--; this.state = 'playing'; this.hero.inv = Math.max(this.hero.inv, 1); this.levelDelay = .25; this.ui.hud(this); }

    nextWave() {
      this.wave++; this.waveState = 'fight'; this.queue = [];
      const d = AS.waveDef(this.wave), D = AS.DIFFICULTY[this.opts.diff];
      for (const k in d) { const n = k === 'boss' ? d[k] : Math.round(d[k] * D.n); for (let i = 0; i < n; i++) this.queue.push(k); }
      this.queue.sort(() => Math.random() - .5);
      // الأنواع الجديدة والزعيم
      const bosses = this.queue.filter(k => k === 'boss'); this.queue = this.queue.filter(k => k !== 'boss'); if (bosses.length) this.queue.splice(Math.min(3, this.queue.length), 0, ...bosses);
      this.spawnT = 1;
      const sub = { 1: 'ابقَ على قيد الحياة', 2: 'وحوش مفترسة تنقضّ قفزاً', 3: 'انتبه للسماء', 4: 'السحرة والعمالقة يقتربون', 5: 'سيد الهاوية قادم' };
      this.ui.banner('الموجة ' + this.wave, sub[this.wave] || (d.boss ? 'سيد الهاوية يعود' : 'تزداد الظلمة'), d.boss ? 'red' : '');
      sfx('horn');
    }
    spawn(type, x, z) {
      const def = AS.ENEMIES[type], D = AS.DIFFICULTY[this.opts.diff], w = this.wave - 1;
      const hp = def.hp * D.hp * (def.boss ? 1 + Math.max(0, this.wave - 5) * .22 : 1 + w * .13 + w * w * .006);
      const e = { type, def, x, z, y: def.fly || 0, yaw: Math.atan2(-x, -z), hp, maxHp: hp, atk: -1, atkDone: false, cd: rand(.5, 1.5), phase: rand(0, 6), seed: rand(0, 9), flash: 0, spawn: def.boss ? 1.8 : .9, spawnMax: def.boss ? 1.8 : .9, kx: 0, kz: 0, slot: rand(0, TAU), speedK: (1 + Math.min(.35, w * .025)) * rand(.9, 1.1), dmgK: 1 + w * .07, mode: '', special: 4, pose: AS.pose(AS.RIGS[def.rig]), pt: 0 };
      this.enemies.push(e);
      this.ring(x, z, def.r * 3.2, def.r * 2.2, def.boss ? C.red : C.purple, e.spawnMax + .2, 1.6, 4);
      this.spark(x, .2, z, def.boss ? C.fire : C.purple, 22, 4, .16, 1, -3);
      if (def.boss) { this.boss = e; AS.Audio.boss = true; sfx('roar'); this.addShake(.4); this.ui.banner(def.name, 'زعيم الحلبة', 'red'); }
      else if (Math.random() < .25) sfx(type === 'bat' ? 'screech' : 'growl', .5);
      return e;
    }
    gate() {
      let g, x, z, i = 0;
      do { g = (Math.random() * 8 | 0) * TAU / 8 + TAU / 16; x = sin(g) * 18.3; z = cos(g) * 18.3; } while (hyp(x - this.hero.x, z - this.hero.z) < 9 && ++i < 10);
      return [x, z];
    }

    /* ---------- التحديث ---------- */
    update(dt) {
      this.time += dt;
      const I = AS.Input;
      if (this.state === 'title') { this.ambient(dt); this.effects(dt); return; }
      if (this.state !== 'playing') return;
      let k = 1;
      if (this.stop > 0) { this.stop -= dt; k = .06; }
      if (this.slow > 0) { this.slow -= dt; k = Math.min(k, .35); }
      if (this.evo > 0) { this.evo -= dt; k = .12; const h = this.hero; if (Math.random() < .9) { const a = this.evo * 9; for (const o of [0, Math.PI]) this.glow(h.x + cos(a + o) * 1.3, (2.6 - this.evo) * 1.2, h.z + sin(a + o) * 1.3, C.gold, .4, .5, 1.5, 2.2); } if (this.evo <= 0) { this.explode(h.x, h.z, 6, 40 * this.s.dmg, 14, C.gold); sfx('burst'); this.levelDelay = .3; } }
      const g = dt * k; this.played += g;
      this.updateHero(g);
      this.updateEnemies(g);
      this.updateShots(g);
      this.updateDrops(g);
      this.updateWave(g);
      this.ambient(dt * (k < .2 ? .4 : 1));
      this.effects(g);
      this.streakT -= g; if (this.streakT <= 0) this.streak = 0;
      this.hurtFx = Math.max(0, this.hurtFx - dt * 1.6); this.abFx = Math.max(0, this.abFx - dt * 4); this.shake *= Math.pow(.01, dt);
      if (this.hero.dead >= 0) { this.overT -= dt; if (this.overT <= 0) { this.state = 'over'; this.ui.over(this); } return; }
      if (this.pending > 0 && this.evo <= 0 && (this.levelDelay -= dt) <= 0) { this.state = 'levelup'; this.ui.levelUp(this); }
    }
    updateHero(dt) {
      const h = this.hero, I = AS.Input;
      if (h.dead >= 0) { h.dead += dt; h.speedK *= .9; return; }
      const m = I.move(); this.moveVec = m;
      let [mx, mz] = m; const ml = hyp(mx, mz);
      h.speedK = lerp(h.speedK, Math.min(1, ml), 1 - Math.pow(.0005, dt));
      // التصويب
      const holding = I.mouse.down || I.touchAtk || I.pad.atk || I.keys.KeyJ;
      let aim = null;
      if (I.pad.ax || I.pad.ay) aim = Math.atan2(I.pad.ax, I.pad.ay);
      else if (!I.touch && I.mouse.used) { const p = this.r.unprojectGround(I.mouse.x, I.mouse.y, 1); if (p) aim = Math.atan2(p[0] - h.x, p[1] - h.z); }
      if ((I.touch || aim === null) && holding) { const reach = h.weapon === 'bow' ? 18 : 7; const t = this.nearest(h.x, h.z, reach); if (t) aim = Math.atan2(t.x - h.x, t.z - h.z); else if (I.touch) aim = null; }
      let want = h.yaw;
      if (holding && aim !== null) want = aim;
      else if (ml > .1) want = Math.atan2(mx, mz);
      else if (aim !== null && !I.touch) want = aim;
      if (h.dashT <= 0) h.yaw += angDiff(want, h.yaw) * (1 - Math.pow(holding ? 1e-12 : 1e-7, dt));
      h.moveDir = ml > .1 && (mx * sin(h.yaw) + mz * cos(h.yaw)) < -.3 ? -1 : 1;
      const speed = 6.4 * this.s.move * (h.atk >= 0 && h.weapon !== 'bow' ? .45 : h.atk >= 0 ? .7 : 1);
      if (h.dashT > 0) {
        h.dashT -= dt; h.x += h.dx * 27 * dt; h.z += h.dz * 27 * dt;
        this.fx.push({ kind: 'ghost', t: 0, life: .22, x: h.x, z: h.z });
        this.spark(h.x, rand(.3, 1.8), h.z, C.fire, 4, 2, .2, .4, 0);
        if (this.s.dashDmg) for (const e of this.enemies) if (!e.dead && !h.dashHit.has(e) && hyp(e.x - h.x, e.z - h.z) < e.def.r + 1.2) { h.dashHit.add(e); this.damage(e, this.s.dashDmg * this.s.dmg, [h.x, h.z], 8); }
      } else { h.x += mx * speed * dt; h.z += mz * speed * dt; }
      h.x += h.vx * dt; h.z += h.vz * dt; const damp = Math.pow(.0008, dt); h.vx *= damp; h.vz *= damp;
      this.collide(h, .55);
      const prev = h.phase; h.phase += dt * speed * 1.6 * h.speedK;
      if (h.speedK > .5 && Math.floor(prev / Math.PI) !== Math.floor(h.phase / Math.PI)) this.glow(h.x, .12, h.z, C.smoke, .7, .45, .5, .35);
      // الهجوم
      h.comboT -= dt; h.atkCd -= dt;
      if (holding && h.atk < 0 && h.dashT <= 0 && this.evo <= 0) this.startAttack();
      if (h.atk >= 0) {
        h.atk += dt / h.atkDur;
        if (!h.atkDone && h.atk >= (h.weapon === 'axe' ? .52 : .38)) { h.atkDone = true; this.releaseAttack(); }
        if (h.atk >= 1) { h.atk = -1; h.comboT = .45; }
      }
      // المؤقتات
      h.dashCd -= dt; h.inv -= dt; h.hurtT -= dt; h.cast -= dt; this.cd.q -= dt; this.cd.e -= dt;
      if (h.healT > 0) { h.healT -= dt; h.hp = Math.min(h.maxHp, h.hp + h.maxHp * .2 * dt); if (Math.random() < .8) this.glow(h.x + rand(-.8, .8), rand(0, 1), h.z + rand(-.8, .8), C.gold, rand(.12, .3), .8, 2.2, 1.8); }
      // شفرات الأرواح
      if (this.s.orbit) {
        const n = this.s.orbit + 1;
        for (let i = 0; i < n; i++) {
          const a = this.time * 3 + i * TAU / n, x = h.x + sin(a) * 2.5, z = h.z + cos(a) * 2.5;
          this.glow(x, 1.1, z, C.fire, .32, .18, 0, 1.2);
          for (const e of this.enemies) if (!e.dead && !(e.orbT > this.time) && hyp(e.x - x, e.z - z) < e.def.r + .45) { e.orbT = this.time + .5; this.damage(e, 14 * this.s.dmg, [h.x, h.z], 4, true); }
        }
      }
      // مطر الجحيم
      for (const mt of this.meteors) {
        if ((mt.delay -= dt) > 0) continue;
        if (!mt.set) { mt.set = true; const t = pick(this.enemies.filter(e => !e.dead && e.spawn <= 0)); mt.x = t ? t.x + rand(-1, 1) : h.x + rand(-9, 9); mt.z = t ? t.z + rand(-1, 1) : h.z + rand(-9, 9); this.ring(mt.x, mt.z, 2.6, 2.6, C.fire, .55, .9, 3); }
        mt.t += dt;
        const u = mt.t / .55, y = 16 * (1 - u), ox = (1 - u) * 6;
        this.glow(mt.x + ox, y, mt.z, C.ember, 1.1, .12, 0, 2); this.glow(mt.x + ox, y, mt.z, C.fire, .8, .3, 1, 1.2);
        if (u >= 1) { this.explode(mt.x, mt.z, 2.8, 70 * this.s.dmg, 8); sfx('boom', .09); this.addShake(.12); mt.done = true; }
      }
      this.meteors = this.meteors.filter(m => !m.done);
    }
    collide(o, r) {
      for (const [x, z, or] of this.obstacles) { const dx = o.x - x, dz = o.z - z, d = hyp(dx, dz), min = r + or; if (d < min && d > 1e-4) { o.x = x + dx / d * min; o.z = z + dz / d * min; } }
      const d = hyp(o.x, o.z), max = AS.ARENA_R - r; if (d > max) { o.x *= max / d; o.z *= max / d; }
    }
    updateEnemies(dt) {
      const h = this.hero, list = this.enemies;
      for (const e of list) {
        if (e.dead) continue; const def = e.def;
        e.flash -= dt;
        if (e.spawn > 0) { e.spawn -= dt; continue; }
        const dx = h.x - e.x, dz = h.z - e.z, d = hyp(dx, dz) || .001, face = Math.atan2(dx, dz);
        let mx = 0, mz = 0, sp = def.speed * e.speedK; e.cd -= dt;
        if (def.boss) this.bossAI(e, dt, d, face);
        if (e.atk >= 0) {
          const dur = def.boss ? (e.mode === 'charge' ? 1.6 : def.dur) : def.dur; e.atk += dt / dur;
          if (e.mode === 'charge') this.chargeMove(e, dt, d);
          else if (e.type === 'hound') { // قفزة انقضاض
            if (e.atk < .45) e.yaw += angDiff(face, e.yaw) * Math.min(1, dt * 8);
            else if (e.atk < .8) { mx = sin(e.yaw); mz = cos(e.yaw); sp = 15; e.y = sin((e.atk - .45) / .35 * Math.PI) * 1.2; if (!e.atkDone && d < 1.4) { e.atkDone = true; this.hurtHero(def.dmg * e.dmgK, [e.x, e.z]); } }
            else e.y = 0;
          } else {
            if (e.atk < def.hitAt - .15 && !def.aoe) e.yaw += angDiff(face, e.yaw) * Math.min(1, dt * 7);
            if (e.type === 'bat') { e.y = lerp(e.y, e.atk < .7 ? .9 : def.fly, dt * 6); if (e.atk < def.hitAt && d > 1) { mx = dx / d; mz = dz / d; sp *= 1.5; } }
            if (!e.atkDone && e.atk >= def.hitAt) { e.atkDone = true; this.strike(e, d, face); }
          }
          if (e.atk >= 1) { e.atk = -1; e.mode = ''; e.y = def.fly || 0; e.cd = def.boss ? rand(.8, 1.6) : def.ranged ? rand(1.4, 2.6) : rand(.6, 1.3); }
        } else {
          e.yaw += angDiff(face, e.yaw) * Math.min(1, dt * (def.boss ? 4 : 8));
          if (def.ranged) {
            const want = 9; if (d > want + 1.5) { mx = dx / d; mz = dz / d; } else if (d < want - 2) { mx = -dx / d; mz = -dz / d; }
            else { const s = e.seed > 4.5 ? 1 : -1; mx = -dz / d * s * .6; mz = dx / d * s * .6; }
          } else {
            // محاصرة: كل وحش يقترب من زاوية مختلفة
            let tx = h.x, tz = h.z; if (d > 4.5 && !def.boss) { const rr = Math.min(3.5, d * .4); tx += cos(e.slot) * rr; tz += sin(e.slot) * rr; }
            const l = hyp(tx - e.x, tz - e.z) || 1; if (d > def.r + .85) { mx = (tx - e.x) / l; mz = (tz - e.z) / l; }
          }
          const reach = e.type === 'hound' ? def.range : def.range + def.r * .4;
          if (e.cd <= 0 && d < reach && (e.type !== 'hound' || d > 1.2) && h.dead < 0) { e.atk = 0; e.atkDone = false; e.mode = def.boss ? 'slam' : ''; if (def.aoe) { this.ring(e.x, e.z, def.aoe, def.aoe, C.red, def.dur * def.hitAt, 1.2, 3); sfx('growl', .4); } if (def.ranged) sfx('cast', .25); if (e.type === 'hound') sfx('growl', .3); }
          if (e.type === 'bat') e.y = lerp(e.y, def.fly + sin(this.time * 3 + e.seed) * .35, dt * 3);
        }
        e.x += (mx * sp + e.kx) * dt; e.z += (mz * sp + e.kz) * dt;
        const damp = Math.pow(.001, dt); e.kx *= damp; e.kz *= damp;
        const moving = (mx || mz) ? 1 : 0; e.phase += dt * sp * (def.boss ? 1.3 : def.r > 1 ? 1.7 : 2.3) * moving;
        if (!def.fly) this.collide(e, def.r); else { const rr = hyp(e.x, e.z); if (rr > 21) { e.x *= 21 / rr; e.z *= 21 / rr; } }
      }
      // تباعد الوحوش عن بعضها وعن البطل
      for (let i = 0; i < list.length; i++) {
        const a = list[i]; if (a.dead) continue;
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j]; if (b.dead || !!a.def.fly !== !!b.def.fly) continue;
          const dx = b.x - a.x, dz = b.z - a.z, min = a.def.r + b.def.r, q = dx * dx + dz * dz; if (q >= min * min || q < 1e-6) continue;
          const d = Math.sqrt(q), push = (min - d) / d * .5, ma = a.def.r * a.def.r, mb = b.def.r * b.def.r, t = ma + mb;
          a.x -= dx * push * 2 * mb / t; a.z -= dz * push * 2 * mb / t; b.x += dx * push * 2 * ma / t; b.z += dz * push * 2 * ma / t;
        }
        if (!a.def.fly && h.dashT <= 0 && h.dead < 0) { const dx = a.x - h.x, dz = a.z - h.z, d = hyp(dx, dz), min = a.def.r + .4; if (d < min && d > 1e-4) { a.x = h.x + dx / d * min; a.z = h.z + dz / d * min; } }
      }
      this.enemies = list.filter(e => !e.dead);
    }
    strike(e, d, face) {
      const def = e.def, h = this.hero, dmg = def.dmg * e.dmgK;
      if (def.ranged) {
        const x = e.x + sin(e.yaw) * .7, z = e.z + cos(e.yaw) * .7;
        this.shots.push({ kind: 'orb', x, y: 1.5, z, vx: (h.x - x) / (d || 1) * 9.5, vz: (h.z - z) / (d || 1) * 9.5, dmg, t: 0, life: 3, col: C.purple, size: .38 });
        this.glow(x, 1.6, z, C.purple, 1.4, .2); sfx('zap', .15);
      } else if (def.aoe) {
        if (d < def.aoe) this.hurtHero(dmg, [e.x, e.z]);
        this.ring(e.x, e.z, 1, def.aoe * 1.2, C.fire, .5, 2); this.spark(e.x, .2, e.z, C.ember, 50, 10, .2, .7);
        this.fx.push({ kind: 'crack', x: e.x + sin(e.yaw) * 1.5, z: e.z + cos(e.yaw) * 1.5, t: 0, life: 1.8, r: def.aoe * .7 }); sfx('slam'); this.addShake(.3);
      } else if (d < def.range + def.r + .35 && Math.abs(angDiff(face, e.yaw)) < 1.3) this.hurtHero(dmg, [e.x, e.z]);
    }
    bossAI(e, dt, d, face) {
      const enraged = e.hp < e.maxHp * .5;
      if (enraged && !e.enraged) { e.enraged = true; e.speedK *= 1.3; this.ui.banner('هاج سيد الهاوية!', '', 'red', 1.6); sfx('roar'); this.ring(e.x, e.z, 1, 10, C.red, .9, 2.4); }
      if (enraged && Math.random() < dt * 14) this.glow(e.x + rand(-1.5, 1.5), rand(.3, 4), e.z + rand(-1.5, 1.5), C.red, rand(.2, .5), .6, 2, 1.8);
      e.special -= dt;
      if (e.special <= 0 && e.atk < 0) {
        e.special = enraged ? 3.6 : 5.5; const m = e.next = ((e.next || 0) + 1) % 3;
        e.atk = 0; e.atkDone = false;
        if (m === 1) { // حلقة كرات نارية
          e.mode = 'cast'; sfx('cast');
        } else if (m === 2) { e.mode = 'charge'; e.yaw = face; e.charged = false; sfx('roar');
          for (let i = 1; i < 6; i++) this.ring(e.x + sin(face) * i * 2.6, e.z + cos(face) * i * 2.6, 1.5, 1.5, C.red, .7, 1, 3);
        } else { e.mode = 'cast'; e.summon = true; sfx('horn'); }
      }
      if (e.mode === 'cast' && !e.atkDone && e.atk >= .5) {
        e.atkDone = true;
        if (e.summon) { e.summon = false; for (let i = 0; i < (enraged ? 5 : 3); i++) { const a = i * TAU / (enraged ? 5 : 3); const x = e.x + sin(a) * 4, z = e.z + cos(a) * 4; if (hyp(x, z) < 19) this.spawn('imp', x, z); } }
        else { const n = enraged ? 20 : 13, off = rand(0, 1); for (let i = 0; i < n; i++) { const a = (i + off) * TAU / n; this.shots.push({ kind: 'orb', x: e.x + sin(a) * 1.8, y: 1.4, z: e.z + cos(a) * 1.8, vx: sin(a) * 8, vz: cos(a) * 8, dmg: e.def.dmg * .65 * e.dmgK, t: 0, life: 3.2, col: C.fire, size: .5 }); } this.ring(e.x, e.z, 1, 5, C.fire, .5, 2); sfx('burst'); }
      }
    }
    chargeMove(e, dt, d) {
      if (e.atk < .42) return;
      if (e.atk < .8) { e.x += sin(e.yaw) * 17 * dt; e.z += cos(e.yaw) * 17 * dt; e.phase += dt * 20; this.spark(e.x, .3, e.z, C.fire, 4, 3, .25, .5); if (!e.charged && d < e.def.r + 1) { e.charged = true; this.hurtHero(e.def.dmg * e.dmgK, [e.x, e.z]); } }
    }
    updateShots(dt) {
      const h = this.hero;
      for (const s of this.shots) {
        s.t += dt; s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt;
        if (s.kind === 'arrow') {
          this.glow(s.x - s.vx * .012, s.y, s.z - s.vz * .012, C.ember, .26, .16, 0, 1.3);
          if (Math.random() < .4) this.spark(s.x, s.y, s.z, C.fire, 1, 1.5, .09, .35, 3);
          for (const e of this.enemies) {
            if (e.dead || s.hit.has(e) || e.spawn > 0) continue;
            if (hyp(e.x - s.x, e.z - s.z) > e.def.r + .4) continue;
            s.hit.add(e); this.damage(e, s.dmg, [s.x - s.vx, s.z - s.vz], 4); if (--s.pierce < 0) { s.life = 0; break; }
          }
        } else {
          this.glow(s.x, s.y, s.z, s.col, s.size * 1.1, .14, 0, 1.3);
          if (h.dead < 0 && hyp(h.x - s.x, h.z - s.z) < .55 + s.size * .5 && this.hurtHero(s.dmg, [s.x - s.vx, s.z - s.vz])) { s.life = 0; this.spark(s.x, s.y, s.z, s.col, 20, 6); }
        }
        if (hyp(s.x, s.z) > 25) s.life = 0;
      }
      this.shots = this.shots.filter(s => s.life > 0);
    }
    updateDrops(dt) {
      const h = this.hero, R = 3.4 * this.s.magnet, vac = this.waveState === 'break' && this.wave > 0;
      for (const p of this.drops) {
        p.t += dt;
        const dx = h.x - p.x, dz = h.z - p.z, d = hyp(dx, dz);
        if (h.dead < 0 && p.t > .35 && (d < R || vac || p.pull)) {
          if (p.type === 'heart' && h.hp >= h.maxHp) p.pull = false;
          else { p.pull = true; p.sp = (p.sp || 6) + dt * 34; const s = Math.min(d, p.sp * dt); p.x += dx / (d || 1) * s; p.z += dz / (d || 1) * s; p.y = lerp(p.y, 1, dt * 8);
            if (d < .6) { p.done = true; if (p.type === 'xp') { this.gainXp(p.v); sfx('xp'); } else if (p.type === 'coin') { this.coins += p.v; this.score += 5; sfx('coin', .08); } else { h.hp = Math.min(h.maxHp, h.hp + p.v); this.text(h.x, 2.6, h.z, '+' + p.v, '#6dff8a', 22); sfx('heal', .3); } this.glow(h.x, 1.1, h.z, p.type === 'xp' ? C.blue : p.type === 'coin' ? C.gold : C.red, .9, .16); }
            continue; }
        }
        p.vy -= 18 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= .95; p.vz *= .95;
        if (p.y < .35) { p.y = .35; p.vy *= -.35; }
        const rr = hyp(p.x, p.z); if (rr > 19.5) { p.x *= 19.5 / rr; p.z *= 19.5 / rr; }
      }
      this.drops = this.drops.filter(p => !p.done);
    }
    updateWave(dt) {
      if (this.hero.dead >= 0) return;
      if (this.waveState === 'break') { this.waveT -= dt; if (this.waveT <= 0) this.nextWave(); return; }
      this.spawnT -= dt;
      const cap = 34 + Math.min(26, this.wave * 3);
      if (this.queue.length && this.spawnT <= 0 && this.enemies.length < cap) {
        const [gx, gz] = this.gate(), n = this.queue[0] === 'boss' ? 1 : 1 + (Math.random() * Math.min(3, 1 + this.wave / 3) | 0);
        for (let i = 0; i < n && this.queue.length; i++) { const t = this.queue.shift(); this.spawn(t, gx + rand(-1.4, 1.4), gz + rand(-1.4, 1.4)); if (t === 'boss') break; }
        this.spawnT = Math.max(.45, 1.7 - this.wave * .09) * (this.enemies.length < 4 ? .5 : 1);
      }
      if (!this.queue.length && !this.enemies.length) {
        this.waveState = 'break'; this.waveT = 4; const h = this.hero; h.hp = Math.min(h.maxHp, h.hp + h.maxHp * .12);
        const bonus = 10 + this.wave * 5; this.coins += bonus; this.score += this.wave * 100;
        this.ui.banner('انتصرت في الموجة ' + this.wave, `مكافأة ${bonus} 🪙`, 'gold', 2.4); sfx('level');
      }
    }
    remaining() { return this.queue.length + this.enemies.length; }
    ambient(dt) {
      this.acc = (this.acc || 0) + dt;
      while (this.acc > .033) {
        this.acc -= .033;
        for (const [x, y, z, s] of this.braziers) {
          if (Math.random() > this.r.q.parts) continue;
          this.glow(x + rand(-.3, .3) * s, y + rand(-.1, .15), z + rand(-.3, .3) * s, Math.random() < .5 ? C.fire : C.ember, rand(.22, .5) * s, rand(.3, .65), rand(1, 2.2), .85);
          if (Math.random() < .08) this.parts.push({ x, y: y + .3, z, vx: rand(-.6, .6), vy: rand(1, 3), vz: rand(-.6, .6), t: 0, life: rand(1, 2), size: .06, col: C.ember, grav: -.6, type: 2, a: 2.5 });
        }
        if (Math.random() < .5 * this.r.q.parts) { const h = this.hero; this.parts.push({ x: h.x + rand(-16, 16), y: rand(0, 2), z: h.z + rand(-16, 10), vx: rand(.1, .7), vy: rand(.3, .9), vz: rand(-.2, .2), t: 0, life: rand(3, 6), size: rand(.03, .08), col: C.ember, grav: 0, type: 2, a: 1.8 }); }
      }
    }
    effects(dt) {
      for (const p of this.parts) { p.t += dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .03) { p.y = .03; p.vy *= -.4; p.vx *= .7; p.vz *= .7; } }
      this.parts = this.parts.filter(p => p.t < p.life);
      for (const d of this.debris) {
        d.t += dt; d.vy -= 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.rx += d.wx * dt; d.rz += d.wz * dt;
        const floor = Math.min(d.sx, d.sy, d.sz) * .4; if (d.y < floor) { d.y = floor; d.vy *= -.3; d.vx *= .6; d.vz *= .6; d.wx *= .5; d.wz *= .5; }
      }
      this.debris = this.debris.filter(d => d.t < d.life);
      for (const list of [this.fx, this.texts, this.bolts]) for (const f of list) f.t += dt;
      this.fx = this.fx.filter(f => f.t < f.life); this.texts = this.texts.filter(t => t.t < .8); this.bolts = this.bolts.filter(b => b.t < .18);
    }

    /* ---------- الرسم ---------- */
    enemyMatrix(e, m) {
      const k = e.spawn > 0 ? 1 - e.spawn / e.spawnMax : 1, s = e.def.scale * (.6 + .4 * k);
      return M4.trs(m, e.x, e.y - (1 - k) * e.def.h, e.z, 0, e.yaw, 0, s, s, s);
    }
    enemyPose(e) { e.pose.fill(0); AS.anim[e.def.rig](e.pose, e, this.time); return e.pose; }
    camera(dt) {
      const h = this.hero, r = this.r, asp = r.canvas.clientWidth / Math.max(1, r.canvas.clientHeight);
      let eye, tgt, fov = .8;
      if (this.state === 'title') {
        const t = this.time * .25, port = asp < 1;
        eye = [1.3 + sin(t) * .8, 1.75 + sin(t * .7) * .2, port ? 7.6 : 5.0];
        tgt = [port ? 0 : 1.35, port ? .55 : 1.35, 0]; fov = .76;
      } else {
        const zoom = asp < 1 ? 1.28 : asp > 2 ? .9 : 1, evo = this.evo > 0 ? Math.sin(Math.min(1, (2.6 - this.evo) / 2.6) * Math.PI) : 0;
        const dist = zoom * (1 - evo * .45) * (h.dead >= 0 ? 1 - Math.min(1, h.dead / 2) * .35 : 1);
        tgt = [h.x, .7 + evo * .6, h.z - .8 * (1 - evo)];
        eye = [h.x, .7 + 13.6 * dist * (1 - evo * .2), h.z + 11.4 * dist];
        fov = asp < 1 ? .9 : .78;
      }
      const k = 1 - Math.pow(.0009, dt);
      if (this.lastState !== this.state && (this.state === 'title' || this.lastState === 'title')) { this.camPos = eye.slice(); this.camT = tgt.slice(); }
      this.lastState = this.state;
      for (let i = 0; i < 3; i++) { this.camPos[i] = lerp(this.camPos[i], eye[i], k); this.camT[i] = lerp(this.camT[i], tgt[i], k); }
      const sh = this.shake, ex = rand(-sh, sh), ey = rand(-sh, sh);
      r.setCamera([this.camPos[0] + ex, this.camPos[1] + ey, this.camPos[2]], [this.camT[0] + ex, this.camT[1] + ey, this.camT[2]], fov);
    }
    drawHero() {
      const r = this.r, h = this.hero, t = this.time, title = this.state === 'title';
      const rig = AS.RIGS.hero; if (!this.heroPose) this.heroPose = AS.pose(rig), this.heroMats = rig.nodes.map(() => M4.create());
      AS.anim.hero(this.heroPose, h, t);
      const yaw = title ? .35 + sin(t * .3) * .08 : h.yaw;
      M4.trs(root, h.x, 0, h.z, 0, yaw, 0, 1.08, 1.08, 1.08);
      const flash = h.hurtT > .15 ? .5 : 0;
      AS.drawRig(r, rig, root, this.heroPose, flash, .85 + .25 * sin(t * 3), this.heroMats);
      const w = h.weapon, node = w === 'bow' ? 'bow' : 'weapon';
      const wm = this.heroMats[rig.idx[node]];
      const glow = .9 + .2 * sin(t * 5) + (h.atk >= 0 ? .5 : 0) + (this.evo > 0 ? 1.5 : 0);
      AS.drawRig(r, AS.RIGS[w], wm, null, 0, glow);
      const tip = w === 'sword' ? 1.0 : w === 'axe' ? 1.1 : 0, col = AS.WEAPONS[w].color;
      const px = wm[4] * tip + wm[12], py = wm[5] * tip + wm[13], pz = wm[6] * tip + wm[14];
      r.light(px, Math.max(.4, py), pz, h.atk >= 0 ? 7 : 4.5, col, h.atk >= 0 ? 2.6 : 1.3);
      if (w !== 'bow') for (let i = 0; i < 3; i++) { const u = .35 + i * .4; r.particle(wm[4] * u + wm[12], wm[5] * u + wm[13], wm[6] * u + wm[14], .3, col, .28 * glow); }
      if (Math.random() < .35) this.parts.push({ x: px, y: py, z: pz, vx: rand(-.3, .3), vy: rand(.4, 1.4), vz: rand(-.3, .3), t: 0, life: rand(.3, .7), size: .05, col: C.ember, grav: -1, type: 2, a: 2.5 });
      r.light(h.x - sin(yaw) * .2, 2.6, h.z + 1.6, 5.5, [.55, .42, .5], .9); // إضاءة إبراز للمحارب
      r.decal(h.x, .06, h.z, 1.0, C.fire, h.inv > 0 ? .9 : .45, 0);
      if (!title && h.dead < 0) r.decal(h.x + sin(h.yaw) * 1.35, .065, h.z + cos(h.yaw) * 1.35, .22, C.ember, .9, 1);
      this.drawCape(yaw);
    }
    drawCape(yaw) {
      const rig = AS.RIGS.hero, tm = this.heroMats[rig.idx.torso], W = 7, H = 10, seg = .175;
      const f = [sin(yaw), cos(yaw)], side = [cos(yaw), -sin(yaw)];
      const anchor = i => { const x = (i / (W - 1) - .5) * (.7), y = .66, z = -.22 - (1 - Math.abs(i / (W - 1) - .5) * 2) * .05; return [tm[0] * x + tm[4] * y + tm[8] * z + tm[12], tm[1] * x + tm[5] * y + tm[9] * z + tm[13], tm[2] * x + tm[6] * y + tm[10] * z + tm[14]]; };
      if (!this.capeInit) {
        this.capePts = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = anchor(i); const p = [a[0] - f[0] * j * .03, a[1] - j * seg, a[2] - f[1] * j * .03]; this.capePts.push({ p, o: p.slice() }); }
        this.capeInit = true;
      }
      { const a = anchor(3), p = this.capePts[3].p; if (Math.hypot(a[0] - p[0], a[2] - p[2]) > .9) { this.capeInit = false; return this.drawCape(yaw); } }
      const P = this.capePts, dt = Math.min(this.dt || .016, .033), t = this.time;
      for (let j = 1; j < H; j++) for (let i = 0; i < W; i++) {
        const q = P[j * W + i], wind = (sin(t * 2.6 + i * .7 + j * .5) * .5 + .8) * j / H;
        for (let c = 0; c < 3; c++) {
          const v = (q.p[c] - q.o[c]) * .9; q.o[c] = q.p[c];
          q.p[c] += v + (c === 1 ? -9 : -f[c >> 1] * (1.2 + wind * 3.2) + side[c >> 1] * sin(t * 1.7 + j) * .8) * dt * dt;
        }
      }
      for (let i = 0; i < W; i++) { const a = anchor(i); P[i].p = a; }
      for (let it = 0; it < 4; it++) {
        const link = (a, b, len, fixed) => { const A = P[a].p, B = P[b].p, dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], d = Math.hypot(dx, dy, dz) || 1, k = (d - len) / d; const wa = fixed ? 0 : .5, wb = fixed ? 1 : .5; A[0] += dx * k * wa; A[1] += dy * k * wa; A[2] += dz * k * wa; B[0] -= dx * k * wb; B[1] -= dy * k * wb; B[2] -= dz * k * wb; };
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
          if (i < W - 1 && j) link(j * W + i, j * W + i + 1, .118 + j * .03);
          if (j < H - 1) link(j * W + i, (j + 1) * W + i, seg * (j === H - 2 ? [1, .55, 1.2, .7, 1.1, .5, .95][i] : 1), j === 0);
        }
        const dead = this.hero.dead >= 0;
        for (let k = W; k < P.length; k++) {
          const p = P[k].p; if (p[1] < .06) p[1] = .06;
          const fx = (p[0] - tm[12]) * f[0] + (p[2] - tm[14]) * f[1];
          if (!dead && fx > -.24) { p[0] -= f[0] * (fx + .24); p[2] -= f[1] * (fx + .24); }
        }
      }
      const D = this.capeData, red = AS.hex('#b5101a'), dark = AS.hex('#5c0711'), hem = AS.hex('#ff7a1a'); let n = 0;
      const nor = [];
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const a = P[j * W + Math.max(0, i - 1)].p, b = P[j * W + Math.min(W - 1, i + 1)].p, c = P[Math.max(0, j - 1) * W + i].p, d = P[Math.min(H - 1, j + 1) * W + i].p;
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; nor.push([x / l, y / l, z / l]);
      }
      const vert = (i, j) => {
        const p = P[j * W + i].p, m = nor[j * W + i], col = j === H - 1 ? hem : (i === 0 || i === W - 1) ? dark : red, em = j === H - 1 ? 1.6 : .045;
        D.set([p[0], p[1], p[2], m[0], m[1], m[2], col[0], col[1], col[2], .75, col[0] * em, col[1] * em, col[2] * em, 0], n); n += 14;
      };
      for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { vert(i, j); vert(i, j + 1); vert(i + 1, j + 1); vert(i, j); vert(i + 1, j + 1); vert(i + 1, j); }
      this.r.updateRaw(this.cape, D); this.r.dyn.push(this.cape);
    }
    render(dt) {
      const r = this.r, t = this.time; this.dt = dt;
      this.camera(dt);
      r.begin();
      // أضواء المواقد والبيئة
      for (const [x, y, z, s] of this.braziers) { const fl = .85 + sin(t * 11 + x) * .1 + sin(t * 23 + z) * .07; r.light(x, y + .5, z, 10.5 * s, [1, .36, .07], 2.3 * fl); r.particle(x, y + .25, z, 1.9 * s, C.fire, .22 * fl); }
      r.light(0, 7, -23, 16, [.7, .2, .1], 1.4);
      r.decal(0, .05, 0, 3.55, C.fire, .12 + .05 * sin(t * 1.5), 1);
      this.drawHero();
      for (const e of this.enemies) {
        this.enemyMatrix(e, root);
        AS.drawRig(r, AS.RIGS[e.def.rig], root, this.enemyPose(e), Math.max(0, e.flash) * 5, 1);
        const rad = e.def.r * 1.25;
        r.decal(e.x, .055, e.z, rad, e.def.color, e.def.fly ? .3 : .42, e.def.fly ? 1 : 0);
        if (e.def.boss) r.light(e.x, 3, e.z, 10, C.fire, 2.2);
        if (e.type === 'mage' && e.spawn <= 0) r.particle(e.x + sin(e.yaw) * .5, 1.5, e.z + cos(e.yaw) * .5, .9, C.purple, .35);
      }
      for (const d of this.debris) {
        const k = clamp((d.life - d.t) * 3, 0, 1); M4.trs(root, d.x, d.y, d.z, d.rx, d.ry, d.rz, d.sx * k, d.sy * k, d.sz * k);
        const heat = Math.max(0, .5 - d.t) * 2; r.add(d.mesh, root, d.mat.c, d.mat.rough, d.mat.metal, [d.mat.em[0] + heat, d.mat.em[1] + heat * .25, d.mat.em[2]]);
      }
      let lights = 0;
      for (const p of this.drops) {
        const col = p.type === 'xp' ? C.blue : p.type === 'coin' ? C.gold : C.red, y = p.y + sin(t * 4 + p.x * 3) * .08;
        if (p.type === 'xp') { M4.trs(root, p.x, y, p.z, 0, t * 2.5 + p.x, 0, .22, .42, .22); r.add('gem', root, [.05, .2, .8], .1, .3, [.15, .9, 3]); }
        else if (p.type === 'coin') { M4.trs(root, p.x, y, p.z, Math.PI / 2, t * 4 + p.z, 0, .34, .07, .34); r.add('cyl', root, [1, .6, .1], .25, 1, [.8, .45, .05]); }
        else { for (const s of [-1, 1]) { M4.trs(root, p.x + s * .11, y + .08, p.z, 0, 0, 0, .28, .28, .22); r.add('sphere', root, [.8, .02, .03], .3, .2, [1.6, .05, .08]); } M4.trs(root, p.x, y - .09, p.z, Math.PI, 0, 0, .42, .3, .22); r.add('cone', root, [.8, .02, .03], .3, .2, [1.6, .05, .08]); }
        r.particle(p.x, y, p.z, .55, col, .3);
        if (lights < 4 && p.type !== 'coin') { r.light(p.x, .6, p.z, 2.4, col, 1); lights++; }
      }
      for (const s of this.shots) {
        if (s.kind === 'arrow') {
          M4.trs(root, s.x, s.y, s.z, Math.PI / 2, s.yaw, 0, .05, 1.15, .05); r.add('cyl', root, [.8, .5, .2], .3, .8, [2.5, 1, .2]);
          M4.trs(root, s.x + sin(s.yaw) * .68, s.y, s.z + cos(s.yaw) * .68, Math.PI / 2, s.yaw, 0, .2, .34, .2); r.add('cone', root, [1, .7, .3], .2, .9, [7, 3, .6]);
          r.particle(s.x, s.y, s.z, .9, C.fire, .55); r.light(s.x, s.y, s.z, 3.5, C.ember, 1.2);
        } else {
          M4.trs(root, s.x, s.y, s.z, t * 5, t * 7, 0, s.size, s.size, s.size); r.add('gem', root, s.col, .3, 0, s.col.map(v => v * 6));
          r.particle(s.x, s.y, s.z, s.size * 3, s.col, .55); r.light(s.x, s.y, s.z, 3.5, s.col, 1.4);
          r.decal(s.x, .06, s.z, s.size * 1.6, s.col, .7, 1);
        }
      }
      if (this.s.orbit && this.state !== 'title' && this.hero.dead < 0) {
        const n = this.s.orbit + 1, h = this.hero;
        for (let i = 0; i < n; i++) { const a = t * 3 + i * TAU / n; M4.trs(root, h.x + sin(a) * 2.5, 1.1, h.z + cos(a) * 2.5, Math.PI / 2, a + Math.PI / 2, 0, .75, .75, .75); r.add('sword', root, [1, .5, .15], .2, .8, [3.5, 1, .1]); }
      }
      for (const p of this.parts) { const u = p.t / p.life, a = p.a * (1 - u) * Math.min(1, p.t * 14 + .3); r.particle(p.x, p.y, p.z, p.size * (p.type === 2 ? 1 - u * .5 : .6 + u * .8), p.col, a, p.type, 0, p.type === 2 ? Math.atan2(p.vy, p.vx) : 0); }
      for (const f of this.fx) {
        const u = f.t / f.life;
        if (f.kind === 'ring') { const e = 1 - Math.pow(1 - u, 3); r.decal(f.x, f.y, f.z, lerp(f.r0, f.r1, e), f.col, f.a * (f.type === 3 ? .75 : f.type === 4 ? Math.min(1, (1 - u) * 4) : 1 - u), f.type, 0, 0, f.type === 3 ? u : 0); }
        else if (f.kind === 'slash') { const h = this.hero; const flip = f.flip ? -1 : 1; r.decal(h.x, f.y, h.z, f.radius, f.col, 2.1, 2, f.dir, f.half * flip, u); }
        else if (f.kind === 'crack') { r.decal(f.x, .062, f.z, f.r * .9, C.fire, (1 - u) * .7, 1); for (let i = 0; i < 6; i++) { const a = i * 1.05 + f.x; r.decal(f.x + sin(a) * f.r * .5 * (i % 3) * .5, .063, f.z + cos(a) * f.r * .5 * (i % 3) * .5, .45, C.ember, (1 - u) * .9, 1); } }
        else if (f.kind === 'ghost') { r.particle(f.x, 1.2, f.z, 1.1, C.fire, (1 - u) * .5, 1, 1.2); }
      }
      for (const b of this.bolts) {
        let px = b.a[0], py = b.a[1], pz = b.a[2];
        for (let i = 1; i <= 12; i++) { const u = i / 12, j = i < 12 ? .35 : 0, x = lerp(b.a[0], b.b[0], u) + rand(-j, j), y = lerp(b.a[1], b.b[1], u) + rand(-j, j), z = lerp(b.a[2], b.b[2], u) + rand(-j, j); for (let k = 0; k < 3; k++) r.particle(lerp(px, x, k / 3), lerp(py, y, k / 3), lerp(pz, z, k / 3), .2, C.cyan, 2); px = x; py = y; pz = z; }
        r.light(b.b[0], b.b[1], b.b[2], 5, C.cyan, 2);
      }
      if (this.hero.healT > 0 || this.evo > 0) { const h = this.hero; for (let i = 0; i < 7; i++) { const a = i * .9 + t; r.particle(h.x + sin(a) * .9, 2, h.z + cos(a) * .9, .28, C.gold, .5, 1, 2.4 + sin(a * 3) * .5); } r.decal(h.x, .07, h.z, 2.2, C.gold, 1, 4); r.light(h.x, 2.5, h.z, 8, C.gold, 2.2); }
      r.fx.hurt = this.state === 'title' ? 0 : this.hurtFx; r.fx.ab = this.abFx;
      r.fx.low = this.state !== 'title' && this.hero.hp > 0 && this.hero.hp < this.hero.maxHp * .3 ? .4 : 0;
      r.render(t, [this.camT[0], this.camT[2]]);
    }
  };
})();
