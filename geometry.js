'use strict';
/* مولّد الأشكال الهندسية: مصفوفة مسطحة [x,y,z,nx,ny,nz] لكل رأس */
(() => {
  const G = AS.Geo = {};
  function tri(out, a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    for (const p of [a, b, c]) out.push(p[0], p[1], p[2], nx, ny, nz);
  }
  const quad = (o, a, b, c, d) => { tri(o, a, b, c); tri(o, a, c, d); };

  /* دوران مقطع حول المحور Y (profile: [نصف قطر, ارتفاع]) */
  G.lathe = (profile, seg, smooth = true) => {
    const o = [];
    const pt = (i, j) => { const a = j / seg * AS.TAU; return [Math.sin(a) * profile[i][0], profile[i][1], Math.cos(a) * profile[i][0]]; };
    for (let i = 0; i < profile.length - 1; i++) {
      const dr = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1], l = Math.hypot(dr, dy) || 1;
      for (let j = 0; j < seg; j++) {
        const q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)];
        if (!smooth) { quad(o, ...q); continue; }
        const n = jj => { const a = jj / seg * AS.TAU; return [Math.sin(a) * dy / l, -dr / l, Math.cos(a) * dy / l]; };
        const ns = [n(j), n(j + 1), n(j + 1), n(j)];
        for (const k of [0, 1, 2, 0, 2, 3]) o.push(...q[k], ...ns[k]);
      }
    }
    return o;
  };
  /* صندوق بحواف مشطوفة — يعطي لمعاناً معدنياً على الحواف */
  G.box = (b = 0.12) => {
    const o = [], h = 0.5, i = h - b;
    const V = (ax, sx, sy, sz) => { const p = [sx * i, sy * i, sz * i]; p[ax] = [sx, sy, sz][ax] * h; return p; };
    const emit = (a, b2, c, d) => { // اتجاه الوجه نحو الخارج
      const n = [(b2[1] - a[1]) * (c[2] - a[2]) - (b2[2] - a[2]) * (c[1] - a[1]), (b2[2] - a[2]) * (c[0] - a[0]) - (b2[0] - a[0]) * (c[2] - a[2]), (b2[0] - a[0]) * (c[1] - a[1]) - (b2[1] - a[1]) * (c[0] - a[0])];
      const m = [a[0] + c[0], a[1] + c[1], a[2] + c[2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { if (d) quad(o, d, c, b2, a); else tri(o, c, b2, a); }
      else { if (d) quad(o, a, b2, c, d); else tri(o, a, b2, c); }
    };
    for (const s of [-1, 1]) {
      emit(V(0, s, -1, -1), V(0, s, 1, -1), V(0, s, 1, 1), V(0, s, -1, 1));
      emit(V(1, -1, s, -1), V(1, 1, s, -1), V(1, 1, s, 1), V(1, -1, s, 1));
      emit(V(2, -1, -1, s), V(2, 1, -1, s), V(2, 1, 1, s), V(2, -1, 1, s));
    }
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      emit(V(0, a, c, -1), V(0, a, c, 1), V(1, a, c, 1), V(1, a, c, -1));
      emit(V(1, -1, a, c), V(1, 1, a, c), V(2, 1, a, c), V(2, -1, a, c));
      emit(V(0, a, -1, c), V(0, a, 1, c), V(2, a, 1, c), V(2, a, -1, c));
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) emit(V(0, x, y, z), V(1, x, y, z), V(2, x, y, z));
    return o;
  };
  /* كرة منخفضة المضلعات بتشويش اختياري (صخور) */
  G.rock = (detail = 1, jitter = 0.22, smooth = false, seed = 7) => {
    const t = (1 + Math.sqrt(5)) / 2;
    const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    let tris = f.map(a => a.map(i => v[i]));
    const norm = p => { const l = Math.hypot(...p); return [p[0] / l * .5, p[1] / l * .5, p[2] / l * .5]; };
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    for (let d = 0; d < detail; d++) tris = tris.flatMap(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
    const jit = p => {
      const q = norm(p); const h = Math.sin(q[0] * 91.3 + q[1] * 47.7 + q[2] * 63.1 + seed) * 43758.5453;
      const k = 1 + ((h - Math.floor(h)) - 0.5) * 2 * jitter; return [q[0] * k, q[1] * k, q[2] * k];
    };
    const o = [];
    for (const t3 of tris) {
      const p = t3.map(jit);
      if (smooth) for (const q of p) { const l = Math.hypot(...q); o.push(...q, q[0] / l, q[1] / l, q[2] / l); }
      else tri(o, ...p);
    }
    return o;
  };
  /* بثق مضلع ثنائي الأبعاد (x,y) بسمك مع حافة حادة */
  G.blade = (pts, thick, edge = 0.0) => {
    const o = []; let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= pts.length; cy /= pts.length;
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const P = area > 0 ? pts : pts.slice().reverse();
    const inner = P.map(p => [p[0] + (cx - p[0]) * edge, p[1] + (cy - p[1]) * edge]);
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length, a = P[i], b = P[j], c = inner[j], d = inner[i];
      for (const s of [1, -1]) {
        const z = thick / 2 * s, A = [a[0], a[1], 0], B = [b[0], b[1], 0], C = [c[0], c[1], z], D = [d[0], d[1], z], M = [cx, cy, z];
        if (s > 0) { quad(o, A, B, C, D); tri(o, D, C, M); } else { quad(o, B, A, D, C); tri(o, C, D, M); }
      }
    }
    return o;
  };
  /* تحويل ودمج (لبناء ساحة ثابتة) */
  G.merge = (out, mesh, m, color, rough, metal, emis) => {
    const sx = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], sy = m[4] * m[4] + m[5] * m[5] + m[6] * m[6], sz = m[8] * m[8] + m[9] * m[9] + m[10] * m[10];
    for (let i = 0; i < mesh.length; i += 6) {
      const x = mesh[i], y = mesh[i + 1], z = mesh[i + 2], a = mesh[i + 3] / sx, b = mesh[i + 4] / sy, c = mesh[i + 5] / sz;
      let nx = m[0] * a + m[4] * b + m[8] * c, ny = m[1] * a + m[5] * b + m[9] * c, nz = m[2] * a + m[6] * b + m[10] * c; const l = Math.hypot(nx, ny, nz) || 1;
      out.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14],
        nx / l, ny / l, nz / l, color[0], color[1], color[2], rough, emis[0], emis[1], emis[2], metal);
    }
  };

  G.library = () => ({
    box: G.box(0.1), slab: G.box(0.03),
    sphere: G.rock(2, 0, true), rock: G.rock(1, 0.25), crag: G.rock(1, 0.4, false, 3), gem: G.rock(0, 0),
    cyl: G.lathe([[0, -.5], [.5, -.5], [.5, .5], [0, .5]], 12),
    limb: G.lathe([[0, -.5], [.3, -.48], [.42, -.3], [.52, .3], [.4, .48], [0, .5]], 9),
    taper: G.lathe([[0, -.5], [.3, -.5], [.55, .5], [0, .5]], 8, false),
    cone: G.lathe([[0, -.5], [.5, -.5], [0, .5]], 7, false),
    robe: G.lathe([[0.55, -.5], [.42, -.15], [.24, .35], [.2, .5]], 10),
    torus: G.lathe(Array.from({ length: 9 }, (_, i) => [.45 + .06 * Math.cos(i / 8 * AS.TAU), .06 * Math.sin(i / 8 * AS.TAU)]), 24),
    horn: (() => { const o = G.lathe([[0, 0], [.18, 0], [.15, .25], [.1, .55], [0, 1]], 6, false); for (let i = 0; i < o.length; i += 6) o[i + 2] += o[i + 1] * o[i + 1] * .45; return o; })(),
    sword: G.blade([[-.09, 0], [.09, 0], [.13, .25], [.085, 1.15], [0, 1.5], [-.085, 1.15], [-.13, .25]], .06, .45),
    swordCore: G.blade([[-.022, .05], [.022, .05], [.03, .9], [0, 1.2], [-.03, .9]], .075, .1),
    axe: G.blade([[0, .12], [.22, .2], [.45, .45], [.56, 0], [.45, -.45], [.22, -.2], [0, -.12]], .09, .3),
    axeEdge: G.blade([[.42, .42], [.6, 0], [.42, -.42], [.5, 0]], .05, .2),
    bowArm: G.blade([[0, 0], [.14, .02], [.27, .3], [.2, .62], [.02, .86], [.12, .6], [.17, .34], [.07, .1], [0, .09]], .07, .25),
    wing: G.blade([[0, 0], [.45, .5], [1.35, .55], [1.05, .15], [1.15, -.2], [.72, -.08], [.66, -.45], [.36, -.18], [.12, -.35]], .02, 0),
    shard: G.blade([[-.1, 0], [.1, 0], [.03, .5], [0, .75], [-.06, .35]], .08, .5)
  });
})();
