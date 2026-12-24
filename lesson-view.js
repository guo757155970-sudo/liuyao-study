const chapters = [lesson0,lesson1,lesson2,lesson3,lesson4,lesson5,lesson6];
const params = new URLSearchParams(location.search);
const requested = Number(params.get('chapter') || 0);
const chapterIndex = Number.isInteger(requested) && requested >= 0 && requested < chapters.length ? requested : 0;
const chapter = chapters[chapterIndex];
const el = id => document.getElementById(id);
const entries = [];
if (chapterIndex < 4) {
  importedBank.filter(q => q.chapter === chapter.chapter).forEach(q => entries.push({
    question:q.title, options:q.options, answerIdx:q.answer,
    answer:q.answer.map(i => 'ABCD'[i]).join('、') + '. ' + q.answer.map(i => q.options[i]).join('、'),
    label:'选择题'
  }));
  judgments[chapterIndex].questions.forEach(q => entries.push({
    ...q, label:'判断题', options:['正确','错误'],
    answerIdx:[/^[√对]/.test(String(q.answer).trim()) ? 0 : 1] // √/对=正确，×/x=错误
  }));
}
chapter.questions.forEach(q => entries.push({...q, label:chapterIndex < 4 ? '问答题' : '实战案例'}));
el('chapterTitle').textContent = chapter.chapter + ' · ' + entries.length + '题';
// 起始题号：URL 的 q 优先，其次上次进度
let index = 0;
const qParam = Number(params.get('q'));
if (Number.isInteger(qParam) && qParam >= 0 && qParam < entries.length) index = qParam;
else if (window.LiuyaoStore) {
  const last = LiuyaoStore.getProgress().last;
  if (last && last.chapter === chapterIndex && last.question < entries.length) index = last.question;
}
entries.forEach((q,i) => {
  const option = document.createElement('option'); option.value = i;
  option.textContent = (i+1) + ' / ' + entries.length + ' · ' + q.label;
  el('number').append(option);
});
function renderLesson() {
  const q = entries[index];
  el('number').value = index;
  el('prompt').textContent = (index+1) + '. ' + q.question;
  el('caseImage').replaceChildren();
  if (chapterIndex >= 4) el('caseImage').append(caseFigure(chapterIndex-4, q.id-1));
  el('reference').className = 'answer-box'; el('reference').textContent = '';
  const response = el('response'); response.replaceChildren();
  el('reveal').disabled = true;
  el('reveal').textContent = '查看参考答案';
  const updateReveal = () => {
    const checked = response.querySelector('input:checked');
    const written = response.querySelector('textarea');
    el('reveal').disabled = !(checked || (written && written.value.trim()));
  };
  response.oninput = updateReveal;
  response.onchange = updateReveal;
  if (q.options) {
    q.options.forEach((v,i) => {
      const label = document.createElement('label'); label.style.display = 'block';
      const radio = document.createElement('input'); radio.type = 'radio'; radio.name = 'response'; radio.value = i;
      radio.style.display = 'inline'; radio.style.width = 'auto';
      label.append(radio, document.createTextNode(' ' + v)); response.append(label);
    });
  } else {
    const input = document.createElement('textarea'); input.className = 'manual-answer';
    input.placeholder = '写下你的理解或断卦依据……'; response.append(input);
  }
  el('previous').disabled = index === 0;
  el('following').disabled = index === entries.length-1;
}
el('reveal').onclick = () => {
  if (el('reveal').disabled) return;
  const q = entries[index];
  el('reference').textContent = '原卷参考答案：' + q.answer;
  el('reference').className = 'answer-box show';
  el('reveal').disabled = true;
  if (window.LiuyaoStore) {
    LiuyaoStore.recordProgress(chapterIndex, index, entries.length);
    // 选择题/判断题答错自动进错题本
    const checked = el('response').querySelector('input:checked');
    if (checked && q.answerIdx && !q.answerIdx.includes(Number(checked.value))) {
      LiuyaoStore.addMistake({
        source:'章节练习', chapter:chapter.chapter, title:q.question,
        options:q.options, answerIdx:q.answerIdx, answerText:q.answer,
        selected:[Number(checked.value)]
      });
      el('reference').textContent += '\n（已自动收进错题本）';
    }
  }
};
el('number').onchange = () => { index = Number(el('number').value); renderLesson(); };
el('previous').onclick = () => {if(index > 0) {index--; renderLesson();}};
el('following').onclick = () => {if(index < entries.length-1) {index++; renderLesson();}};
renderLesson();
