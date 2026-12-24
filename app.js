const questions = [
  { type: '单选题', title: '“阳中有阴，阴中有阳”体现了阴阳的哪一项特性？', options: ['对立性', '互根性', '消长性', '转化性'], answer: [1], explain: '阴阳并不是彼此孤立的，任何一方内部都包含着另一方的因素，这叫作“互根性”。这是理解阴阳变化的基础。' },
  { type: '多选题', title: '以下哪些属于六亲？', options: ['父母', '兄弟', '妻财', '官鬼', '月建'], answer: [0, 1, 2, 3], explain: '六亲通常指父母、兄弟、妻财、官鬼、子孙。月建属于时间因素，用来判断爻的旺衰，不属于六亲。' },
  { type: '手动回答', title: '请用自己的话说明：为什么学习六爻时要先确定用神？', options: [], answer: [], explain: '参考答案：用神是针对所问事情确定的核心爻。确定用神后，才能围绕它观察旺衰、生克、冲合和动变，进而判断事情的发展。不同问题的用神不同，因此不能脱离所问事项直接判断。' }
];

const dailyCase = { type: '实战断卦', title: '这段感情，未来三个月能否复合？请先独立断卦。', context: '<strong>实战案例</strong><div class="case-grid"><span><b>占事：</b>女问与前任能否复合</span><span><b>时间：</b>乙巳年 戊寅月 甲午日</span><span><b>本卦：</b>水山蹇</span><span><b>变卦：</b>水火既济</span><span><b>动爻：</b>初爻、四爻</span><span><b>世应：</b>世爻在三爻，应爻在上爻</span></div><br>请回答：①用神取什么？②用神旺衰如何？③世应关系如何？④三个月内复合机会大不大？', options: [], answer: [], explain: '标准断法示例：感情占通常以妻财为用神，并兼看世爻、应爻及双方关系。先看用神是否得月日生扶，再看世应之间的生克、冲合和动变。水山蹇主行进有阻，说明关系推进不顺；变水火既济，有阶段性缓和、重新联系的象，但“既济”也提示事情容易停在暂时完成，后续仍需维护。初学时不宜只凭卦名下结论，应把用神旺衰、世应关系和动爻变化逐项写出来，再形成“有联系机会，但短期稳定复合仍有阻力”的阶段性判断。本题重在训练断卦步骤，不代表现实中的确定结果。' };

let current = 0;
let activeQuestion = questions;
let selected = [];
const modal = document.querySelector('#quizModal');
const optionsEl = document.querySelector('#options');
const answerBox = document.querySelector('#answerBox');
const submitButton = document.querySelector('#submitQuiz');
const caseContext = document.querySelector('#caseContext');

function openQuiz(index = 0, source = questions) {
  activeQuestion = source;
  current = index % activeQuestion.length;
  selected = [];
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  renderQuestion();
}

function renderQuestion() {
  const q = activeQuestion[current];
  document.querySelector('#quizType').textContent = `基础练习 · ${q.type}`;
  document.querySelector('#quizCount').textContent = `第 ${current + 1} / ${activeQuestion.length} 题`;
  document.querySelector('#quizTitle').textContent = q.title;
  const isWritten = q.type === '手动回答' || q.type === '实战断卦';
  document.querySelector('#quizTip').textContent = isWritten ? '请先写下你的判断，再查看标准答案和解析。' : '请选择你认为正确的答案。';
  caseContext.innerHTML = q.context || '';
  caseContext.classList.toggle('show', Boolean(q.context));
  if (q.caseRef) {
    caseContext.classList.add('show');
    caseContext.append(caseFigure(q.caseRef[0], q.caseRef[1]));
  }
  answerBox.className = 'answer-box';
  answerBox.innerHTML = '';
  submitButton.innerHTML = '提交答案 <span>→</span>';
  submitButton.onclick = submit;
  optionsEl.innerHTML = isWritten ? '<textarea class="manual-answer" placeholder="请写出你的判断、依据和结论……"></textarea>' : q.options.map((option, i) => `<button class="option" data-i="${i}">${String.fromCharCode(65 + i)}. ${option}</button>`).join('');
  optionsEl.querySelectorAll('.option').forEach((el) => el.addEventListener('click', () => {
    if (answerBox.classList.contains('show')) return;
    const i = Number(el.dataset.i);
    if (q.type === '多选题') {
      selected = selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i];
      el.classList.toggle('selected');
    } else {
      selected = [i];
      optionsEl.querySelectorAll('.option').forEach((x) => x.classList.remove('selected'));
      el.classList.add('selected');
    }
  }));
}

function submit() {
  const q = activeQuestion[current];
  if (q.type === '手动回答' || q.type === '实战断卦') { showAnswer(); return; }
  if (!selected.length) { document.querySelector('#quizTip').textContent = '请先选择答案，再提交。'; return; }
  const correct = selected.length === q.answer.length && selected.every((x) => q.answer.includes(x));
  if (!correct && window.LiuyaoStore) LiuyaoStore.addMistake({
    source:'首页练习', chapter:'基础练习', title:q.title, options:q.options,
    answerIdx:q.answer, answerText:q.answer.map(i => q.options[i]).join('、'),
    explain:q.explain, selected:[...selected] });
  optionsEl.querySelectorAll('.option').forEach((el, i) => { if (q.answer.includes(i)) el.classList.add('correct'); else if (selected.includes(i)) el.classList.add('wrong'); });
  showAnswer(correct);
}

function showAnswer(correct = null) {
  if (window.LiuyaoStore) {
    const q0 = activeQuestion[current];
    const written = optionsEl.querySelector('textarea');
    const today = new Date().toISOString().slice(0, 10);
    LiuyaoStore.recordDaily(today, q0.title, written ? written.value : '');
  }
  const q = activeQuestion[current];
  const isWritten = q.type === '手动回答' || q.type === '实战断卦';
  const title = isWritten ? '标准答案与解析' : (correct ? '回答正确' : '再想一想');
  const standard = isWritten ? '' : `标准答案：${q.answer.map((i) => String.fromCharCode(65 + i)).join('、')}<br>`;
  answerBox.innerHTML = `<strong>${title}</strong><br>${standard}${q.explain}`;
  answerBox.classList.add('show');
  submitButton.innerHTML = current < activeQuestion.length - 1 ? '下一题 <span>→</span>' : '完成练习 <span>✓</span>';
  submitButton.onclick = () => { if (current < activeQuestion.length - 1) { current += 1; renderQuestion(); } else closeQuiz(); };
}

function closeQuiz() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
document.querySelector('#closeQuiz').addEventListener('click', closeQuiz);
document.querySelector('#skipQuiz').addEventListener('click', closeQuiz);
modal.addEventListener('click', (event) => { if (event.target === modal) closeQuiz(); });
document.querySelectorAll('[data-open="daily"]').forEach((el) => el.addEventListener('click', () => {
  const cases = [lesson4,lesson5,lesson6].flatMap((chapter,section) => chapter.questions.map((item,index) => ({...item,caseRef:[section,index]})));
  const day = Math.floor(Date.now() / 86400000);
  const item = cases[day % cases.length];
  openQuiz(0, [{type:'实战断卦', title:item.question, options:[], answer:[], explain:item.answer, caseRef:item.caseRef}]);
}));
document.querySelectorAll('[data-module]').forEach((el, i) => el.addEventListener('click', () => { location.href = 'lesson.html?chapter=' + i; }));
document.querySelectorAll('[data-scroll]').forEach((el) => el.addEventListener('click', () => document.querySelector(el.dataset.scroll).scrollIntoView()));
document.querySelector('#themeBtn').addEventListener('click', () => document.body.classList.toggle('quiet-mode'));

(function enhanceHome() {
  if (!window.LiuyaoStore) return;
  const badge = document.querySelector('#mistakeBadge');
  if (badge) {
    const n = LiuyaoStore.activeMistakeCount();
    badge.textContent = n; badge.style.display = n ? '' : 'none';
  }
  const progress = LiuyaoStore.getProgress();
  document.querySelectorAll('[data-module]').forEach((card, i) => {
    const pct = LiuyaoStore.chapterPercent(progress, i);
    if (pct > 0) {
      const note = document.createElement('span');
      note.className = 'module-progress';
      note.textContent = '已完成 ' + pct + '%';
      card.append(note);
    }
  });
  const cont = document.querySelector('#continueBtn');
  if (cont && progress.last) {
    cont.onclick = () => { location.href = 'lesson.html?chapter=' + progress.last.chapter + '&q=' + progress.last.question; };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (LiuyaoStore.getDaily()[today]) {
    document.querySelectorAll('[data-open="daily"]').forEach(b => { b.textContent = '今日已练 ✓ 再看一题 ↗'; });
  }
})();
