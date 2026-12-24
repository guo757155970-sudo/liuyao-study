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
  wrap.append(el('i'), el('i'));
  if (moving) wrap.append(el('b', yang ? '○' : '✕', 'yao-mark'));
  return wrap;
}

/* 渲染卦盘。editable 时爻线可点切换阴阳、动按钮可点 */
function renderBoard(container, input, editable, yongshen) {
  const r = P.paipan(input);
  container.replaceChildren();
  const head = el('div', '', 'board-head');
  head.append(
    el('strong', r.name + (r.changedName ? ' → ' + r.changedName : '（静卦）')),
    el('span', `${r.palace}宫${r.palaceElement} · ${r.kind} · 世${P.LINE_NAMES[r.shi - 1]} 应${P.LINE_NAMES[r.ying - 1]}` +
      (input.monthBranch ? ` · 月建${input.monthBranch}` : '') +
      (input.dayStem ? ` · 日辰${input.dayStem}${input.dayBranch || ''}` : ''), 'board-sub'));
  container.append(head);

  const table = el('div', '', 'board');
  const cols = ['六神', '六亲 · 纳甲', '爻', '世应', '变爻', '伏神'];
  const headerRow = el('div', '', 'board-row board-cols');
  cols.forEach(c => headerRow.append(el('span', c)));
  if (editable) headerRow.append(el('span', '动爻'));
  table.append(headerRow);

  [...r.lines].reverse().forEach(l => {           // 上爻在上
    const row = el('div', '', 'board-row' + (yongshen && l.liuqin === yongshen ? ' is-yongshen' : ''));
    row.append(el('span', l.god, 'god'));
    row.append(el('span', `${l.liuqin} ${l.stem}${l.branch}${l.element}`, 'najia'));
    const yaoCell = el(editable ? 'button' : 'span', '', 'yao-cell');
    if (editable) {
      yaoCell.type = 'button';
      yaoCell.title = `${l.posName}：点按切换阴阳`;
      yaoCell.setAttribute('aria-label', `${l.posName} ${l.yang ? '阳爻' : '阴爻'}，点按切换`);
      yaoCell.onclick = () => { lines[l.pos - 1].yang = !lines[l.pos - 1].yang; renderEditor(); };
    }
    yaoCell.append(yaoLine(l.yang, l.moving), el('small', l.posName, 'pos-name'));
    row.append(yaoCell);
    row.append(el('span', l.shi ? '世' : l.ying ? '应' : '', 'shi-ying' + (l.shi ? ' shi' : '')));
    row.append(el('span', l.changed
      ? `${l.changed.liuqin} ${l.changed.stem}${l.changed.branch}${l.changed.element}` : '—', 'changed'));
    row.append(el('span', l.fushen
      ? `${l.fushen.liuqin} ${l.fushen.stem}${l.fushen.branch}${l.fushen.element}` : '', 'fushen'));
    if (editable) {
      const btn = el('button', l.moving ? '动 ●' : '动', 'moving-btn' + (l.moving ? ' on' : ''));
      btn.type = 'button';
      btn.setAttribute('aria-label', `${l.posName}${l.moving ? '取消动爻' : '标记动爻'}`);
      btn.onclick = () => { lines[l.pos - 1].moving = !lines[l.pos - 1].moving; renderEditor(); };
      row.append(btn);
    }
    if (l.marks.length) row.append(el('span', l.marks.join(' '), 'marks'));
    table.append(row);
  });
  container.append(table);
  if (r.missingLiuqin.length) {
    container.append(el('p', `六亲缺${r.missingLiuqin.join('、')}，伏神见右列（伏于飞爻之下）。`, 'hint'));
  }
  return r;
}

function renderEditor() {
  const input = currentInput();
  const ok = P.validGanzhi(input.dayStem, input.dayBranch);
  $('ganzhiHint').textContent = ok ? '' :
    `提醒：${input.dayStem}${input.dayBranch} 不是合法干支组合（干支阴阳须同性），请核对日辰。`;
  renderBoard($('editor'), input, true, $('yongshen').value);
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
