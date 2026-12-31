'use strict';
/* رياضيات: مصفوفات 4x4 بترتيب الأعمدة + أدوات عامة */
const AS = window.AS = window.AS || {};
AS.TAU = Math.PI * 2;
AS.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
AS.lerp = (a, b, t) => a + (b - a) * t;
AS.rand = (a = 0, b = 1) => a + Math.random() * (b - a);
AS.pick = a => a[Math.random() * a.length | 0];
AS.angDiff = (a, b) => { let d = (a - b) % AS.TAU; if (d > Math.PI) d -= AS.TAU; if (d < -Math.PI) d += AS.TAU; return d; };
AS.hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(c => Math.pow(c, 2.2)); };

const M4 = AS.M4 = {
  create() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(o, a, b) {
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b0 + a[4 + r] * b1 + a[8 + r] * b2 + a[12 + r] * b3;
    }
    return o;
  },
  /* إزاحة + دوران (ترتيب Y ثم X ثم Z) + مقياس */
  trs(o, px, py, pz, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), x = Math.sin(rx), cy = Math.cos(ry), y = Math.sin(ry), cz = Math.cos(rz), z = Math.sin(rz);
    o[0] = (cy * cz + y * x * z) * sx; o[1] = cx * z * sx; o[2] = (-y * cz + cy * x * z) * sx; o[3] = 0;
    o[4] = (-cy * z + y * x * cz) * sy; o[5] = cx * cz * sy; o[6] = (y * z + cy * x * cz) * sy; o[7] = 0;
    o[8] = y * cx * sz; o[9] = -x * sz; o[10] = cy * cx * sz; o[11] = 0;
    o[12] = px; o[13] = py; o[14] = pz; o[15] = 1;
    return o;
  },
  perspective(o, fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2); o.fill(0);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
  },
  ortho(o, l, r, b, t, n, f) {
    o.fill(0); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
    o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o;
  },
  lookAt(o, e, c) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = 0; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * e[0] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1;
    return o;
  }
};
