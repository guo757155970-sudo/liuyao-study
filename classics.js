/* 古籍文本阅读：分批渲染、目录跳转、书内搜索、字号、进度续读。 */
(function () {
  var BOOKS = {
    'zengshan-buyi': { title: '增删卜易', meta: '清 · 野鹤老人 · 原文约16万字 · 公有领域古籍', file: 'materials/classics/zengshan-buyi.txt' },
    'bushi-zhengzong': { title: '卜筮正宗', meta: '清 · 王洪绪 · 原文约10万字 · 公有领域古籍', file: 'materials/classics/bushi-zhengzong.txt' },
    'huangjin-ce': { title: '黄金策', meta: '题明 · 刘基 · 原文约2万字 · 公有领域古籍（已剔除现代注释）', file: 'materials/classics/huangjin-ce.txt' },
    'huozhu-lin': { title: '火珠林', meta: '题麻衣道者 · 原文约2.3万字 · 公有领域古籍', file: 'materials/classics/huozhu-lin.txt' }
  };
  var slug = new URLSearchParams(location.search).get('book');
  if (!BOOKS[slug]) slug = 'zengshan-buyi';
  var book = BOOKS[slug];
  var id = function (name) { return document.getElementById(name); };
  var body = id('classicBody');
  var status = id('classicStatus');
  document.title = book.title + ' · 玄命一梦';
  id('classicTitle').textContent = book.title;
  id('classicMeta').textContent = book.meta;
  var download = id('downloadTxt');
  download.href = book.file;
  download.setAttribute('download', slug + '.txt');

  /* 字号 */
  var fontSize = Number(localStorage.getItem('classics-font')) || 18;
  function applyFont() {
    fontSize = Math.max(14, Math.min(26, fontSize));
    body.style.fontSize = fontSize + 'px';
    localStorage.setItem('classics-font', String(fontSize));
  }
  id('fontDown').onclick = function () { fontSize -= 1; applyFont(); };
  id('fontUp').onclick = function () { fontSize += 1; applyFont(); };
  applyFont();

  var paras = [];
  var rendered = 0;
  var CHUNK = 150;
  var headingIdx = {}; /* para index -> toc title */

  function isHeading(text, nextText) {
    var t = text.replace(/[\t　 ]+/g, ' ').trim();
    if (t.length > 60) {
      /* 黄金策部分章名与正文同行：如「3、年时（存赋不注）阴暗晴暑…」 */
      var m = t.match(/^(\d{1,2}、[^，。；]{1,14})/);
      if (m) return m[1];
      if (/^\d{1,2}、/.test(t)) return t.slice(0, 12);
      return null;
    }
    if (/^卷之[一二三四五六七八九十]+$/.test(t)) return t;
    if (/^.{1,24}章第[一二三四五六七八九十百—又]+$/.test(t)) return t;
    if (/^\d{1,3}[、．.]\S{1,24}$/.test(t)) return t;
    if (/^.{1,20}(论|定例)第[一二三四五六七八九十]+$/.test(t)) return t;
    if (/^第[一二三四五六七八九十]+问\S{0,24}$/.test(t)) return t;
    if (/^(卜筮正宗凡例|十八问答|启蒙节要|增删卜易序|辨六爻诸占之谬)$/.test(t)) return t;
    return null;
  }

  function buildToc() {
    var toc = id('tocPanel');
    var count = 0;
    paras.forEach(function (text, i) {
      var title = isHeading(text, paras[i + 1]);
      if (!title) return;
      /* 跳过目录区：紧跟的下一段也是短标题行时，多半还在目录里 */
      var next = (paras[i + 1] || '').replace(/[\t　 ]+/g, ' ').trim();
      if (next.length <= 30 && isHeading(next, paras[i + 2]) && !/^\d{1,3}[、．.]/.test(text.trim())) return;
      headingIdx[i] = title;
      count += 1;
      var a = document.createElement('a');
      a.href = '#p' + i;
      a.textContent = title;
      a.onclick = function (e) {
        e.preventDefault();
        toc.hidden = true;
        jumpTo(i);
      };
      toc.appendChild(a);
    });
    if (!count) {
      toc.innerHTML = '<p>未提取到章节标题，可用书内搜索定位。</p>';
    }
  }

  function renderUpTo(target) {
    target = Math.min(paras.length, target);
    if (rendered >= target) return;
    var frag = document.createDocumentFragment();
    for (var i = rendered; i < target; i++) {
      var p = document.createElement('p');
      p.id = 'p' + i;
      p.dataset.idx = i;
      if (headingIdx[i]) p.className = 'classic-heading';
      p.textContent = paras[i].replace(/[\t　]+/g, ' ').trim();
      frag.appendChild(p);
    }
    body.appendChild(frag);
    rendered = target;
    status.textContent = rendered >= paras.length
      ? '全文已加载 · 共 ' + paras.length + ' 段'
      : '已加载 ' + rendered + ' / ' + paras.length + ' 段，继续下滑加载';
  }

  function jumpTo(i) {
    renderUpTo(i + CHUNK);
    var el = id('p' + i);
    if (el) el.scrollIntoView({ block: 'start' });
  }

  /* 进度记忆：记录当前最靠上的已渲染段落 */
  var saveTimer = null;
  function saveProgress() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var els = body.children;
      var current = 0;
      for (var i = 0; i < els.length; i++) {
        if (els[i].getBoundingClientRect().bottom > 160) { current = Number(els[i].dataset.idx); break; }
        current = Number(els[i].dataset.idx);
      }
      localStorage.setItem('classics-progress-' + slug, JSON.stringify({ para: current, at: Date.now() }));
    }, 300);
  }
  window.addEventListener('scroll', saveProgress, { passive: true });

  /* 书内搜索 */
  var hits = [];
  var hitPos = -1;
  var lastHitEl = null;
  function clearHit() {
    if (lastHitEl) {
      lastHitEl.classList.remove('classic-hit');
      lastHitEl.textContent = paras[Number(lastHitEl.dataset.idx)].replace(/[\t　]+/g, ' ').trim();
      lastHitEl = null;
    }
  }
  function showHit(pos) {
    if (!hits.length) return;
    hitPos = (pos + hits.length) % hits.length;
    var idx = hits[hitPos];
    renderUpTo(idx + CHUNK);
    clearHit();
    var el = id('p' + idx);
    var q = id('searchInput').value.trim();
    var text = paras[idx].replace(/[\t　]+/g, ' ').trim();
    var at = text.indexOf(q);
    if (el && at !== -1) {
      el.textContent = '';
      el.appendChild(document.createTextNode(text.slice(0, at)));
      var mark = document.createElement('mark');
      mark.textContent = q;
      el.appendChild(mark);
      el.appendChild(document.createTextNode(text.slice(at + q.length)));
      el.classList.add('classic-hit');
      lastHitEl = el;
      el.scrollIntoView({ block: 'center' });
    }
    id('searchStatus').textContent = '第 ' + (hitPos + 1) + ' / ' + hits.length + ' 处';
  }
  function doSearch() {
    var q = id('searchInput').value.trim();
    clearHit();
    hits = [];
    hitPos = -1;
    if (!q) { id('searchStatus').textContent = ''; return; }
    paras.forEach(function (text, i) { if (text.indexOf(q) !== -1) hits.push(i); });
    id('searchPrev').disabled = id('searchNext').disabled = !hits.length;
    if (!hits.length) {
      id('searchStatus').textContent = '未找到「' + q + '」';
      return;
    }
    showHit(0);
  }
  id('searchBtn').onclick = doSearch;
  id('searchInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') doSearch(); });
  id('searchNext').onclick = function () { showHit(hitPos + 1); };
  id('searchPrev').onclick = function () { showHit(hitPos - 1); };
  id('tocToggle').onclick = function () {
    var toc = id('tocPanel');
    toc.hidden = !toc.hidden;
  };

  fetch(book.file)
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    })
    .then(function (text) {
      paras = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      buildToc();
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem('classics-progress-' + slug) || 'null'); } catch (e) { saved = null; }
      if (saved && saved.para > 5 && saved.para < paras.length) {
        renderUpTo(saved.para + CHUNK);
        var el = id('p' + saved.para);
        if (el) el.scrollIntoView({ block: 'start' });
        status.textContent = '已续读到上次位置 · 第 ' + (saved.para + 1) + ' / ' + paras.length + ' 段';
      } else {
        renderUpTo(CHUNK);
      }
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting && rendered < paras.length) renderUpTo(rendered + CHUNK);
        }, { rootMargin: '800px' });
        io.observe(id('classicSentinel'));
      } else {
        renderUpTo(paras.length);
      }
    })
    .catch(function (err) {
      status.textContent = '原文加载失败（' + err.message + '），可点右上角下载 txt 阅读。';
    });
})();
