'use strict';
/* نماذج المحارب والوحوش والأسلحة والحلبة + الحركات — كلها مولّدة برمجياً */
(() => {
  const M4 = AS.M4, H = AS.hex, TAU = AS.TAU, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  const Mat = (color, rough = 0.6, metal = 0, glow = 0, gc) => ({ c: H(color), rough, metal, em: H(gc || color).map(v => v * glow) });
  const MAT = AS.MAT = {
    armor: Mat('#2b2d38', .34, .85), armor2: Mat('#4a4d5c', .3, .9), cloth: Mat('#14131b', .9), trim: Mat('#ff7a1a', .3, .5, 3.2),
    gold: Mat('#c8892f', .28, 1), skin: Mat('#a8765c', .7), hair: Mat('#15131c', .55, .2), eyeHero: Mat('#ffb04a', .4, 0, 1.6),
    steel: Mat('#b9bcc8', .22, 1), leather: Mat('#3a2418', .75), fire: Mat('#ff8a20', .5, 0, 5.5), fireCore: Mat('#ffe2a8', .5, 0, 7),
    imp: Mat('#7a2a20', .6), impDark: Mat('#3b1512', .65), bone: Mat('#cbb89a', .55), redEye: Mat('#ff2a14', .4, 0, 7),
    stone: Mat('#4a4142', .85), stoneDark: Mat('#2a2427', .9), lava: Mat('#ff5a0a', .6, 0, 4),
    fur: Mat('#35303f', .8), furDark: Mat('#1b1822', .85), mane: Mat('#8a1620', .7, 0, .5),
    wing: Mat('#6a141c', .6, .1, .15), batBody: Mat('#2c1a26', .65),
    robe: Mat('#3a1c63', .8), robeDark: Mat('#1c0d33', .85), arcane: Mat('#b45cff', .4, 0, 6), voidFace: Mat('#06040c', 1),
    demon: Mat('#8c3424', .55, .05), demonDark: Mat('#461a16', .6), iron: Mat('#34303a', .38, .9)
  };

  function Rig() {
    const nodes = [], parts = [], idx = {};
    const api = {
      nodes, parts, idx,
      node(name, parent, p = [0, 0, 0], r = [0, 0, 0]) { idx[name] = nodes.length; nodes.push({ parent: parent == null ? -1 : idx[parent], p, r }); return api; },
      part(node, mesh, p, s, mat, r = [0, 0, 0]) {
        parts.push({ node: idx[node], mesh, mat, local: M4.trs(M4.create(), p[0], p[1], p[2], r[0], r[1], r[2], s[0], s[1], s[2]) });
        return api;
      }
    };
    return api;
  }

  /* ---------- المحارب ---------- */
  function hero() {
    const g = Rig(), A = MAT.armor, B = MAT.armor2, T = MAT.trim;
    g.node('root', null).node('hips', 'root', [0, 1.02, 0]).node('torso', 'hips', [0, .1, 0]).node('head', 'torso', [0, .78, .02]);
    g.part('hips', 'box', [0, 0, 0], [.46, .2, .3], A).part('hips', 'box', [0, .08, 0], [.49, .08, .33], MAT.leather)
      .part('hips', 'gem', [0, .07, .17], [.13, .15, .07], T)
      .part('hips', 'box', [0, -.24, .15], [.2, .38, .05], MAT.cloth, [-.1, 0, 0]).part('hips', 'box', [0, -.42, .17], [.16, .025, .06], T);
    for (const s of [-1, 1]) g.part('hips', 'box', [s * .26, -.14, 0], [.1, .34, .28], A, [0, 0, s * .22]).part('hips', 'box', [s * .31, -.29, 0], [.03, .025, .29], T, [0, 0, s * .22]);
    g.part('torso', 'limb', [0, .17, 0], [.4, .4, .3], MAT.cloth)
      .part('torso', 'taper', [0, .42, .01], [.68, .44, .46], A, [0, Math.PI / 8, 0]).part('torso', 'sphere', [-.15, .5, .1], [.34, .26, .24], A).part('torso', 'sphere', [.15, .5, .1], [.34, .26, .24], A)
      .part('torso', 'horn', [-.2, .66, -.06], [.16, .26, .12], A, [-.35, 0, .45]).part('torso', 'horn', [.2, .66, -.06], [.16, .26, .12], A, [-.35, 0, -.45])
      .part('torso', 'box', [0, .46, .15], [.48, .28, .12], B, [-.12, 0, 0])
      .part('torso', 'gem', [0, .46, .23], [.13, .17, .07], T)
      .part('torso', 'box', [-.14, .4, .215], [.2, .022, .02], T, [0, 0, -.62]).part('torso', 'box', [.14, .4, .215], [.2, .022, .02], T, [0, 0, .62])
      .part('torso', 'box', [0, .2, .14], [.3, .09, .06], B).part('torso', 'box', [0, .1, .14], [.25, .07, .05], B)
      .part('torso', 'box', [0, .66, 0], [.46, .12, .34], MAT.cloth).part('torso', 'box', [0, .5, -.19], [.3, .25, .05], B)
      .part('torso', 'gem', [0, .5, -.23], [.2, .2, .05], T);
    g.part('head', 'sphere', [0, .12, 0], [.29, .33, .29], MAT.skin)
      .part('head', 'sphere', [0, .055, .045], [.3, .2, .27], MAT.cloth).part('head', 'taper', [0, -.05, 0], [.32, .14, .32], MAT.cloth)
      .part('head', 'box', [-.065, .14, .145], [.045, .015, .02], MAT.eyeHero).part('head', 'box', [.065, .14, .145], [.045, .015, .02], MAT.eyeHero)
      .part('head', 'crag', [0, .26, -.035], [.39, .25, .39], MAT.hair).part('head', 'rock', [0, .13, -.11], [.34, .34, .24], MAT.hair)
      .part('head', 'box', [-.155, .12, .02], [.05, .24, .14], MAT.hair).part('head', 'box', [.155, .12, .02], [.05, .24, .14], MAT.hair)
      .part('head', 'box', [-.065, .185, .14], [.1, .03, .04], MAT.hair, [0, 0, -.2]).part('head', 'box', [.065, .185, .14], [.1, .03, .04], MAT.hair, [0, 0, .2]);
    [[0, .34, .02, -.3, 0], [-.11, .3, .06, .3, .6], [.11, .31, .02, -.1, -.7], [-.14, .2, -.08, -.9, .9], [.14, .2, -.08, -.9, -.9], [0, .26, -.17, -1.5, 0], [-.07, .25, .13, 1.9, .5], [.05, .27, .13, 1.75, -.35]]
      .forEach(([x, y, z, rx, rz]) => g.part('head', 'cone', [x, y, z], [.09, .24, .07], MAT.hair, [rx, 0, rz]));
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      g.node('arm' + side, 'torso', [s * .4, .56, 0], [0, 0, s * .14]).node('fore' + side, 'arm' + side, [0, -.36, 0], [-.25, 0, 0]).node('hand' + side, 'fore' + side, [0, -.36, 0]);
      g.part('arm' + side, 'sphere', [s * .05, .05, 0], [.33, .27, .34], A).part('arm' + side, 'sphere', [s * .08, .1, 0], [.25, .16, .27], B)
        .part('arm' + side, 'horn', [s * .13, .12, -.02], [.17, .24, .13], A, [-.3, 0, -s * .7]).part('arm' + side, 'box', [s * .08, -.02, 0], [.3, .022, .31], T, [0, 0, -s * .25])
        .part('arm' + side, 'limb', [0, -.2, 0], [.17, .34, .17], MAT.cloth)
        .part('fore' + side, 'sphere', [0, 0, 0], [.14, .14, .14], B).part('fore' + side, 'box', [0, -.19, 0], [.17, .3, .18], A)
        .part('fore' + side, 'box', [s * .09, -.19, 0], [.015, .22, .03], T).part('fore' + side, 'horn', [0, -.05, -.08], [.12, .16, .08], B, [-1.9, 0, 0])
        .part('hand' + side, 'box', [0, -.03, 0], [.12, .14, .13], MAT.leather);
      g.node('leg' + side, 'hips', [s * .15, -.06, 0]).node('shin' + side, 'leg' + side, [0, -.46, 0]).node('foot' + side, 'shin' + side, [0, -.43, 0]);
      g.part('leg' + side, 'limb', [0, -.22, 0], [.23, .5, .23], MAT.cloth).part('leg' + side, 'taper', [0, -.2, .02], [.29, .36, .29], A, [Math.PI, 0, 0])
        .part('shin' + side, 'gem', [0, 0, .09], [.16, .2, .1], B).part('shin' + side, 'taper', [0, -.22, 0], [.27, .42, .27], A)
        .part('shin' + side, 'box', [0, -.2, .115], [.025, .28, .012], T)
        .part('foot' + side, 'box', [0, -.02, .06], [.2, .12, .34], A).part('foot' + side, 'box', [0, -.055, .2], [.21, .045, .1], B);
    }
    g.node('weapon', 'handR', [0, -.05, .02], [1.45, 0, 0]).node('bow', 'handL', [0, -.05, .02]);
    return g;
  }

  /* ---------- الأسلحة (تُرسم على عقدة اليد) ---------- */
  function sword() {
    const g = Rig(); g.node('w', null);
    g.part('w', 'cyl', [0, 0, 0], [.065, .34, .065], MAT.leather).part('w', 'gem', [0, -.2, 0], [.13, .13, .13], MAT.trim)
      .part('w', 'box', [0, .19, 0], [.44, .075, .1], MAT.iron).part('w', 'gem', [0, .2, 0], [.14, .14, .15], MAT.trim)
      .part('w', 'horn', [-.19, .19, 0], [.1, .2, .09], MAT.gold, [0, 0, .5]).part('w', 'horn', [.19, .19, 0], [.1, .2, .09], MAT.gold, [0, 0, -.5])
      .part('w', 'sword', [0, .22, 0], [1, 1, 1], MAT.steel).part('w', 'swordCore', [0, .26, 0], [1.2, 1.05, 1], MAT.fire);
    return g;
  }
  function axe() {
    const g = Rig(); g.node('w', null);
    g.part('w', 'cyl', [0, .45, 0], [.085, 1.5, .085], MAT.iron).part('w', 'cyl', [0, .05, 0], [.1, .36, .1], MAT.leather)
      .part('w', 'gem', [0, -.34, 0], [.18, .2, .18], MAT.trim);
    for (const y of [.55, .82]) g.part('w', 'torus', [0, y, 0], [.15, .5, .15], MAT.gold);
    for (const s of [0, PI]) g.part('w', 'axe', [s ? -.03 : .03, 1.1, 0], [.95, .9, 1], MAT.steel, [0, s, 0]).part('w', 'axeEdge', [s ? -.05 : .05, 1.1, 0], [.95, .92, 1.3], MAT.fire, [0, s, 0]);
    g.part('w', 'box', [0, 1.1, 0], [.2, .34, .16], MAT.iron).part('w', 'gem', [0, 1.1, .08], [.16, .2, .1], MAT.fireCore).part('w', 'gem', [0, 1.1, -.08], [.16, .2, .1], MAT.fireCore)
      .part('w', 'horn', [0, 1.24, 0], [.2, .34, .18], MAT.iron);
    return g;
  }
  function bow() {
    const g = Rig(); g.node('w', null);
    g.part('w', 'cyl', [0, 0, 0], [.08, .26, .08], MAT.leather).part('w', 'gem', [0, 0, .07], [.13, .16, .09], MAT.trim);
    for (const s of [1, -1]) g.part('w', 'bowArm', [0, s * .08, .02], [1, s, 1], MAT.gold, [0, -PI / 2, 0]).part('w', 'bowArm', [0, s * .1, .05], [.55, s * .82, 1.4], MAT.fire, [0, -PI / 2, 0]);
    g.part('w', 'box', [0, 0, -.02], [.008, 1.86, .008], MAT.fireCore);
    return g;
  }

  /* ---------- الوحوش ---------- */
  function imp() {
    const g = Rig(), S = MAT.imp, D = MAT.impDark;
    g.node('root', null).node('body', 'root', [0, .62, 0], [.35, 0, 0]).node('head', 'body', [0, .42, .1], [-.3, 0, 0]);
    g.part('body', 'rock', [0, .14, 0], [.55, .62, .46], S).part('body', 'box', [0, -.14, 0], [.34, .16, .28], MAT.leather).part('body', 'gem', [0, .18, .22], [.12, .16, .06], MAT.lava);
    for (let i = 0; i < 3; i++) g.part('body', 'horn', [0, .34 - i * .15, -.2], [.12, .26 - i * .05, .1], D, [-2.1, 0, 0]);
    g.part('head', 'rock', [0, .08, .04], [.44, .38, .42], S).part('head', 'box', [0, -.03, .2], [.24, .08, .16], D)
      .part('head', 'box', [-.1, .12, .23], [.09, .045, .03], MAT.redEye, [0, 0, -.3]).part('head', 'box', [.1, .12, .23], [.09, .045, .03], MAT.redEye, [0, 0, .3]);
    for (const s of [-1, 1]) g.part('head', 'horn', [s * .15, .22, 0], [.17, .36, .17], MAT.bone, [-.5, 0, -s * .65]).part('head', 'cone', [s * .27, .08, -.02], [.1, .26, .05], S, [0, 0, -s * 1.3]).part('head', 'cone', [s * .06, -.07, .27], [.035, .09, .035], MAT.bone, [PI, 0, 0]);
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      g.node('arm' + n, 'body', [s * .3, .26, .02], [-.4, 0, s * .3]).node('fore' + n, 'arm' + n, [0, -.3, 0], [-.6, 0, 0]);
      g.part('arm' + n, 'limb', [0, -.15, 0], [.14, .32, .14], S).part('fore' + n, 'limb', [0, -.15, 0], [.13, .32, .13], D);
      for (const k of [-1, 0, 1]) g.part('fore' + n, 'horn', [k * .045, -.3, .02], [.07, .17, .07], MAT.bone, [2.5, 0, k * .2]);
      g.node('leg' + n, 'root', [s * .15, .55, 0], [-.4, 0, 0]).node('shin' + n, 'leg' + n, [0, -.28, 0], [.8, 0, 0]);
      g.part('leg' + n, 'limb', [0, -.14, 0], [.18, .32, .18], S).part('shin' + n, 'limb', [0, -.14, 0], [.11, .3, .11], D).part('shin' + n, 'box', [0, -.29, .06], [.14, .07, .24], D, [-.4, 0, 0]);
    }
    return g;
  }
  function brute() {
    const g = Rig(), S = MAT.stone, D = MAT.stoneDark, L = MAT.lava;
    g.node('root', null).node('body', 'root', [0, 1.15, 0], [.18, 0, 0]).node('head', 'body', [0, 1.0, .28]);
    g.part('body', 'crag', [0, .52, 0], [1.55, 1.15, 1.05], S).part('body', 'rock', [0, .03, 0], [.85, .65, .65], D).part('body', 'gem', [0, .46, .46], [.34, .46, .18], L);
    [[-.25, .66, .46, .7], [.27, .68, .45, -.8], [-.22, .3, .42, -.6], [.25, .28, .42, .7], [-.45, .5, .36, .1], [.46, .52, .36, -.1]]
      .forEach(([x, y, z, r]) => g.part('body', 'box', [x, y, z], [.34, .035, .06], L, [0, 0, r]));
    for (const s of [-1, 1]) g.part('body', 'crag', [s * .66, .9, -.05], [.7, .56, .7], D).part('body', 'horn', [s * .72, 1.05, -.1], [.45, .5, .4], S, [-.3, 0, -s * .5]).part('body', 'box', [s * .62, .72, .2], [.3, .05, .3], L);
    g.part('head', 'crag', [0, .04, 0], [.52, .46, .48], D).part('head', 'box', [-.11, .08, .22], [.11, .055, .05], MAT.fireCore).part('head', 'box', [.11, .08, .22], [.11, .055, .05], MAT.fireCore).part('head', 'box', [0, -.11, .2], [.22, .05, .08], L);
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      g.node('arm' + n, 'body', [s * .86, .7, 0], [0, 0, s * .2]).node('fore' + n, 'arm' + n, [0, -.6, 0], [-.3, 0, 0]);
      g.part('arm' + n, 'rock', [0, -.3, 0], [.46, .74, .46], S).part('arm' + n, 'gem', [0, -.6, 0], [.28, .28, .28], L)
        .part('fore' + n, 'crag', [0, -.34, 0], [.62, .78, .62], D).part('fore' + n, 'crag', [0, -.74, .05], [.6, .48, .6], S).part('fore' + n, 'box', [0, -.56, .28], [.3, .05, .05], L);
      g.node('leg' + n, 'root', [s * .38, 1.0, 0]).node('shin' + n, 'leg' + n, [0, -.45, 0]);
      g.part('leg' + n, 'rock', [0, -.22, 0], [.5, .65, .5], D).part('shin' + n, 'crag', [0, -.26, .02], [.52, .62, .55], S).part('shin' + n, 'box', [0, -.47, .08], [.46, .18, .62], D);
    }
    return g;
  }
  function hound() {
    const g = Rig(), F = MAT.fur, D = MAT.furDark;
    g.node('root', null).node('body', 'root', [0, .78, 0]).node('neck', 'body', [0, .16, .55]).node('head', 'neck', [0, .14, .28]).node('jaw', 'head', [0, -.08, .08]).node('tail', 'body', [0, .1, -.6], [-.5, 0, 0]);
    g.part('body', 'rock', [0, .05, .24], [.68, .66, .82], F).part('body', 'rock', [0, -.02, -.34], [.5, .46, .74], D).part('body', 'gem', [0, -.04, .6], [.2, .22, .1], MAT.lava);
    for (let i = 0; i < 6; i++) g.part('body', 'horn', [0, .3 - i * .022, .45 - i * .19], [.16, .34 - i * .028, .12], MAT.mane, [-1.15, 0, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.part('neck', 'horn', [s * .17, .1 - i * .07, .08 - i * .1], [.11, .3, .09], MAT.mane, [-1.2, 0, -s * (.4 + i * .25)]);
    g.part('neck', 'limb', [0, .05, .12], [.34, .48, .34], D, [1.0, 0, 0]);
    g.part('head', 'rock', [0, .03, 0], [.42, .36, .44], F).part('head', 'box', [0, -.02, .28], [.22, .16, .32], D).part('head', 'box', [0, .02, .45], [.1, .07, .05], MAT.voidFace)
      .part('head', 'box', [-.12, .1, .19], [.085, .04, .04], MAT.redEye, [0, .4, -.35]).part('head', 'box', [.12, .1, .19], [.085, .04, .04], MAT.redEye, [0, -.4, .35]);
    for (const s of [-1, 1]) g.part('head', 'cone', [s * .15, .25, -.08], [.13, .3, .07], D, [-.4, 0, -s * .3]).part('head', 'cone', [s * .08, -.12, .38], [.035, .1, .035], MAT.bone, [PI, 0, 0]);
    g.part('jaw', 'box', [0, -.02, .18], [.18, .06, .34], D).part('tail', 'horn', [0, 0, 0], [.34, .8, .3], MAT.mane, [-1.57, 0, 0]);
    for (const [n, x, z] of [['FL', .28, .42], ['FR', -.28, .42], ['BL', .24, -.5], ['BR', -.24, -.5]]) {
      g.node('leg' + n, 'body', [x, -.08, z], [z > 0 ? .15 : -.35, 0, 0]).node('shin' + n, 'leg' + n, [0, -.34, 0], [z > 0 ? -.25 : .7, 0, 0]);
      g.part('leg' + n, 'limb', [0, -.17, 0], [.22, .42, .26], F).part('shin' + n, 'limb', [0, -.16, 0], [.14, .38, .14], D).part('shin' + n, 'box', [0, -.33, .06], [.18, .09, .24], D);
      for (const k of [-1, 0, 1]) g.part('shin' + n, 'horn', [k * .05, -.34, .16], [.05, .11, .05], MAT.bone, [1.9, 0, 0]);
    }
    return g;
  }
  function bat() {
    const g = Rig(), B = MAT.batBody, W = MAT.wing;
    g.node('root', null).node('body', 'root', [0, 0, 0], [.3, 0, 0]).node('head', 'body', [0, .28, .14], [-.3, 0, 0]);
    g.part('body', 'rock', [0, 0, 0], [.46, .56, .4], B).part('body', 'gem', [0, .04, .19], [.13, .17, .06], MAT.lava).part('body', 'horn', [0, -.2, -.08], [.18, .6, .14], B, [PI + .5, 0, 0]);
    g.part('head', 'rock', [0, .08, .02], [.36, .32, .34], B).part('head', 'box', [-.08, .1, .18], [.08, .045, .03], MAT.redEye, [0, 0, -.3]).part('head', 'box', [.08, .1, .18], [.08, .045, .03], MAT.redEye, [0, 0, .3]);
    for (const s of [-1, 1]) g.part('head', 'horn', [s * .12, .2, -.02], [.13, .34, .13], MAT.bone, [-.6, 0, -s * .5]).part('head', 'cone', [s * .05, -.07, .15], [.03, .09, .03], MAT.bone, [PI, 0, 0]);
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      g.node('wing' + n, 'body', [s * .18, .14, -.08]);
      g.part('wing' + n, 'wing', [0, 0, 0], [s, 1, 1], W, [-.35, 0, 0]).part('wing' + n, 'limb', [s * .34, .29, -.11], [.075, .72, .075], B, [-.35, 0, -s * .86]).part('wing' + n, 'limb', [s * .9, .47, -.18], [.055, .92, .055], B, [-.35, 0, -s * 1.51])
        .part('wing' + n, 'horn', [s * 1.34, .51, -.19], [.08, .2, .08], MAT.bone, [0, 0, -s * 1.9]);
      g.node('leg' + n, 'body', [s * .1, -.24, 0], [.3, 0, 0]);
      g.part('leg' + n, 'limb', [0, -.14, 0], [.09, .3, .09], B).part('leg' + n, 'horn', [0, -.28, .02], [.07, .15, .07], MAT.bone, [2.6, 0, 0]);
    }
    return g;
  }
  function mage() {
    const g = Rig(), R = MAT.robe, D = MAT.robeDark;
    g.node('root', null).node('body', 'root', [0, 1.0, 0]).node('head', 'body', [0, .66, 0]);
    g.part('body', 'robe', [0, -.35, 0], [1.0, 1.15, .9], R).part('body', 'box', [0, .28, 0], [.46, .48, .3], D).part('body', 'box', [0, -.3, .3], [.12, .9, .03], D, [-.22, 0, 0])
      .part('body', 'gem', [0, .34, .18], [.14, .2, .08], MAT.arcane).part('body', 'torus', [0, .06, 0], [.52, .7, .4], MAT.gold);
    g.part('head', 'sphere', [0, .08, 0], [.3, .34, .3], MAT.voidFace).part('head', 'taper', [0, .2, -.04], [.54, .46, .54], R, [-.15, 0, 0])
      .part('head', 'cone', [0, .42, -.12], [.3, .34, .3], R, [-.7, 0, 0])
      .part('head', 'box', [-.06, .08, .15], [.055, .022, .02], MAT.arcane).part('head', 'box', [.06, .08, .15], [.055, .022, .02], MAT.arcane);
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      g.node('arm' + n, 'body', [s * .33, .46, 0], [-.3, 0, s * .4]).node('fore' + n, 'arm' + n, [0, -.34, 0], [-.8, 0, 0]);
      g.part('body', 'sphere', [s * .33, .5, 0], [.3, .2, .32], D).part('body', 'horn', [s * .4, .54, 0], [.14, .34, .14], MAT.gold, [0, 0, -s * .55])
        .part('arm' + n, 'limb', [0, -.17, 0], [.18, .38, .18], R).part('fore' + n, 'taper', [0, -.16, 0], [.24, .34, .24], R, [PI, 0, 0]).part('fore' + n, 'box', [0, -.36, 0], [.08, .12, .08], MAT.bone);
    }
    g.node('orb', 'foreR', [0, -.55, .08]); g.part('orb', 'gem', [0, 0, 0], [.24, .24, .24], MAT.arcane);
    return g;
  }
  function boss() {
    const g = Rig(), S = MAT.demon, D = MAT.demonDark, L = MAT.lava;
    g.node('root', null).node('body', 'root', [0, 1.3, 0], [.15, 0, 0]).node('head', 'body', [0, 1.12, .24], [-.1, 0, 0]);
    g.part('body', 'box', [0, .1, 0], [.62, .5, .46], D).part('body', 'rock', [0, .66, 0], [1.4, .95, .86], S).part('body', 'box', [0, -.16, 0], [.74, .18, .54], MAT.iron).part('body', 'gem', [0, -.16, .3], [.24, .26, .12], MAT.fireCore)
      .part('body', 'box', [0, -.52, .26], [.34, .6, .06], MAT.cloth).part('body', 'gem', [0, .68, .4], [.28, .38, .14], L);
    for (const s of [-1, 1]) {
      g.part('body', 'sphere', [s * .27, .74, .28], [.56, .42, .34], S).part('body', 'box', [s * .24, .48, .39], [.34, .032, .05], L, [0, 0, s * .5])
        .part('body', 'sphere', [s * .76, .98, 0], [.6, .46, .62], MAT.iron).part('body', 'box', [s * .8, .9, 0], [.6, .05, .6], MAT.gold, [0, 0, -s * .25]);
      for (let k = 0; k < 3; k++) g.part('body', 'horn', [s * (.68 + k * .15), 1.13 - k * .07, -.04], [.2, .54 - k * .1, .2], MAT.bone, [-.25, 0, -s * (.2 + k * .35)]);
      for (let k = 0; k < 3; k++) g.part('body', 'box', [s * .12, .34 - k * .12, .26], [.19, .09, .08], S);
    }
    for (let i = 0; i < 4; i++) g.part('body', 'horn', [0, 1.0 - i * .24, -.42], [.2, .5 - i * .07, .18], MAT.bone, [-1.9, 0, 0]);
    g.part('head', 'rock', [0, .08, 0], [.54, .52, .5], S).part('head', 'box', [0, -.12, .18], [.34, .18, .24], D).part('head', 'box', [0, .2, .2], [.46, .09, .14], D)
      .part('head', 'box', [-.12, .11, .25], [.12, .05, .03], MAT.fireCore, [0, 0, -.25]).part('head', 'box', [.12, .11, .25], [.12, .05, .03], MAT.fireCore, [0, 0, .25]).part('head', 'box', [0, -.1, .31], [.2, .035, .02], L);
    for (const s of [-1, 1]) g.part('head', 'horn', [s * .22, .24, 0], [.36, .56, .34], MAT.bone, [-.1, 0, -s * 1.15]).part('head', 'horn', [s * .66, .46, -.02], [.21, .5, .2], MAT.bone, [.3, 0, -s * .2]).part('head', 'cone', [s * .09, -.14, .32], [.055, .17, .055], MAT.bone);
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      g.node('arm' + n, 'body', [s * .86, .8, 0], [0, 0, s * .28]).node('fore' + n, 'arm' + n, [0, -.58, 0], [-.35, 0, 0]);
      g.part('arm' + n, 'limb', [0, -.3, 0], [.46, .66, .46], S).part('fore' + n, 'sphere', [0, 0, 0], [.34, .34, .34], D).part('fore' + n, 'limb', [0, -.3, 0], [.4, .62, .4], D)
        .part('fore' + n, 'cyl', [0, -.3, 0], [.42, .28, .42], MAT.iron).part('fore' + n, 'torus', [0, -.3, 0], [.48, .6, .48], MAT.lava).part('fore' + n, 'rock', [0, -.68, 0], [.42, .38, .42], S);
      for (const k of [-1, 0, 1]) g.part('fore' + n, 'horn', [k * .11, -.78, .1], [.11, .3, .11], MAT.bone, [2.5, 0, k * .25]);
      g.node('leg' + n, 'root', [s * .34, 1.2, 0], [-.25, 0, s * .06]).node('shin' + n, 'leg' + n, [0, -.58, 0], [.5, 0, 0]);
      g.part('leg' + n, 'limb', [0, -.3, 0], [.46, .68, .46], D).part('shin' + n, 'box', [0, -.26, 0], [.3, .56, .32], MAT.iron).part('shin' + n, 'box', [0, -.54, .12], [.36, .18, .56], D, [-.25, 0, 0]).part('shin' + n, 'horn', [0, -.02, .14], [.16, .32, .14], MAT.bone, [.6, 0, 0]);
    }
    return g;
  }

  const RIGS = AS.RIGS = { hero: hero(), sword: sword(), axe: axe(), bow: bow(), imp: imp(), brute: brute(), hound: hound(), bat: bat(), mage: mage(), boss: boss() };

  /* ---------- حساب ورسم الهيكل ---------- */
  const scratch = []; for (let i = 0; i < 64; i++) scratch.push(M4.create());
  const tmp = M4.create();
  AS.pose = rig => new Float32Array(rig.nodes.length * 6);
  AS.computeRig = (rig, rootM, pose, out) => {
    for (let i = 0; i < rig.nodes.length; i++) {
      const n = rig.nodes[i], o = i * 6;
      M4.trs(tmp, n.p[0] + (pose ? pose[o] : 0), n.p[1] + (pose ? pose[o + 1] : 0), n.p[2] + (pose ? pose[o + 2] : 0),
        n.r[0] + (pose ? pose[o + 3] : 0), n.r[1] + (pose ? pose[o + 4] : 0), n.r[2] + (pose ? pose[o + 5] : 0), 1, 1, 1);
      M4.mul(out[i], n.parent < 0 ? rootM : out[n.parent], tmp);
    }
    return out;
  };
  const pm = M4.create(), em = [0, 0, 0];
  AS.drawRig = (r, rig, rootM, pose, flash = 0, glow = 1, out = scratch) => {
    AS.computeRig(rig, rootM, pose, out);
    for (const p of rig.parts) {
      M4.mul(pm, out[p.node], p.local); const m = p.mat;
      em[0] = m.em[0] * glow + flash * 2.2; em[1] = m.em[1] * glow + flash * 1.5; em[2] = m.em[2] * glow + flash * 1.1;
      r.add(p.mesh, pm, m.c, m.rough, m.metal, em);
    }
    return out;
  };
  AS.worldParts = (rig, rootM, pose) => { // لتناثر الأشلاء عند الموت
    AS.computeRig(rig, rootM, pose, scratch);
    return rig.parts.map(p => ({ mesh: p.mesh, mat: p.mat, m: M4.mul(M4.create(), scratch[p.node], p.local) }));
  };

  /* ---------- الحركات ---------- */
  const set = (rig, pose, name, rx = 0, ry = 0, rz = 0, dy = 0, dz = 0) => { const o = rig.idx[name] * 6; pose[o + 3] += rx; pose[o + 4] += ry; pose[o + 5] += rz; pose[o + 1] += dy; pose[o + 2] += dz; };
  const ease = t => t * t * (3 - 2 * t);
  AS.anim = {
    hero(p, h, t) {
      const g = RIGS.hero; p.fill(0);
      const w = h.speedK, ph = h.phase, br = sin(t * 2.2);
      set(g, p, 'hips', 0, 0, 0, br * .012 * (1 - w) + Math.abs(sin(ph)) * .09 * w - .02);
      set(g, p, 'torso', w * .22 + br * .015, sin(ph) * .09 * w, 0);
      set(g, p, 'head', -w * .14, -sin(ph) * .06 * w + sin(t * .7) * .12 * (1 - w), 0);
      for (const [n, s] of [['L', 1], ['R', -1]]) {
        const sw = sin(ph) * s * h.moveDir;
        set(g, p, 'leg' + n, -sw * .85 * w - .05 * (1 - w), 0, s * .09 * (1 - w));
        set(g, p, 'shin' + n, (Math.max(0, cos(ph) * s * h.moveDir) * 1.25 + .1) * w + .08);
        set(g, p, 'foot' + n, -.06 - w * .1);
        set(g, p, 'arm' + n, sw * .6 * w, 0, s * br * .025); set(g, p, 'fore' + n, -w * .5);
      }
      if (h.weapon === 'sword') set(g, p, 'armR', -.3, 0, -.18), set(g, p, 'weapon', .35, 0, .1);
      if (h.weapon === 'axe') set(g, p, 'armR', -.45, 0, -.25), set(g, p, 'foreR', -.5), set(g, p, 'weapon', -.45, 0, .2);
      if (h.weapon === 'bow') set(g, p, 'armL', -.35, 0, .1), set(g, p, 'foreL', -.3), set(g, p, 'bow', .55);
      if (h.atk >= 0) { // حركة الهجوم
        const k = h.atk, wind = ease(Math.min(1, k / .25)), hit = ease(AS.clamp((k - .25) / .35, 0, 1)), back = ease(AS.clamp((k - .7) / .3, 0, 1)), a = 1 - back;
        if (h.weapon === 'sword') {
          if (h.combo === 2) { set(g, p, 'armR', -1.45 * a, 0, -.6 * a); set(g, p, 'armL', -.5 * a, 0, .9 * a); set(g, p, 'weapon', .2 * a); set(g, p, 'root', 0, ease(AS.clamp((k - .1) / .7, 0, 1)) * TAU, 0); }
          else { const d = h.combo ? -1 : 1; set(g, p, 'torso', .12 * a, (-.9 * wind + 1.8 * hit) * d * a, 0); set(g, p, 'armR', -1.35 * wind * a, (-1.0 * wind + 2.0 * hit) * d * a, -.35 * a); set(g, p, 'foreR', .25 * a); set(g, p, 'weapon', .15 * a); }
        } else if (h.weapon === 'axe') {
          for (const [n, s] of [['L', 1], ['R', -1]]) set(g, p, 'arm' + n, (-2.9 * wind + 2.1 * hit) * a, 0, -s * .3 * a), set(g, p, 'fore' + n, (-.5 + .3 * hit) * a);
          set(g, p, 'torso', (-.3 * wind + .85 * hit) * a); set(g, p, 'hips', 0, 0, 0, -.18 * hit * a); set(g, p, 'weapon', (.3 + .6 * hit) * a);
        } else {
          set(g, p, 'armL', -1.2 * a, -.1 * a, -.1); set(g, p, 'foreL', .5 * a); set(g, p, 'bow', .65 * a);
          set(g, p, 'armR', -1.4 * a, .2 * a, .3 * a); set(g, p, 'foreR', -1.7 * wind * (1 - hit) * a); set(g, p, 'torso', 0, -.45 * a, 0); set(g, p, 'head', 0, .4 * a, 0);
        }
      }
      if (h.dashT > 0) { set(g, p, 'torso', .7); set(g, p, 'head', -.5); set(g, p, 'armL', .9, 0, .3); set(g, p, 'legL', -.7); set(g, p, 'legR', .7); set(g, p, 'shinR', .6); set(g, p, 'hips', 0, 0, 0, -.2); }
      if (h.hurtT > 0) { const k = h.hurtT / .3; set(g, p, 'torso', -.3 * k, .15 * k, 0); set(g, p, 'head', -.25 * k); }
      if (h.cast > 0) { const k = sin(Math.min(1, h.cast / .5) * PI); set(g, p, 'armL', -2.5 * k, 0, .4 * k); set(g, p, 'torso', -.2 * k); }
      if (h.dead >= 0) { const k = ease(Math.min(1, h.dead / .9)); set(g, p, 'hips', -1.5 * k, 0, .15 * k, -.82 * k, -.3 * k); set(g, p, 'legL', 1.3 * k); set(g, p, 'legR', 1.5 * k); set(g, p, 'head', -.3 * k); set(g, p, 'armL', 0, 0, 1.1 * k); set(g, p, 'armR', 0, 0, -1.1 * k); }
    },
    imp(p, e, t) {
      const g = RIGS.imp, ph = e.phase, k = e.atk;
      set(g, p, 'body', 0, sin(ph) * .12, 0, Math.abs(sin(ph)) * .09);
      for (const [n, s] of [['L', 1], ['R', -1]]) { set(g, p, 'leg' + n, sin(ph) * s * .8); set(g, p, 'shin' + n, Math.max(0, cos(ph) * s) * .6); set(g, p, 'arm' + n, -sin(ph) * s * .7); }
      if (k >= 0) { const a = k < .55 ? ease(k / .55) : 1 - ease((k - .55) / .45) * 1.6; for (const n of ['L', 'R']) set(g, p, 'arm' + n, -2.0 * a); set(g, p, 'body', -.3 * a); set(g, p, 'head', .3 * a); }
      set(g, p, 'head', sin(t * 3 + e.seed) * .08, sin(t * 2 + e.seed) * .15);
    },
    brute(p, e, t) {
      const g = RIGS.brute, ph = e.phase, k = e.atk;
      set(g, p, 'body', 0, sin(ph) * .1, sin(ph) * .06, Math.abs(cos(ph)) * .1);
      for (const [n, s] of [['L', 1], ['R', -1]]) { set(g, p, 'leg' + n, sin(ph) * s * .5); set(g, p, 'shin' + n, Math.max(0, cos(ph) * s) * .5); set(g, p, 'arm' + n, -sin(ph) * s * .35, 0, sin(t * 1.5) * .03 * s); }
      if (k >= 0) { const up = ease(Math.min(1, k / .65)), dn = ease(AS.clamp((k - .7) / .12, 0, 1)), back = ease(AS.clamp((k - .9) / .1, 0, 1)), a = 1 - back;
        for (const [n, s] of [['L', 1], ['R', -1]]) set(g, p, 'arm' + n, (-2.8 * up + 2.2 * dn) * a, 0, -s * .25 * a); set(g, p, 'body', (-.35 * up + .8 * dn) * a); }
    },
    hound(p, e, t) {
      const g = RIGS.hound, ph = e.phase, k = e.atk;
      set(g, p, 'body', sin(ph * 2) * .09, 0, 0, Math.abs(sin(ph)) * .12);
      for (const [n, o] of [['FL', 0], ['FR', .6], ['BL', PI], ['BR', PI + .6]]) { set(g, p, 'leg' + n, sin(ph + o) * .85); set(g, p, 'shin' + n, Math.max(0, cos(ph + o)) * (n[0] === 'F' ? -.9 : .8)); }
      set(g, p, 'tail', sin(t * 5 + e.seed) * .2, sin(t * 4) * .25); set(g, p, 'jaw', .15 + sin(t * 6) * .08);
      if (k >= 0) { if (k < .45) { const a = ease(k / .45); set(g, p, 'body', -.1 * a, 0, 0, -.22 * a); set(g, p, 'neck', .35 * a); } else { set(g, p, 'body', -.3 + (k - .45) * 1.1); set(g, p, 'legFL', -1); set(g, p, 'legFR', -1); set(g, p, 'legBL', .9); set(g, p, 'legBR', .9); set(g, p, 'jaw', .7); } }
    },
    bat(p, e, t) {
      const g = RIGS.bat, f = sin(t * 13 + e.seed);
      set(g, p, 'body', e.atk >= 0 ? .7 : 0, 0, 0, -f * .07);
      set(g, p, 'wingL', 0, f * .25, f * .75 - .1); set(g, p, 'wingR', 0, -f * .25, -f * .75 + .1);
      set(g, p, 'legL', f * .15); set(g, p, 'legR', -f * .15);
    },
    mage(p, e, t) {
      const g = RIGS.mage, k = e.atk;
      set(g, p, 'body', .08, 0, sin(t * 1.4 + e.seed) * .04, sin(t * 2 + e.seed) * .1 + .12);
      set(g, p, 'armL', sin(t * 2) * .12); set(g, p, 'orb', t * 2, t * 3, 0, sin(t * 4) * .05);
      if (k >= 0) { const a = sin(Math.min(1, k) * PI); set(g, p, 'armR', -1.5 * a); set(g, p, 'armL', -1.3 * a); set(g, p, 'body', -.18 * a); }
    },
    boss(p, e, t) {
      const g = RIGS.boss, ph = e.phase, k = e.atk;
      set(g, p, 'body', 0, sin(ph) * .12, sin(ph) * .04, Math.abs(cos(ph)) * .1 + sin(t * 1.7) * .03);
      set(g, p, 'head', 0, sin(t * .9) * .15);
      for (const [n, s] of [['L', 1], ['R', -1]]) { set(g, p, 'leg' + n, sin(ph) * s * .55); set(g, p, 'shin' + n, Math.max(0, cos(ph) * s) * .6); set(g, p, 'arm' + n, -sin(ph) * s * .4, 0, s * sin(t * 1.7) * .04); }
      if (e.mode === 'slam' && k >= 0) { const up = ease(Math.min(1, k / .7)), dn = ease(AS.clamp((k - .75) / .1, 0, 1)); for (const [n, s] of [['L', 1], ['R', -1]]) set(g, p, 'arm' + n, -2.9 * up + 2.3 * dn, 0, -s * .2); set(g, p, 'body', -.35 * up + .85 * dn); }
      else if (e.mode === 'cast' && k >= 0) { const a = sin(Math.min(1, k) * PI); for (const [n, s] of [['L', 1], ['R', -1]]) set(g, p, 'arm' + n, -1.4 * a, 0, s * 1.2 * a); set(g, p, 'body', -.4 * a); set(g, p, 'head', -.5 * a); }
      else if (e.mode === 'charge' && k >= 0) { set(g, p, 'body', .55); set(g, p, 'head', -.35); for (const n of ['L', 'R']) set(g, p, 'arm' + n, .8); }
    }
  };

  /* ---------- الحلبة ---------- */
  AS.ARENA_R = 20;
  AS.buildArena = () => {
    const lib = AS.Geo.library(), out = [], m = M4.create(), braziers = [], obstacles = [];
    let seed = 11; const R = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
    const add = (mesh, p, s, col, rough = .85, metal = 0, r = [0, 0, 0], glow = 0) => { const c = H(col); AS.Geo.merge(out, lib[mesh], M4.trs(m, p[0], p[1], p[2], r[0], r[1], r[2], s[0], s[1], s[2]), c, rough, metal, c.map(v => v * glow)); };
    const polar = (a, r) => [sin(a) * r, cos(a) * r]; // a=π هو الشمال (خلف المشهد)
    const north = a => Math.max(0, -cos(a));
    const stone = ['#57505c', '#4b4652', '#635a60', '#443f4b'];
    const pick = () => stone[R(0, 4) | 0];
    // الجدران المحيطة مع أقواس
    const N = 44;
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, [x, z] = polar(a, 26.4), k = north(a);
      const h = k > .05 ? 2.4 + k * 6.5 * R(.8, 1.15) : R(.9, 2.2);
      add('slab', [x, h / 2, z], [3.9, h, 1.5], pick(), .9, 0, [0, a, 0]);
      add('box', [x, h + .14, z], [4.0, .32, 1.8], '#6a626e', .8, 0, [0, a, 0]);
      for (let c = 0; c < 3; c++) if (R() < .6) add('box', [x + cos(a) * (c - 1) * 1.3, h + .3 + R(.15, .35), z - sin(a) * (c - 1) * 1.3], [.7, R(.4, .8), 1.2], pick(), .9, 0, [R(-.08, .08), a, R(-.08, .08)]);
      if (k > .2) { // أقواس مظلمة تشع من الداخل
        const [ax, az] = polar(a, 25.6);
        add('slab', [ax, 1.1, az], [1.5, 2.2, .12], '#07050b', 1, 0, [0, a, 0]);
        add('cyl', [ax, 2.2, az], [1.5, .12, 1.5], '#07050b', 1, 0, [PI / 2, a, 0]);
        if (i % 2) add('box', [ax, .5, az], [.9, .5, .14], '#ff6a1c', 1, 0, [0, a, 0], .35);
      }
      const [px, pz] = polar(a + TAU / N / 2, 25.3);
      if (k > .05) { add('cyl', [px, h * .55, pz], [.85, h * 1.1, .85], '#5d5662'); add('box', [px, h * 1.1 + .15, pz], [1.2, .34, 1.2], '#726a76'); add('cone', [px, h * 1.1 + .85, pz], [.9, 1.1, .9], '#35303d'); }
    }
    // القلعة في الشمال
    for (let i = -3; i <= 3; i++) {
      const x = i * 3.1, h = 12.5 - Math.abs(i) * 1.5, z = -30 - (3 - Math.abs(i)) * .5;
      add('slab', [x, h / 2, z], [2.9, h, 2.4], pick());
      add('cone', [x, h + 1.5, z], [3.2, 3, 3.2], '#241f2f', .7, .2);
      add('horn', [x, h + 2.8, z], [.4, 1.5, .4], '#c8892f', .3, 1);
      for (let y = 4; y < h - 1; y += 2.6) if (R() < .75) add('box', [x + R(-.5, .5), y, z + 1.22], [.34, .9, .08], '#ff8a2a', 1, 0, [0, 0, 0], 2.2);
    }
    for (const s of [-1, 1]) {
      // رايات حمراء
      const bx = s * 6.2;
      add('slab', [bx, 4.7, -25.2], [2.0, 4.2, .1], '#7c1018', .85, 0, [0, 0, 0], .12);
      add('cone', [bx - .5, 2.25, -25.2], [1, .9, .08], '#7c1018', .85, 0, [PI, 0, 0], .12); add('cone', [bx + .5, 2.25, -25.2], [1, .9, .08], '#7c1018', .85, 0, [PI, 0, 0], .12);
      add('box', [bx, 6.9, -25.1], [2.5, .18, .18], '#c8892f', .3, 1);
      add('gem', [bx, 5.0, -25.08], [.9, 1.3, .12], '#e8c9a0', .4, .5, [0, 0, 0], .25); add('box', [bx, 4.3, -25.05], [.14, 2.0, .08], '#e8c9a0', .4, .5);
      // تماثيل الفرسان العملاقة
      const sx = s * 13.4, sz = -20.6, ry = -s * .45, C = '#514d5b';
      const at = (x, y, z) => [sx + x * cos(ry) + z * sin(ry), y, sz - x * sin(ry) + z * cos(ry)];
      add('slab', at(0, .8, 0), [3, 1.6, 2.6], '#46414d', .9, 0, [0, ry, 0]); add('box', at(0, 1.7, 0), [3.3, .25, 2.9], '#6a626e', .8, 0, [0, ry, 0]);
      for (const q of [-1, 1]) { add('box', at(q * .5, 2.9, 0), [.62, 2.2, .7], C, .55, .5, [0, ry, 0]); add('sphere', at(q * 1.1, 5.65, 0), [1.1, .9, 1.1], C, .5, .55); add('limb', at(q * .9, 4.8, .45), [.45, 1.7, .45], C, .55, .5, [-.9, ry, -q * .4]); }
      add('box', at(0, 4.75, 0), [1.75, 1.9, 1.05], C, .5, .55, [0, ry, 0]); add('robe', at(0, 4.0, -.45), [2.6, 3.6, 1.2], '#302b3a', .9, 0, [0, ry, 0]);
      add('sphere', at(0, 6.3, .05), [.85, 1, .85], C, .5, .55); add('cone', at(0, 7.05, .05), [.75, .9, .75], C, .5, .55); add('box', at(0, 6.3, .46), [.5, .09, .06], '#ff7a1a', .5, 0, [0, ry, 0], 4);
      add('sword', at(0, 5.0, 1.05), [1.7, 2.3, 2.5], '#8a8794', .3, .9, [PI, ry, 0]); add('box', at(0, 5.0, 1.05), [1.4, .2, .3], '#8a6a3a', .35, .9, [0, ry, 0]); add('cyl', at(0, 5.4, 1.05), [.2, .7, .2], '#3a2a20');
    }
    // أعمدة مدمرة
    for (let i = 0; i < 16; i++) {
      const a = (i + .5) / 16 * TAU, [x, z] = polar(a, 23), h = north(a) > .2 ? R(2.6, 5.6) : R(.7, 1.9);
      add('box', [x, .2, z], [1.6, .4, 1.6], '#69616c', .85, 0, [0, a, 0]); add('cyl', [x, h / 2 + .4, z], [1.0, h, 1.0], pick());
      add('torus', [x, .55, z], [1.18, 1.6, 1.18], '#6d6571'); add('crag', [x, h + .42, z], [1.15, .5, 1.15], pick(), .9, 0, [R(-.3, .3), R(0, TAU), R(-.3, .3)]);
      for (let k = 0; k < 4; k++) add('rock', [x + R(-1.4, 1.4), .14, z + R(-1.4, 1.4)], [R(.2, .7), R(.2, .45), R(.2, .7)], pick(), .95, 0, [R(0, 3), R(0, 3), 0]);
    }
    // ركام متناثر
    for (let i = 0; i < 260; i++) { const a = R(0, TAU), r = R(20.6, 25), [x, z] = polar(a, r), s = R(.1, .5); add('rock', [x, s * .25, z], [s, s * R(.4, .9), s], pick(), .95, 0, [R(0, 3), R(0, 3), R(0, 3)]); }
    for (let i = 0; i < 90; i++) { const a = R(0, TAU), r = R(1.5, 20), [x, z] = polar(a, r), s = R(.05, .14); add('rock', [x, s * .2, z], [s, s * .5, s], pick(), .95, 0, [R(0, 3), R(0, 3), 0]); }
    // مواقد النار
    const brazier = (x, z, s, inside) => {
      add('box', [x, .16 * s, z], [1.5 * s, .32 * s, 1.5 * s], '#4c4552'); add('slab', [x, .8 * s, z], [.95 * s, 1.1 * s, .95 * s], '#3d3844');
      add('box', [x, 1.42 * s, z], [1.35 * s, .24 * s, 1.35 * s], '#625a66', .7, .2); add('taper', [x, 1.75 * s, z], [1.1 * s, .5 * s, 1.1 * s], '#2a2630', .4, .9);
      for (let k = 0; k < 4; k++) { const a = k * PI / 2; add('box', [x + sin(a) * .49 * s, .82 * s, z + cos(a) * .49 * s], [.12 * s, .6 * s, .05], '#ff6a12', 1, 0, [0, a, 0], 2.4); }
      add('rock', [x, 1.95 * s, z], [.75 * s, .3 * s, .75 * s], '#ff6a12', 1, 0, [0, 0, 0], 3);
      braziers.push([x, 2.1 * s, z, s]); if (inside) obstacles.push([x, z, .85 * s]);
    };
    for (let i = 0; i < 4; i++) { const [x, z] = polar(i * PI / 2 + PI / 4, 13.2); brazier(x, z, .9, true); }
    for (let i = 0; i < 8; i++) { const [x, z] = polar(i * PI / 4, 21.4); brazier(x, z, 1.05, false); }
    // إطار الحلبة الحجري
    for (let i = 0; i < 80; i++) { const a = i / 80 * TAU, [x, z] = polar(a, 20.75); add('box', [x, .06, z], [1.58, .16, .55], i % 5 ? '#4e4856' : '#6b5a55', .8, 0, [0, a, 0]); }
    const floor = []; const fl = []; const seg = 96;
    for (let i = 0; i < seg; i++) { const a = i / seg * TAU, b = (i + 1) / seg * TAU; fl.push(0, 0, 0, 0, 1, 0, sin(a) * 60, 0, cos(a) * 60, 0, 1, 0, sin(b) * 60, 0, cos(b) * 60, 0, 1, 0); }
    AS.Geo.merge(floor, fl, M4.create(), [0, 0, 0], 1, 0, [0, 0, 0]);
    return { statics: out, floor, braziers, obstacles };
  };
})();
