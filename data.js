'use strict';
/* بيانات اللعبة — أضف هنا أسلحة ووحوشاً وترقيات وموجات جديدة */
AS.WEAPONS = {
  sword: { name: 'السيف', icon: '🗡️', level: 1, dmg: 26, cd: .42, range: 3.1, arc: 1.25, color: [1, .36, .04], tip: 'ضربات سريعة متتالية، والثالثة دورانية' },
  axe:   { name: 'الفأس', icon: '🪓', level: 4, dmg: 64, cd: .8, range: 3.6, arc: 1.45, slam: 3.1, color: [1, .22, .02], tip: 'ضربة ساحقة تنفجر عند ارتطامها بالأرض' },
  bow:   { name: 'القوس', icon: '🏹', level: 7, dmg: 34, cd: .36, speed: 34, color: [1, .6, .12], tip: 'سهام ملتهبة تخترق الأعداء من بعيد' }
};
/* الوحوش: speed سرعة، r نصف قطر التصادم، range مدى الهجوم، dur مدة الهجوم، hitAt لحظة الإصابة */
AS.ENEMIES = {
  imp:   { name: 'عفريت', rig: 'imp', hp: 30, speed: 4.3, dmg: 7, r: .45, h: 1.6, scale: 1.05, range: 1.25, dur: .75, hitAt: .55, xp: 2, coin: .25, color: [1, .2, .06] },
  hound: { name: 'المفترس', rig: 'hound', hp: 48, speed: 6.1, dmg: 11, r: .7, h: 1.6, scale: 1.05, range: 4.6, dur: .9, hitAt: .7, xp: 4, coin: .35, color: [1, .08, .12] },
  bat:   { name: 'الخفاش', rig: 'bat', hp: 28, speed: 4.8, dmg: 9, r: .55, h: 1.0, scale: 1.1, range: 1.5, dur: .8, hitAt: .5, fly: 2.5, xp: 3, coin: .3, color: [.9, .1, .25] },
  brute: { name: 'العملاق الحجري', rig: 'brute', hp: 230, speed: 2.1, dmg: 24, r: 1.15, h: 3.0, scale: 1.18, range: 2.8, dur: 1.5, hitAt: .76, aoe: 3.1, xp: 14, coin: 1, color: [1, .4, .05] },
  mage:  { name: 'الساحر', rig: 'mage', hp: 52, speed: 3.0, dmg: 12, r: .55, h: 2.3, scale: 1.05, range: 11.5, dur: 1.2, hitAt: .55, xp: 6, coin: .5, ranged: true, color: [.6, .22, 1] },
  boss:  { name: 'سيد الهاوية', rig: 'boss', hp: 1700, speed: 2.7, dmg: 26, r: 1.7, h: 4.6, scale: 1.45, range: 3.6, dur: 1.4, hitAt: .78, aoe: 4.6, xp: 90, coin: 25, boss: true, color: [1, .25, .03] }
};
AS.DIFFICULTY = { easy: { name: 'سهل', hp: .75, dmg: .6, n: .8 }, normal: { name: 'عادي', hp: 1, dmg: 1, n: 1 }, hard: { name: 'أسطوري', hp: 1.35, dmg: 1.45, n: 1.25 } };
AS.waveDef = w => {
  const fixed = [{ imp: 9 }, { imp: 12, hound: 3 }, { imp: 13, hound: 4, bat: 5 }, { imp: 14, bat: 6, mage: 4, brute: 1 }, { boss: 1, imp: 10, mage: 2 }];
  if (w <= fixed.length) return fixed[w - 1];
  const d = { imp: 8 + w * 2, hound: 1 + (w * .8 | 0), bat: w * .8 | 0, mage: 1 + (w * .5 | 0), brute: (w - 3) / 2.5 | 0 };
  if (w % 5 === 0) { d.boss = w / 10 | 0 || 1; d.imp = 10; }
  return d;
};
/* الترقيات: rarity 0 عادي، 1 نادر، 2 أسطوري */
AS.UPGRADES = [
  { id: 'dmg', icon: '⚔️', name: 'قوة الهجوم', desc: '+18% ضرر لكل الأسلحة', rarity: 0, max: 8, apply: s => s.dmg += .18 },
  { id: 'move', icon: '👢', name: 'خفة الخطى', desc: '+9% سرعة الحركة', rarity: 0, max: 5, apply: s => s.move += .09 },
  { id: 'hp', icon: '❤️', name: 'دم المحارب', desc: '+30 أقصى صحة، وشفاء 40', rarity: 0, max: 8, apply: (s, h) => { h.maxHp += 30; h.hp = Math.min(h.maxHp, h.hp + 40); } },
  { id: 'aspd', icon: '⚡', name: 'سرعة الهجوم', desc: '+13% سرعة الضرب والرمي', rarity: 0, max: 6, apply: s => s.aspd += .13 },
  { id: 'range', icon: '🌀', name: 'اتساع الضربة', desc: '+13% مدى الأسلحة ونطاق الانفجار', rarity: 0, max: 5, apply: s => s.range += .13 },
  { id: 'forge', icon: '🔨', name: 'صقل السلاح', desc: '+14% ضرر و+5% فرصة ضربة حرجة', rarity: 1, max: 5, apply: s => { s.dmg += .14; s.crit += .05; } },
  { id: 'crit', icon: '🎯', name: 'عين الصياد', desc: '+10% فرصة ضربة حرجة', rarity: 0, max: 5, apply: s => s.crit += .1 },
  { id: 'armor', icon: '🛡️', name: 'درع الجمر', desc: 'تقليل الضرر المتلقى 10%', rarity: 0, max: 5, apply: s => s.armor *= .9 },
  { id: 'magnet', icon: '🧲', name: 'جاذبية الأرواح', desc: '+50% مدى جمع البلورات', rarity: 0, max: 3, apply: s => s.magnet += .5 },
  { id: 'dash', icon: '💨', name: 'اندفاع الظل', desc: 'اندفاع أسرع تعافياً ويحرق ما يمر به', rarity: 1, max: 3, apply: s => { s.dashCd *= .8; s.dashDmg += 30; } },
  { id: 'leech', icon: '🩸', name: 'نصل متعطش', desc: 'استعادة صحة مع كل قتل', rarity: 1, max: 3, apply: s => s.leech += 1.2 },
  { id: 'orbit', icon: '🔥', name: 'شفرات الأرواح', desc: 'قدرة خاصة: شفرات نارية تدور حولك', rarity: 2, max: 4, apply: s => s.orbit++ },
  { id: 'bolt', icon: '🌩️', name: 'سلسلة الصواعق', desc: 'قدرة خاصة: ضرباتك قد تطلق صاعقة تقفز بين الأعداء', rarity: 2, max: 3, apply: s => s.bolt++ },
  { id: 'burst', icon: '💥', name: 'انفجار أعظم', desc: 'قدرة Q: ضرر أكبر وتعافٍ أسرع', rarity: 1, max: 3, apply: s => s.burst++ },
  { id: 'multi', icon: '🏹', name: 'وابل السهام', desc: '+1 سهم مع كل رمية', rarity: 2, max: 3, need: 'bow', apply: s => s.multi++ },
  { id: 'pierce', icon: '📌', name: 'سهام خارقة', desc: 'السهم يخترق عدوين إضافيين', rarity: 1, max: 3, need: 'bow', apply: s => s.pierce += 2 }
];
