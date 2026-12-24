const S = window.LiuyaoStore;
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const RESULT = { pending: '待反馈', hit: '应验', partial: '部分应验', miss: '不应验' };

function renderStats(list) {
  const st = S.caseStats(list);
  const box = document.getElementById('stats'); box.replaceChildren();
  [['卦例总数', st.total], ['已反馈', st.judged], ['待反馈', st.pending],
   ['准确率', st.accuracy === null ? '—' : st.accuracy + '%']].forEach(([label, value]) => {
    const card = el('div', '', 'stat-card');
    card.append(el('b', String(value)), el('span', label));
    box.append(card);
  });
}

function render() {
  const list = S.getCases();
  renderStats(list);
  const box = document.getElementById('list'); box.replaceChildren();
  if (!list.length) { box.append(el('p', '还没有卦例，从上面记第一卦开始。')); return; }
  list.forEach(c => {
    const card = el('article', '', 'case-card');
    const meta = el('div', '', 'card-meta');
    const tag = el('span', RESULT[c.result] || '待反馈', 'tag ' + c.result);
    meta.append(tag, document.createTextNode(
      [c.time, c.bengua && ('本卦 ' + c.bengua), c.biangua && ('变卦 ' + c.biangua),
       c.yongshen && ('用神 ' + c.yongshen)].filter(Boolean).join(' · ')));
    card.append(meta, el('h3', c.question), el('p', '判断：' + c.judgment));
    if (c.feedback) card.append(el('p', '反馈：' + c.feedback));

    const form = el('div', '', 'form-grid');
    const select = document.createElement('select');
    Object.keys(RESULT).forEach(k => {
      const o = el('option', RESULT[k]); o.value = k; o.selected = c.result === k; select.append(o);
    });
    const fb = document.createElement('input'); fb.type = 'text';
    fb.placeholder = '实际结果如何'; fb.value = c.feedback || '';
    const save = el('button', '保存反馈', 'outline-btn');
    save.onclick = () => { S.updateCase(c.id, { result: select.value, feedback: fb.value.trim() }); render(); };
    const del = el('button', '删除', 'text-btn');
    del.onclick = () => { if (confirm('删除这条卦例？')) { S.removeCase(c.id); render(); } };
    form.append(select, fb);
    const actions = el('div', '', 'card-actions'); actions.append(save, del);
    card.append(form, actions);
    box.append(card);
  });
}

document.getElementById('caseForm').addEventListener('submit', e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  S.addCase(data);
  e.target.reset();
  render();
});
render();
