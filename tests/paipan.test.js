/* 装卦引擎测试：node tests/paipan.test.js */
const P = require('../paipan.js');
let fail = 0;
function eq(actual, expected, label) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) console.log('  ok  ' + label);
  else { fail++; console.log('FAIL  ' + label + '\n      期望 ' + e + '\n      实际 ' + a); }
}
const L = (yangs, moving = []) =>
  yangs.map((y, i) => ({ yang: !!y, moving: moving.includes(i) }));

console.log('乾为天（甲日）');
let r = P.paipan({ lines: L([1, 1, 1, 1, 1, 1]), dayStem: '甲' });
eq(r.name, '乾为天', '卦名');
eq([r.palace, r.kind], ['乾', '本宫'], '乾宫本宫');
eq([r.shi, r.ying], [6, 3], '世上爻应三爻');
eq(r.lines.map(l => l.stem + l.branch), ['甲子', '甲寅', '甲辰', '壬午', '壬申', '壬戌'], '纳甲子寅辰午申戌');
eq(r.lines.map(l => l.liuqin), ['子孙', '妻财', '父母', '官鬼', '兄弟', '父母'], '六亲');
eq(r.lines.map(l => l.god), ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'], '甲日六神青龙起初爻');
eq(r.changedName, null, '静卦无变卦');
eq(r.missingLiuqin, [], '六亲齐全无伏神');

console.log('庚日六神');
r = P.paipan({ lines: L([1, 1, 1, 1, 1, 1]), dayStem: '庚' });
eq(r.lines.map(l => l.god), ['白虎', '玄武', '青龙', '朱雀', '勾陈', '螣蛇'], '庚日白虎起初爻');
r = P.paipan({ lines: L([0, 0, 0, 0, 0, 0]), dayStem: '己' });
eq(r.lines[0].god, '螣蛇', '己日螣蛇起初爻');
eq([r.name, r.palace, r.shi, r.ying], ['坤为地', '坤', 6, 3], '坤为地');
eq(r.lines.map(l => l.stem + l.branch), ['乙未', '乙巳', '乙卯', '癸丑', '癸亥', '癸酉'], '坤纳甲');
eq(r.lines.map(l => l.liuqin), ['兄弟', '父母', '官鬼', '兄弟', '妻财', '子孙'], '坤六亲（宫土）');

console.log('游魂卦：火地晋（乾宫）');
r = P.paipan({ lines: L([0, 0, 0, 1, 0, 1]), dayStem: '丙' });
eq([r.name, r.palace, r.kind], ['火地晋', '乾', '游魂'], '晋为乾宫游魂');
eq([r.shi, r.ying], [4, 1], '世四爻应初爻');

console.log('归魂卦：火天大有（乾宫）');
r = P.paipan({ lines: L([1, 1, 1, 1, 0, 1]), dayStem: '丙' });
eq([r.name, r.palace, r.kind], ['火天大有', '乾', '归魂'], '大有为乾宫归魂');
eq([r.shi, r.ying], [3, 6], '世三爻应上爻');

console.log('动爻变卦：乾初爻动 → 天风姤');
r = P.paipan({ lines: L([1, 1, 1, 1, 1, 1], [0]), dayStem: '甲' });
eq(r.changedName, '天风姤', '变卦姤');
eq([r.lines[0].liuqin, r.lines[0].branch], ['子孙', '子'], '初爻子水子孙动');
eq([r.lines[0].changed.branch, r.lines[0].changed.element, r.lines[0].changed.liuqin],
   ['丑', '土', '父母'], '变爻丑土父母（按乾宫金）');
eq(r.lines[1].changed, null, '静爻无变爻');

console.log('动爻：水山蹇初爻动 → 水火既济（注：站内旧案例写初、四爻动变既济有误，实变泽火革）');
r = P.paipan({ lines: L([0, 0, 1, 0, 1, 0], [0]), dayStem: '甲', monthBranch: '寅', dayBranch: '午' });
eq([r.name, r.changedName], ['水山蹇', '水火既济'], '蹇变既济');
eq([r.palace, r.kind, r.shi, r.ying], ['兑', '四世', 4, 1], '兑宫四世，世四应初');
eq(r.lines.map(l => l.branch), ['辰', '午', '申', '申', '戌', '子'], '蹇纳甲地支');
eq(r.lines.map(l => l.liuqin), ['父母', '官鬼', '兄弟', '兄弟', '父母', '子孙'], '蹇六亲（宫金）');
eq(r.missingLiuqin, ['妻财'], '妻财不上卦');
eq(r.lines[1].fushen && [r.lines[1].fushen.branch, r.lines[1].fushen.liuqin],
   ['卯', '妻财'], '伏神卯木妻财伏于二爻（兑宫首卦二爻）');
eq(r.lines[1].marks, ['临日辰'], '二爻午临日辰');
eq(r.lines[5].marks, ['日冲'], '上爻子被午日冲');

console.log('伏神：天地否缺子孙');
r = P.paipan({ lines: L([0, 0, 0, 1, 1, 1]), dayStem: '乙' });
eq([r.name, r.palace, r.kind, r.shi], ['天地否', '乾', '三世', 3], '否乾宫三世');
eq(r.missingLiuqin, ['子孙'], '缺子孙');
eq(r.lines[0].fushen && [r.lines[0].fushen.branch, r.lines[0].fushen.liuqin],
   ['子', '子孙'], '子水子孙伏于初爻未土之下');

console.log('全量自检');
const keys = Object.keys(P.HEXAGRAMS);
eq(keys.length, 64, '共64卦');
const palaces = {};
keys.forEach(k => { const h = P.HEXAGRAMS[k]; palaces[h.palace] = (palaces[h.palace] || 0) + 1; });
eq(Object.values(palaces), [8, 8, 8, 8, 8, 8, 8, 8], '每宫8卦');
let bad = 0;
keys.forEach(k => {
  const h = P.HEXAGRAMS[k];
  if (Math.abs(h.shi - h.ying) !== 3) bad++;
  const rr = P.paipan({ lines: L(h.lines), dayStem: '甲' });
  if (rr.name !== h.name || rr.lines.length !== 6) bad++;
  rr.lines.forEach(l => { if (!l.branch || !l.liuqin || !l.god) bad++; });
});
eq(bad, 0, '64卦世应相隔三位且装卦完整');
eq([P.validGanzhi('甲', '子'), P.validGanzhi('甲', '丑'), P.validGanzhi('乙', '丑')],
   [true, false, true], '干支合法性');

console.log(fail ? `\n${fail} 项失败` : '\n全部通过');
process.exit(fail ? 1 : 0);
