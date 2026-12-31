'use strict';
/* الواجهة: HUD، القوائم، الترقيات، الأرقام الطائرة، الرادار */
(() => {
  const $ = id => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('arena.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('arena.' + k, JSON.stringify(v)); } catch { /* التخزين غير متاح */ } }
  };
  AS.store = store;
  AS.UI = class {
    constructor() { this.o = $('overlay'); this.ctx = this.o.getContext('2d'); this.cache = {}; this.bannerT = 0; }
    screen(name) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === name)); }
    hudVisible(v) { document.body.classList.toggle('ingame', v); }
    set(id, v, prop = 'textContent') { const k = id + prop; if (this.cache[k] !== v) { this.cache[k] = v; const el = $(id); if (prop === 'width') el.style.width = v; else el[prop] = v; } }
    banner(title, sub = '', cls = '', dur = 2.2) {
      const b = $('banner'); b.className = cls; $('bTitle').textContent = title; $('bSub').textContent = sub;
      void b.offsetWidth; b.classList.add('show'); this.bannerT = dur;
    }
    hud(g) {
      const h = g.hero, W = AS.WEAPONS[h.weapon];
      this.set('wIcon', W.icon); this.set('wName', W.name);
      document.querySelectorAll('#slots .slot').forEach(s => { const k = s.dataset.w; s.classList.toggle('on', k === h.weapon); s.classList.toggle('locked', !h.unlocked.includes(k)); });
      const next = Object.values(AS.WEAPONS).find(w => w.level > h.level);
      this.set('wNext', next ? `${next.name} عند المستوى ${next.level}` : 'كل الأسلحة متاحة');
    }
    update(g, dt) {
      if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) $('banner').classList.remove('show');
      const h = g.hero;
      this.set('hpBar', (h.hp / h.maxHp * 100).toFixed(1) + '%', 'width'); this.set('hpText', `${Math.ceil(h.hp)} / ${h.maxHp}`);
      this.set('xpBar', (h.xp / g.need() * 100).toFixed(1) + '%', 'width'); this.set('lvl', h.level);
      this.set('wave', g.wave || 1); this.set('left', g.remaining()); this.set('kills', g.kills); this.set('coins', g.coins); this.set('score', g.score.toLocaleString('en'));
      const sec = g.played | 0; this.set('clock', `${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`);
      const cds = { dash: [h.dashCd, 1.1 * g.s.dashCd], q: [g.cd.q, 9 - g.s.burst * 1.2], e: [g.cd.e, 18] };
      for (const k in cds) { const [v, m] = cds[k]; const p = Math.max(0, v / m); document.querySelectorAll(`[data-cd="${k}"]`).forEach(el => { el.style.setProperty('--cd', p.toFixed(3)); el.classList.toggle('ready', p === 0); }); }
      document.querySelectorAll('[data-cd="r"]').forEach(el => { el.style.setProperty('--cd', (1 - g.rage / 100).toFixed(3)); el.classList.toggle('ready', g.rage >= 100); el.classList.toggle('ult', g.rage >= 100); });
      const boss = g.enemies.find(e => e.def.boss);
      $('bossBar').classList.toggle('show', !!boss);
      if (boss) { this.set('bossName', boss.def.name); this.set('bossFill', (boss.hp / boss.maxHp * 100).toFixed(1) + '%', 'width'); }
      $('combo').classList.toggle('show', g.streak >= 5);
      if (g.streak >= 5) { this.set('comboN', g.streak); this.set('comboW', g.streak >= 50 ? 'أسطوري!' : g.streak >= 25 ? 'وحشي!' : g.streak >= 12 ? 'رائع!' : 'متتالية'); }
    }
    overlay(g) {
      const c = this.ctx, w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
      if (this.o.width !== (w * d | 0) || this.o.height !== (h * d | 0)) { this.o.width = w * d; this.o.height = h * d; }
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
      if (g.state !== 'playing') return;
      const r = g.r;
      for (const e of g.enemies) {
        if (e.def.boss || e.spawn > 0 || e.hp >= e.maxHp) continue;
        const p = r.project(e.x, e.y + e.def.h + .35, e.z); if (!p) continue; const bw = 24 + e.def.r * 22;
        c.fillStyle = 'rgba(8,6,12,.75)'; c.fillRect(p[0] - bw / 2 - 1, p[1] - 1, bw + 2, 6);
        c.fillStyle = e.def.r > 1 ? '#ff9a2a' : '#ff3b30'; c.fillRect(p[0] - bw / 2, p[1], bw * Math.max(0, e.hp / e.maxHp), 4);
      }
      // أسهم للأعداء خارج الشاشة
      let n = 0;
      for (const e of g.enemies) {
        if (n >= 10) break; const p = r.project(e.x, 1, e.z); if (p && p[0] > 0 && p[0] < w && p[1] > 0 && p[1] < h) continue;
        const a = Math.atan2(e.z - g.hero.z, e.x - g.hero.x), rx = w / 2 - 34, ry = h / 2 - 34, k = 1 / Math.max(Math.abs(Math.cos(a)) / rx, Math.abs(Math.sin(a)) / ry);
        c.save(); c.translate(w / 2 + Math.cos(a) * k, h / 2 + Math.sin(a) * k); c.rotate(a); c.fillStyle = e.def.boss ? '#ff2a1a' : 'rgba(255,128,48,.85)'; const s = e.def.boss ? 1.8 : 1; c.beginPath(); c.moveTo(10 * s, 0); c.lineTo(-6 * s, -7 * s); c.lineTo(-2 * s, 0); c.lineTo(-6 * s, 7 * s); c.fill(); c.restore(); n++;
      }
      c.textAlign = 'center'; c.lineJoin = 'round';
      for (const t of g.texts) {
        const p = r.project(t.x, t.y + t.t * 1.6, t.z); if (!p) continue;
        const pop = t.t < .1 ? 1.6 - t.t * 6 : 1;
        c.globalAlpha = Math.min(1, (.8 - t.t) * 3); c.font = `900 ${t.size * pop}px system-ui, sans-serif`; c.lineWidth = 3.5; c.strokeStyle = '#14080a';
        c.strokeText(t.str, p[0], p[1]); c.fillStyle = t.color; c.fillText(t.str, p[0], p[1]);
      }
      c.globalAlpha = 1;
      this.radar(g);
    }
    radar(g) {
      const cv = $('radar'), c = cv.getContext('2d'), S = cv.width, k = (S / 2 - 6) / AS.ARENA_R;
      c.clearRect(0, 0, S, S); c.save(); c.translate(S / 2, S / 2);
      c.beginPath(); c.arc(0, 0, S / 2 - 3, 0, AS.TAU); c.fillStyle = 'rgba(12,9,18,.72)'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#b8652a'; c.stroke();
      c.beginPath(); c.arc(0, 0, 9.5 * k, 0, AS.TAU); c.lineWidth = 1; c.strokeStyle = 'rgba(255,122,26,.3)'; c.stroke();
      const dot = (x, z, s, col) => { c.fillStyle = col; c.beginPath(); c.arc(x * k, z * k, s, 0, AS.TAU); c.fill(); };
      for (const p of g.drops) if (p.type === 'heart') dot(p.x, p.z, 4, '#6dff8a');
      for (const e of g.enemies) dot(e.x, e.z, e.def.boss ? 8 : e.def.r > 1 ? 5 : 3, e.def.boss ? '#ff1a1a' : e.def.ranged ? '#c06bff' : '#ff5a3a');
      const h = g.hero; c.translate(h.x * k, h.z * k); c.rotate(-h.yaw); c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(0, 9); c.lineTo(-6, -5); c.lineTo(6, -5); c.fill(); c.restore();
    }
    levelUp(g) {
      const box = $('cards'); box.innerHTML = '';
      $('lvTitle').textContent = `المستوى ${g.hero.level}`;
      const names = ['عادية', 'نادرة', 'أسطورية'];
      g.choices().forEach((u, i) => {
        const n = g.taken[u.id] || 0, b = document.createElement('button'); b.className = 'card r' + u.rarity; b.style.animationDelay = i * .08 + 's';
        b.innerHTML = `<small>${names[u.rarity]}</small><i>${u.icon}</i><b>${u.name}</b><span>${u.desc}</span><em>${'◆'.repeat(n + 1)}${'◇'.repeat(Math.max(0, u.max - n - 1))}</em><kbd>${i + 1}</kbd>`;
        b.onclick = () => { if (performance.now() - this.openedAt < 450) return; AS.Audio.play('clang'); this.screen(null); g.choose(u); };
        box.appendChild(b);
      });
      const cost = 15 + g.rerolls * 10, re = $('reroll');
      re.textContent = `تبديل الخيارات (${cost} 🪙)`; re.disabled = g.coins < cost;
      re.onclick = () => { if (g.coins < cost) return; g.coins -= cost; g.rerolls++; AS.Audio.play('coin'); this.levelUp(g); };
      this.openedAt = performance.now(); $('banner').classList.remove('show'); this.screen('levelup');
    }
    over(g) {
      const best = store.get('best', { wave: 0, score: 0 }), record = g.score > best.score;
      if (record) store.set('best', { wave: g.wave, score: g.score });
      const sec = g.played | 0;
      const rows = [['الموجة', g.wave], ['الوحوش المقتولة', g.kills], ['المستوى', g.hero.level], ['النقاط', g.score.toLocaleString('en')], ['أطول سلسلة', g.bestStreak], ['مدة الصمود', `${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`]];
      $('stats').innerHTML = rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
      $('record').textContent = record ? '🏆 رقم قياسي جديد!' : `أفضل نتيجة: ${best.score.toLocaleString('en')} (الموجة ${best.wave})`;
      $('banner').classList.remove('show'); this.hudVisible(false); this.screen('over');
    }
  };
})();
