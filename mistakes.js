const S = window.LiuyaoStore;
const letters = 'ABCD';
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

function renderStats(list) {
  const box = document.getElementById('stats'); box.replaceChildren();
  const stats = S.statsByChapter(list);
  if (!stats.length) { box.append(el('p', '暂无未掌握错题，继续保持。')); return; }
  const max = stats[0].count;
  stats.forEach(s => {
    const row = el('div', '', 'chapter-stat');
    row.append(el('span', s.chapter));
    const bar = el('span', '', 'bar'); const fill = document.createElement('i');
    fill.style.width = (s.count / max * 100) + '%'; bar.append(fill); row.append(bar);
    row.append(el('span', s.count + ' 题'));
    box.append(row);
  });
}

function render() {
  const list = S.getMistakes();
  renderStats(list);
  const box = document.getElementById('list'); box.replaceChildren();
  if (!list.length) { box.append(el('p', '错题本是空的。去章节练习或每日100题做几道，答错会自动收进来。')); return; }
  list.forEach(m => {
    const card = el('article', '', 'mistake-card' + (m.mastered ? ' mastered' : ''));
    card.append(el('div', `${m.chapter} · ${m.source} · 错过 ${m.count} 次${m.mastered ? ' · 已掌握' : ''}`, 'card-meta'));
    card.append(el('h3', m.title));
    const feedback = el('p', '');
    if (m.options && m.options.length) {
      const opts = el('div', '', 'options');
      m.options.forEach((opt, i) => {
        const b = el('button', letters[i] + '. ' + opt, 'option');
        b.onclick = () => {
          if (m.answerIdx && m.answerIdx.length === 1) {
            const ok = i === m.answerIdx[0];
            b.classList.add(ok ? 'correct' : 'wrong');
            feedback.textContent = ok ? '答对了，可以标记已掌握。' : '还不对，看下面解析再想想。';
            if (!ok) S.addMistake(m);
          } else {
            feedback.textContent = '多选题请对照标准答案自查：' + (m.answerText || '');
          }
        };
        opts.append(b);
      });
      card.append(opts);
    }
    card.append(feedback);
    const detail = document.createElement('details');
    detail.append(el('summary', '查看标准答案与解析'));
    if (m.answerText) detail.append(el('p', '标准答案：' + m.answerText));
    if (m.explain) detail.append(el('p', m.explain));
    if (m.selected && m.selected.length) detail.append(el('p', '上次你的答案：' + m.selected.map(i => letters[i]).join('、')));
    card.append(detail);
    const actions = el('div', '', 'card-actions');
    const toggle = el('button', m.mastered ? '取消已掌握' : '标记已掌握', 'outline-btn');
    toggle.onclick = () => { S.setMastered(S.mistakeKey(m), !m.mastered); render(); };
    const del = el('button', '删除', 'text-btn');
    del.onclick = () => { if (confirm('删除这道错题？')) { S.removeMistake(S.mistakeKey(m)); render(); } };
    actions.append(toggle, del);
    card.append(actions);
    box.append(card);
  });
}
render();
