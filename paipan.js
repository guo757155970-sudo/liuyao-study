/* 玄命一梦 · 六爻装卦引擎（纯逻辑，浏览器与 node 通用）
   输入六爻阴阳（初爻→上爻，阳=1 阴=0）与动爻标记，
   自动定卦名、八宫、世应、纳甲、六亲、六神、变卦、伏神。 */
(function (global) {
  'use strict';

  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCH_ELEMENT = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
    午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
  var GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }; // 我生
  var CONTROLS = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };   // 我克
  var SIX_GODS = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];
  var GOD_START = { 甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 3, 庚: 4, 辛: 4, 壬: 5, 癸: 5 };
  var LINE_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

  /* 八卦：lines 为初→上（阳1阴0）；najia 内/外各三爻干支（初→上） */
  var TRIGRAMS = {
    '111': { name: '乾', element: '金', symbol: '☰',
      inner: [['甲', '子'], ['甲', '寅'], ['甲', '辰']],
      outer: [['壬', '午'], ['壬', '申'], ['壬', '戌']] },
    '110': { name: '兑', element: '金', symbol: '☱',
      inner: [['丁', '巳'], ['丁', '卯'], ['丁', '丑']],
      outer: [['丁', '亥'], ['丁', '酉'], ['丁', '未']] },
    '101': { name: '离', element: '火', symbol: '☲',
      inner: [['己', '卯'], ['己', '丑'], ['己', '亥']],
      outer: [['己', '酉'], ['己', '未'], ['己', '巳']] },
    '100': { name: '震', element: '木', symbol: '☳',
      inner: [['庚', '子'], ['庚', '寅'], ['庚', '辰']],
      outer: [['庚', '午'], ['庚', '申'], ['庚', '戌']] },
    '011': { name: '巽', element: '木', symbol: '☴',
      inner: [['辛', '丑'], ['辛', '亥'], ['辛', '酉']],
      outer: [['辛', '未'], ['辛', '巳'], ['辛', '卯']] },
    '010': { name: '坎', element: '水', symbol: '☵',
      inner: [['戊', '寅'], ['戊', '辰'], ['戊', '午']],
      outer: [['戊', '申'], ['戊', '戌'], ['戊', '子']] },
    '001': { name: '艮', element: '土', symbol: '☶',
      inner: [['丙', '辰'], ['丙', '午'], ['丙', '申']],
      outer: [['丙', '戌'], ['丙', '子'], ['丙', '寅']] },
    '000': { name: '坤', element: '土', symbol: '☷',
      inner: [['乙', '未'], ['乙', '巳'], ['乙', '卯']],
      outer: [['癸', '丑'], ['癸', '亥'], ['癸', '酉']] }
  };

  /* 六十四卦名：NAMES[上卦][下卦] */
  var NAMES = {
    乾: { 乾: '乾为天', 兑: '天泽履', 离: '天火同人', 震: '天雷无妄', 巽: '天风姤', 坎: '天水讼', 艮: '天山遁', 坤: '天地否' },
    兑: { 乾: '泽天夬', 兑: '兑为泽', 离: '泽火革', 震: '泽雷随', 巽: '泽风大过', 坎: '泽水困', 艮: '泽山咸', 坤: '泽地萃' },
    离: { 乾: '火天大有', 兑: '火泽睽', 离: '离为火', 震: '火雷噬嗑', 巽: '火风鼎', 坎: '火水未济', 艮: '火山旅', 坤: '火地晋' },
    震: { 乾: '雷天大壮', 兑: '雷泽归妹', 离: '雷火丰', 震: '震为雷', 巽: '雷风恒', 坎: '雷水解', 艮: '雷山小过', 坤: '雷地豫' },
    巽: { 乾: '风天小畜', 兑: '风泽中孚', 离: '风火家人', 震: '风雷益', 巽: '巽为风', 坎: '风水涣', 艮: '风山渐', 坤: '风地观' },
    坎: { 乾: '水天需', 兑: '水泽节', 离: '水火既济', 震: '水雷屯', 巽: '水风井', 坎: '坎为水', 艮: '水山蹇', 坤: '水地比' },
    艮: { 乾: '山天大畜', 兑: '山泽损', 离: '山火贲', 震: '山雷颐', 巽: '山风蛊', 坎: '山水蒙', 艮: '艮为山', 坤: '山地剥' },
    坤: { 乾: '地天泰', 兑: '地泽临', 离: '地火明夷', 震: '地雷复', 巽: '地风升', 坎: '地水师', 艮: '地山谦', 坤: '坤为地' }
  };

  /* 八宫推演：相对本宫卦的变爻位（初爻为 0）与世爻位（1-6） */
  var PALACE_STEPS = [
    { flips: [], shi: 6, kind: '本宫' },
    { flips: [0], shi: 1, kind: '一世' },
    { flips: [0, 1], shi: 2, kind: '二世' },
    { flips: [0, 1, 2], shi: 3, kind: '三世' },
    { flips: [0, 1, 2, 3], shi: 4, kind: '四世' },
    { flips: [0, 1, 2, 3, 4], shi: 5, kind: '五世' },
    { flips: [0, 1, 2, 4], shi: 4, kind: '游魂' },
    { flips: [4], shi: 3, kind: '归魂' }
  ];

  function trigramOf(lines3) { return TRIGRAMS[lines3.join('')]; }

  /* 预生成 64 卦索引：key=六爻阴阳串（初→上） */
  var HEXAGRAMS = {};
  Object.keys(TRIGRAMS).forEach(function (key) {
    var palace = TRIGRAMS[key];
    var pure = (key + key).split('').map(Number); // 本宫首卦六爻
    PALACE_STEPS.forEach(function (step) {
      var lines = pure.slice();
      step.flips.forEach(function (i) { lines[i] = lines[i] ? 0 : 1; });
      var lower = trigramOf(lines.slice(0, 3));
      var upper = trigramOf(lines.slice(3, 6));
      HEXAGRAMS[lines.join('')] = {
        lines: lines,
        name: NAMES[upper.name][lower.name],
        lower: lower, upper: upper,
        palace: palace.name, palaceElement: palace.element,
        kind: step.kind,
        shi: step.shi,                       // 世爻位 1-6
        ying: ((step.shi + 2) % 6) + 1       // 应爻位
      };
    });
  });

  function liuqin(palaceElement, branch) {
    var e = BRANCH_ELEMENT[branch];
    if (e === palaceElement) return '兄弟';
    if (GENERATES[e] === palaceElement) return '父母';   // 生我
    if (GENERATES[palaceElement] === e) return '子孙';   // 我生
    if (CONTROLS[e] === palaceElement) return '官鬼';    // 克我
    return '妻财';                                        // 我克
  }

  /* 一卦六爻纳甲：返回 [{stem,branch,element,liuqin}×6]（初→上），六亲按宫五行 */
  function najia(hex, palaceElement) {
    var pairs = hex.lower.inner.concat(hex.upper.outer);
    return pairs.map(function (p) {
      return { stem: p[0], branch: p[1], element: BRANCH_ELEMENT[p[1]],
               liuqin: liuqin(palaceElement, p[1]) };
    });
  }

  function clash(a, b) { // 地支相冲
    return Math.abs(BRANCHES.indexOf(a) - BRANCHES.indexOf(b)) === 6;
  }
  function validGanzhi(stem, branch) { // 干支阴阳同性才合法
    return STEMS.indexOf(stem) % 2 === BRANCHES.indexOf(branch) % 2;
  }

  /**
   * 装卦
   * input: { lines:[{yang:bool,moving:bool}×6 初→上], dayStem:'甲', monthBranch:'寅', dayBranch:'午' }
   */
  function paipan(input) {
    var src = input.lines;
    var yangs = src.map(function (l) { return l.yang ? 1 : 0; });
    var hex = HEXAGRAMS[yangs.join('')];
    var movingIdx = [];
    src.forEach(function (l, i) { if (l.moving) movingIdx.push(i); });

    var changed = null, changedNajia = null, cl = null;
    if (movingIdx.length) {
      cl = yangs.slice();
      movingIdx.forEach(function (i) { cl[i] = cl[i] ? 0 : 1; });
      changed = HEXAGRAMS[cl.join('')];
      changedNajia = najia(changed, hex.palaceElement); // 变爻六亲仍按本宫
    }

    var base = najia(hex, hex.palaceElement);
    var godStart = GOD_START[input.dayStem];
    var lines = base.map(function (n, i) {
      var marks = [];
      if (input.monthBranch) {
        if (n.branch === input.monthBranch) marks.push('临月建');
        else if (clash(n.branch, input.monthBranch)) marks.push('月破');
      }
      if (input.dayBranch) {
        if (n.branch === input.dayBranch) marks.push('临日辰');
        else if (clash(n.branch, input.dayBranch)) marks.push('日冲');
      }
      return {
        pos: i + 1, posName: LINE_NAMES[i],
        yang: !!yangs[i], moving: movingIdx.indexOf(i) !== -1,
        stem: n.stem, branch: n.branch, element: n.element, liuqin: n.liuqin,
        god: godStart === undefined ? '' : SIX_GODS[(godStart + i) % 6],
        shi: hex.shi === i + 1, ying: hex.ying === i + 1,
        marks: marks,
        changed: (changedNajia && movingIdx.indexOf(i) !== -1) ? {
          yang: !yangs[i], stem: changedNajia[i].stem, branch: changedNajia[i].branch,
          element: changedNajia[i].element, liuqin: changedNajia[i].liuqin
        } : null,
        fushen: null
      };
    });

    /* 伏神：本卦缺失的六亲，到本宫首卦寻之，伏于对应飞爻之下 */
    var present = {};
    lines.forEach(function (l) { present[l.liuqin] = true; });
    var pureKey = Object.keys(TRIGRAMS).filter(function (k) {
      return TRIGRAMS[k].name === hex.palace;
    })[0];
    var pureHex = HEXAGRAMS[pureKey + pureKey];
    var pureNajia = najia(pureHex, hex.palaceElement);
    var missing = ['父母', '兄弟', '子孙', '妻财', '官鬼'].filter(function (q) {
      return !present[q];
    });
    missing.forEach(function (q) {
      pureNajia.forEach(function (n, i) {
        if (n.liuqin === q && !lines[i].fushen) {
          lines[i].fushen = { stem: n.stem, branch: n.branch,
            element: n.element, liuqin: n.liuqin };
        }
      });
    });

    return {
      name: hex.name, palace: hex.palace, palaceElement: hex.palaceElement,
      kind: hex.kind, lower: hex.lower.name, upper: hex.upper.name,
      shi: hex.shi, ying: hex.ying,
      changedName: changed ? changed.name : null,
      changed: changed ? {
        name: changed.name, palace: changed.palace, palaceElement: changed.palaceElement,
        kind: changed.kind, shi: changed.shi, ying: changed.ying,
        lines: changedNajia.map(function (n, i) {
          return { pos: i + 1, posName: LINE_NAMES[i], yang: !!cl[i],
            moving: movingIdx.indexOf(i) !== -1,
            stem: n.stem, branch: n.branch, element: n.element, liuqin: n.liuqin,
            shi: changed.shi === i + 1, ying: changed.ying === i + 1 };
        })
      } : null,
      movingCount: movingIdx.length,
      missingLiuqin: missing,
      lines: lines
    };
  }

  var api = {
    STEMS: STEMS, BRANCHES: BRANCHES, BRANCH_ELEMENT: BRANCH_ELEMENT,
    SIX_GODS: SIX_GODS, LINE_NAMES: LINE_NAMES,
    HEXAGRAMS: HEXAGRAMS, paipan: paipan, liuqin: liuqin,
    clash: clash, validGanzhi: validGanzhi
  };
  global.LiuyaoPaipan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
