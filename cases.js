/* 卦例复盘：正规卦盘录入与展示（装卦逻辑见 paipan.js） */
const S = window.LiuyaoStore;
const P = window.LiuyaoPaipan;
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const RESULT = { pending: '待反馈', hit: '应验', partial: '部分应验', miss: '不应验' };

/* ---------- 编辑器状态：初爻→上爻 ---------- */
let lines = Array.from({ length: 6 }, () => ({ yang: true, moving: false }));
let editingId = null;

const $ = id => document.getElementById(id);
function fillSelect(id, options, value) {
  const sel = $(id); sel.replaceChildren();
  options.forEach(o => { const op = el('option', o); op.value = o; sel.append(op); });
  if (value) sel.value = value;
}
fillSelect('monthBranch', P.BRANCHES, '寅');
fillSelect('dayStem', P.STEMS, '甲');
fillSelect('dayBranch', P.BRANCHES, '子');

function currentInput() {
  return {
    lines: lines.map(l => ({ yang: l.yang, moving: l.moving })),
    monthBranch: $('monthBranch').value,
    dayStem: $('dayStem').value,
    dayBranch: $('dayBranch').value
  };
}

function yaoLine(yang, moving) {
  const wrap = el('span', '', 'yao' + (yang ? ' yang' : ' yin') + (moving ? ' moving' : ''));
  const gap = el('span', '', 'gap');
  const mark = el('b', yang ? '○' : '✕', 'yao-mark');
  wrap.append(el('i'), gap, el('i'), mark);
  wrap._mark = mark;
  return wrap;
}
const najiaText = x => x ? `${x.liuqin}${x.stem}${x.branch}${x.element}` : '';

/* 双盘：本卦 | 变卦 并排，静卦变卦区占位同宽，整盘尺寸恒定。
   本卦列：六神+标签 | 六亲纳甲(伏神小字) | 爻 | 世应 | 动按钮(编辑时)
   变卦列：六亲纳甲 | 爻 | 世应（六神同本卦不重复） */
function buildBenRow(editable) {
  const row = el('div', '', 'board-row ben-row');
  const godCell = el('span', '', 'cell');
  const god = el('span', '', 'god'), marks = el('span', '', 'sub marks');
  godCell.append(god, marks);
  const najiaCell = el('span', '', 'cell');
  const najia = el('span', '', 'najia'), fushenInline = el('span', '', 'sub fushen-inline');
  najiaCell.append(najia, fushenInline);
  const yaoCell = el(editable ? 'button' : 'span', '', 'yao-cell');
  if (editable) yaoCell.type = 'button';
  const yao = yaoLine(true, false); yaoCell.append(yao);
  const syCell = el('span', '', 'cell shi-ying');
  const sy = el('span', '', 'sy'), pos = el('span', '', 'pos');
  syCell.append(sy, pos);
  row.append(godCell, najiaCell, yaoCell, syCell);
  const refs = { row, god, marks, najia, fushenInline, yaoCell, yao, sy, pos, btn: null };
  if (editable) {
    const btn = el('button', '动', 'moving-btn'); btn.type = 'button';
    refs.btn = btn; row.append(btn);
  }
  return refs;
}
function buildBianRow() {
  const row = el('div', '', 'board-row bian-row');
  const najiaCell = el('span', '', 'cell');
  const najia = el('span', '', 'najia changed');
  najiaCell.append(najia);
  const yaoCell = el('span', '', 'yao-cell');
  const yao = yaoLine(true, false); yaoCell.append(yao);
  const syCell = el('span', '', 'cell shi-ying');
  const sy = el('span', '', 'sy'), pos = el('span', '', 'pos');
  syCell.append(sy, pos);
  row.append(najiaCell, yaoCell, syCell);
  return { row, najia, yao, sy, pos };
}
function fillBenRow(refs, l, yongshen) {
  refs.row.className = 'board-row ben-row' + (yongshen && l.liuqin === yongshen ? ' is-yongshen' : '')
    + (l.moving ? ' is-moving' : '');
  refs.god.textContent = l.god;
  refs.marks.textContent = l.marks.join(' ');
  refs.najia.textContent = najiaText(l);
  refs.fushenInline.textContent = l.fushen ? '伏' + najiaText(l.fushen) : '';
  refs.yao.className = 'yao' + (l.yang ? ' yang' : ' yin') + (l.moving ? ' moving' : '');
  refs.yao._mark.textContent = l.yang ? '○' : '✕';
  if (refs.yaoCell.tagName === 'BUTTON') {
    refs.yaoCell.title = `${l.posName}：点按切换阴阳`;
    refs.yaoCell.setAttribute('aria-label', `${l.posName} ${l.yang ? '阳爻' : '阴爻'}，点按切换`);
  }
  refs.sy.textContent = l.shi ? '世' : l.ying ? '应' : '';
  refs.sy.className = 'sy' + (l.shi ? ' shi' : '');
  refs.pos.textContent = l.posName;
  if (refs.btn) {
    refs.btn.className = 'moving-btn' + (l.moving ? ' on' : '');
    refs.btn.setAttribute('aria-pressed', String(l.moving));
    refs.btn.setAttribute('aria-label', `${l.posName}${l.moving ? '取消动爻' : '标记动爻'}`);
  }
}
function fillBianRow(refs, l) {  // l 为 null 时静卦占位
  refs.row.className = 'board-row bian-row' + (l && l.moving ? ' is-moving' : '');
  refs.najia.textContent = l ? najiaText(l) : '—';
  refs.yao.className = 'yao' + (l ? (l.yang ? ' yang' : ' yin') : ' yin placeholder');
  refs.yao._mark.textContent = '';
  refs.sy.textContent = l ? (l.shi ? '世' : l.ying ? '应' : '') : '';
  refs.sy.className = 'sy' + (l && l.shi ? ' shi' : '');
  refs.pos.textContent = l ? l.posName : '';
}
function boardHead(r, input) {
  const head = el('div', '', 'board-head');
  const strong = el('strong'), sub = el('span', '', 'board-sub');
  head.append(strong, sub);
  fillHead(strong, sub, r, input);
  return { head, strong, sub };
}
function fillHead(strong, sub, r, input) {
  strong.textContent = r.name + (r.changedName ? ' → ' + r.changedName : '（静卦）');
  sub.textContent = `${r.palace}宫${r.palaceElement} · ${r.kind} · 世${P.LINE_NAMES[r.shi - 1]} 应${P.LINE_NAMES[r.ying - 1]}` +
    (input.monthBranch ? ` · 月建${input.monthBranch}` : '') +
    (input.dayStem ? ` · 日辰${input.dayStem}${input.dayBranch || ''}` : '');
}
/* 建双盘 DOM（只建一次，原地更新保留动画） */
function buildDual(editable) {
  const wrap = el('div', '', 'dual-board');
  const benBox = el('div', '', 'board ben-board');
  const bianBox = el('div', '', 'board bian-board');
  const benTitle = el('div', '', 'board-title'), bianTitle = el('div', '', 'board-title');
  benBox.append(benTitle);
  bianBox.append(bianTitle);
  const benRows = {}, bianRows = {};
  for (let pos = 6; pos >= 1; pos--) {
    const b = buildBenRow(editable); benRows[pos] = b; benBox.append(b.row);
    const c = buildBianRow(); bianRows[pos] = c; bianBox.append(c.row);
  }
  wrap.append(benBox, bianBox);
  return { wrap, benTitle, bianTitle, benRows, bianRows };
}
function fillDual(d, r, yongshen) {
  d.benTitle.textContent = `本卦 ${r.name}（${r.palace}宫${r.kind}）`;
  d.bianTitle.textContent = r.changed
    ? `变卦 ${r.changed.name}（${r.changed.palace}宫${r.changed.kind}）`
    : '变卦（静卦，无变卦）';
  r.lines.forEach(l => fillBenRow(d.benRows[l.pos], l, yongshen));
  for (let pos = 1; pos <= 6; pos++)
    fillBianRow(d.bianRows[pos], r.changed ? r.changed.lines[pos - 1] : null);
}
/* 列表里的静态双盘 */
function renderBoard(container, input, editable, yongshen) {
  const r = P.paipan(input);
  container.replaceChildren();
  container.append(boardHead(r, input).head);
  const d = buildDual(editable);
  fillDual(d, r, yongshen);
  container.append(d.wrap);
  if (r.missingLiuqin.length) {
    container.append(el('p', `六亲缺${r.missingLiuqin.join('、')}，伏神见本卦纳甲下方（伏于飞爻之下）。`, 'hint'));
  }
  return r;
}
/* 编辑器：DOM 只建一次，切换阴阳/动爻原地更新，保留过渡动画 */
let editorRefs = null;
function buildEditor() {
  const box = $('editor');
  box.replaceChildren();
  const head = el('div', '', 'board-head');
  const strong = el('strong'), sub = el('span', '', 'board-sub');
  head.append(strong, sub);
  const d = buildDual(true);
  for (let pos = 6; pos >= 1; pos--) {
    const refs = d.benRows[pos];
    refs.yaoCell.onclick = () => { lines[pos - 1].yang = !lines[pos - 1].yang; renderEditor(); };
    refs.btn.onclick = () => { lines[pos - 1].moving = !lines[pos - 1].moving; renderEditor(); };
  }
  const hint = el('p', '', 'hint');
  box.append(head, d.wrap, hint);
  editorRefs = { strong, sub, dual: d, hint };
}
function renderEditor() {
  const input = currentInput();
  const ok = P.validGanzhi(input.dayStem, input.dayBranch);
  $('ganzhiHint').textContent = ok ? '' :
    `提醒：${input.dayStem}${input.dayBranch} 不是合法干支组合（干支阴阳须同性），请核对日辰。`;
  if (!editorRefs) buildEditor();
  const r = P.paipan(input);
  fillHead(editorRefs.strong, editorRefs.sub, r, input);
  fillDual(editorRefs.dual, r, $('yongshen').value);
  editorRefs.hint.textContent = r.missingLiuqin.length
    ? `六亲缺${r.missingLiuqin.join('、')}，伏神见本卦纳甲下方（伏于飞爻之下）。` : '';
}
['monthBranch', 'dayStem', 'dayBranch', 'yongshen'].forEach(id =>
  $(id).addEventListener('change', renderEditor));

$('clearMoving').onclick = () => { lines.forEach(l => l.moving = false); renderEditor(); };
$('resetLines').onclick = () => {
  lines = Array.from({ length: 6 }, () => ({ yang: true, moving: false })); renderEditor();
};
$('coinBtn').onclick = () => {  // 三枚铜钱：正面=阳面记3，背面记2；6老阴动 7少阳 8少阴 9老阳动
  lines = Array.from({ length: 6 }, () => {
    const sum = [0, 0, 0].reduce(a => a + (Math.random() < 0.5 ? 3 : 2), 0);
    return { yang: sum === 7 || sum === 9, moving: sum === 6 || sum === 9 };
  });
  renderEditor();
};

/* ---------- 统计与列表 ---------- */
function renderStats(list) {
  const st = S.caseStats(list);
  const box = $('stats'); box.replaceChildren();
  [['卦例总数', st.total], ['已反馈', st.judged], ['待反馈', st.pending],
   ['准确率', st.accuracy === null ? '—' : st.accuracy + '%']].forEach(([label, value]) => {
    const card = el('div', '', 'stat-card');
    card.append(el('b', String(value)), el('span', label));
    box.append(card);
  });
}

function caseInput(c) {
  if (!Array.isArray(c.lines) || c.lines.length !== 6) return null; // 旧记录无卦盘
  return { lines: c.lines, monthBranch: c.monthBranch, dayStem: c.dayStem, dayBranch: c.dayBranch };
}

function render() {
  const list = S.getCases();
  renderStats(list);
  const box = $('list'); box.replaceChildren();
  if (!list.length) { box.append(el('p', '还没有卦例，从上面起第一卦开始。')); return; }
  list.forEach(c => {
    const card = el('article', '', 'case-card');
    const meta = el('div', '', 'card-meta');
    const input = caseInput(c);
    let summary;
    if (input) {
      const r = P.paipan(input);
      summary = [c.monthBranch && ('月建' + c.monthBranch),
        c.dayStem && ('日辰' + c.dayStem + (c.dayBranch || '')),
        r.name + (r.changedName ? ' → ' + r.changedName : '（静卦）'),
        c.yongshen && ('用神 ' + c.yongshen)].filter(Boolean).join(' · ');
    } else {  // 旧版表单记录，原样保留展示
      summary = [c.time, c.bengua && ('本卦 ' + c.bengua), c.biangua && ('变卦 ' + c.biangua),
        c.yongshen && ('用神 ' + c.yongshen)].filter(Boolean).join(' · ');
    }
    meta.append(el('span', RESULT[c.result] || '待反馈', 'tag ' + c.result),
      document.createTextNode(summary));
    card.append(meta, el('h3', c.question));
    if (input) {
      const boardBox = el('div', '', 'board-box');
      renderBoard(boardBox, input, false, c.yongshen);
      card.append(boardBox);
    }
    card.append(el('p', '判断：' + c.judgment));
    if (c.feedback) card.append(el('p', '反馈：' + c.feedback));

    const form = el('div', '', 'form-grid');
    const select = document.createElement('select');
    Object.keys(RESULT).forEach(k => {
      const o = el('option', RESULT[k]); o.value = k; o.selected = c.result === k; select.append(o);
    });
    const fb = document.createElement('input'); fb.type = 'text';
    fb.placeholder = '实际结果如何'; fb.value = c.feedback || '';
    form.append(select, fb);
    const save = el('button', '保存反馈', 'outline-btn');
    save.onclick = () => { S.updateCase(c.id, { result: select.value, feedback: fb.value.trim() }); render(); };
    const actions = el('div', '', 'card-actions'); actions.append(save);
    if (input) {
      const edit = el('button', '载入编辑', 'text-btn');
      edit.onclick = () => loadCase(c);
      actions.append(edit);
    }
    const del = el('button', '删除', 'text-btn');
    del.onclick = () => { if (confirm('删除这条卦例？')) { S.removeCase(c.id); render(); } };
    actions.append(del);
    card.append(form, actions);
    box.append(card);
  });
}

function loadCase(c) {
  editingId = c.id;
  lines = c.lines.map(l => ({ yang: !!l.yang, moving: !!l.moving }));
  const form = $('caseForm');
  form.question.value = c.question || '';
  form.judgment.value = c.judgment || '';
  if (c.monthBranch) $('monthBranch').value = c.monthBranch;
  if (c.dayStem) $('dayStem').value = c.dayStem;
  if (c.dayBranch) $('dayBranch').value = c.dayBranch;
  $('yongshen').value = c.yongshen || '';
  $('formTitle').textContent = '编辑卦例';
  $('submitBtn').textContent = '保存修改';
  $('cancelEdit').hidden = false;
  renderEditor();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function exitEdit() {
  editingId = null;
  $('caseForm').reset();
  $('monthBranch').value = '寅'; $('dayStem').value = '甲'; $('dayBranch').value = '子';
  $('formTitle').textContent = '起一卦';
  $('submitBtn').textContent = '保存卦例';
  $('cancelEdit').hidden = true;
  lines = Array.from({ length: 6 }, () => ({ yang: true, moving: false }));
  renderEditor();
}
$('cancelEdit').onclick = exitEdit;

$('caseForm').addEventListener('submit', e => {
  e.preventDefault();
  const input = currentInput();
  const r = P.paipan(input);
  const data = {
    question: e.target.question.value.trim(),
    judgment: e.target.judgment.value.trim(),
    yongshen: $('yongshen').value,
    monthBranch: input.monthBranch, dayStem: input.dayStem, dayBranch: input.dayBranch,
    lines: input.lines,
    bengua: r.name, biangua: r.changedName || '',   // 兼容旧字段
    time: `月建${input.monthBranch} 日辰${input.dayStem}${input.dayBranch}`
  };
  if (editingId) { S.updateCase(editingId, data); exitEdit(); }
  else { S.addCase(data); e.target.question.value = ''; e.target.judgment.value = ''; }
  render();
});

renderEditor();
render();
