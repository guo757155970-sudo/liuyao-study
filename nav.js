/* 手机底部导航：当前页高亮（黑色），其余灰色。桌面端由 CSS 隐藏。 */
(function () {
  var tabs = [
    { href: 'index.html', label: '首页', icon: '☯', pages: ['', 'index.html', 'lesson.html', 'materials.html', 'reader.html', 'classics.html'] },
    { href: 'practice.html', label: '每日100题', icon: '▤', pages: ['practice.html'] },
    { href: 'cases.html', label: '卦例复盘', icon: '☰', pages: ['cases.html'] },
    { href: 'mistakes.html', label: '错题本', icon: '✎', pages: ['mistakes.html'] },
    { href: 'search.html', label: '搜题', icon: '⌕', pages: ['search.html'] }
  ];
  var page = location.pathname.split('/').pop() || 'index.html';
  var nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.setAttribute('aria-label', '底部导航');
  tabs.forEach(function (t) {
    var a = document.createElement('a');
    a.href = t.href;
    if (t.pages.indexOf(page) !== -1) {
      a.className = 'active';
      a.setAttribute('aria-current', 'page');
    }
    a.innerHTML = '<span class="bn-icon">' + t.icon + '</span><span class="bn-label">' + t.label + '</span>';
    nav.appendChild(a);
  });
  document.body.appendChild(nav);
})();
