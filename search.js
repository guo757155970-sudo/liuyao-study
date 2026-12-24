/* 题库搜索：索引顺序与 lesson-view.js 的 entries 拼装保持一致，
   这样 lesson.html?chapter=N&q=M 能直达对应题目。 */
const chapters = [lesson0, lesson1, lesson2, lesson3, lesson4, lesson5, lesson6];
const index = [];
chapters.forEach((chapter, ci) => {
  const entries = [];
  if (ci < 4) {
    importedBank.filter(q => q.chapter === chapter.chapter)
      .forEach(q => entries.push({ title: q.title, label: '选择题' }));
    judgments[ci].questions.forEach(q => entries.push({ title: q.question, label: '判断题' }));
  }
  chapter.questions.forEach(q => entries.push({ title: q.question, label: ci < 4 ? '问答题' : '实战案例' }));
  entries.forEach((e, qi) => index.push({ ...e, chapter: chapter.chapter, ci, qi }));
});

const input = document.getElementById('keyword');
const results = document.getElementById('results');
const count = document.getElementById('count');
function run() {
  const kw = input.value.trim();
  results.replaceChildren();
  if (!kw) { count.textContent = `共 ${index.length} 题，输入关键词开始搜索。`; return; }
  const hits = index.filter(e => e.title.includes(kw)).slice(0, 100);
  count.textContent = `找到 ${hits.length} 题${hits.length === 100 ? '（只显示前 100）' : ''}`;
  hits.forEach(h => {
    const a = document.createElement('a');
    a.className = 'search-result';
    a.href = `lesson.html?chapter=${h.ci}&q=${h.qi}`;
    const small = document.createElement('small');
    small.textContent = `${h.chapter} · ${h.label} · 第 ${h.qi + 1} 题`;
    a.append(document.createTextNode(h.title), document.createElement('br'), small);
    results.append(a);
  });
}
input.addEventListener('input', run);
run();
