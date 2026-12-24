const byId = id => document.getElementById(id);
const show = id => ['setup','exam','result','records'].forEach(k => { byId(k).hidden = k !== id; });
let paper = [], responses = [], index = 0, student = '';
const letters = 'ABCD';
byId('bankInfo').textContent = `已导入 ${importedBank.length} 题，涵盖四个基础章节。当前原卷选择题均为单选。`;
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function render() {
  const q = paper[index];
  byId('position').textContent = `第 ${index+1} / ${paper.length} 题`;
  byId('progress').textContent = `已答 ${responses.filter(x => x.length).length} 题`;
  byId('bar').style.width = `${(index+1)/paper.length*100}%`;
  byId('chapter').textContent = q.chapter + ' · ' + q.type;
  byId('question').textContent = q.title;
  byId('hint').textContent = q.type === '多选题' ? '选择所有正确选项。' : '请选择一个答案。';
  const choices = byId('choices');
  choices.replaceChildren();
  q.options.forEach((option, i) => {
    const button = document.createElement('button');
    button.className = 'option' + (responses[index].includes(i) ? ' selected' : '');
    button.textContent = letters[i] + '. ' + option;
    button.onclick = () => {
      if (q.type === '多选题') responses[index] = responses[index].includes(i) ? responses[index].filter(x => x !== i) : [...responses[index], i];
      else responses[index] = [i];
      render();
    };
    choices.append(button);
  });
  byId('prev').disabled = index === 0;
  byId('next').disabled = index === paper.length - 1;
}
byId('start').onclick = () => {
  student = byId('student').value.trim();
  if (!student) { byId('student').focus(); return; }
  paper = shuffle(importedBank).slice(0,100);
  responses = paper.map(() => []);
  index = 0; show('exam'); render();
};
byId('prev').onclick = () => { if (index > 0) { index--; render(); } };
byId('next').onclick = () => { if (index < paper.length-1) { index++; render(); } };
function correct(q, selected) {
  return q.answer.length === selected.length && q.answer.every(x => selected.includes(x));
}
function readRecords() {
  try { return JSON.parse(localStorage.getItem('liuyaoRecords') || '[]'); } catch { return []; }
}
function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function review(container, items) {
  items.forEach(item => {
    const detail = document.createElement('details');
    detail.className = 'review';
    detail.append(element('summary', `${item.ok ? '正确' : '错误'} · ${item.chapter} · ${item.title}`));
    detail.append(element('p', '选项：' + item.options.map((v,i) => letters[i]+'. '+v).join('；')));
    detail.append(element('p', '你的答案：' + (item.selected.map(i => letters[i]).join('、') || '未答')));
    detail.append(element('p', '标准答案：' + item.answer.map(i => letters[i]).join('、')));
    container.append(detail);
  });
}
function backButton(container) {
  const b = element('button','返回练习首页');
  b.className = 'outline-btn'; b.onclick = () => show('setup'); container.append(b);
}
byId('finish').onclick = () => {
  if (responses.some(x => !x.length) && !confirm('还有未答题，确定交卷？')) return;
  const items = paper.map((q,i) => ({...q, selected:responses[i], ok:correct(q,responses[i])}));
  const record = {student, date:new Date().toLocaleString(), score:items.filter(x => x.ok).length, items};
  if (window.LiuyaoStore) items.filter(x => !x.ok && x.selected.length).forEach(x =>
    LiuyaoStore.addMistake({source:'每日100题', chapter:x.chapter, title:x.title,
      options:x.options, answerIdx:x.answer,
      answerText:x.answer.map(i => letters[i] + '. ' + x.options[i]).join('、'),
      selected:x.selected}));
  const records = readRecords(); records.unshift(record);
  try { localStorage.setItem('liuyaoRecords',JSON.stringify(records)); } catch { alert('本机存储不可用，本次结果仅在当前页面显示。'); }
  const result = byId('result'); result.replaceChildren();
  result.append(element('h2', `本次得分 ${record.score} / ${paper.length}`));
  result.append(element('p','展开每道题查看你的答案和标准答案。'));
  backButton(result); review(result,items); show('result');
};
byId('recordsBtn').onclick = () => {
  const box = byId('records'); box.replaceChildren(element('h2','本机练习记录'));
  backButton(box);
  const exportButton = element('button','导出本机记录');
  exportButton.className = 'outline-btn';
  exportButton.onclick = () => {
    const blob = new Blob([JSON.stringify(readRecords(),null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = '练习记录.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  };
  box.append(exportButton);
  const records = readRecords();
  if (!records.length) box.append(element('p','暂无练习记录。'));
  records.forEach(record => {
    const detail = document.createElement('details'); detail.className = 'review';
    detail.append(element('summary', `${record.student} · ${record.date} · ${record.score} 分`));
    review(detail,record.items); box.append(detail);
  });
  show('records');
};
