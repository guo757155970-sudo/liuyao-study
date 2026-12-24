/* 玄命一梦 · 本机数据层：错题本 / 学习进度 / 今日一题 / 卦例复盘
   全部存 localStorage，不联网。纯逻辑部分可在 node 下测试。 */
(function (global) {
  'use strict';
  var KEYS = {
    mistakes: 'liuyaoMistakes',
    progress: 'liuyaoProgress',
    daily: 'liuyaoDaily',
    cases: 'liuyaoCases'
  };

  function storage() {
    try { return global.localStorage || null; } catch (e) { return null; }
  }
  function read(key, fallback) {
    var s = storage(); if (!s) return fallback;
    try { var v = s.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, value) {
    var s = storage(); if (!s) return false;
    try { s.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  /* ---------- 错题本 ---------- */
  function mistakeKey(m) {
    return [m.source || '', m.chapter || '', m.title || ''].join('|');
  }
  function getMistakes() { return read(KEYS.mistakes, []); }
  function saveMistakes(list) { return write(KEYS.mistakes, list); }

  // 纯逻辑：把一条错题并入列表（同题累加次数，重新答错取消“已掌握”）
  function mergeMistake(list, item, now) {
    var key = mistakeKey(item);
    var found = null;
    for (var i = 0; i < list.length; i++) if (mistakeKey(list[i]) === key) { found = list[i]; break; }
    if (found) {
      found.count = (found.count || 1) + 1;
      found.selected = item.selected;
      found.mastered = false;
      found.updatedAt = now;
    } else {
      list.unshift({
        source: item.source || '', chapter: item.chapter || '未分类',
        title: item.title || '', options: item.options || [],
        answerIdx: (item.answerIdx === undefined ? null : item.answerIdx),
        answerText: item.answerText || '', explain: item.explain || '',
        selected: item.selected || [], count: 1, mastered: false,
        createdAt: now, updatedAt: now
      });
    }
    return list;
  }
  function addMistake(item) {
    return saveMistakes(mergeMistake(getMistakes(), item, new Date().toISOString()));
  }
  function setMastered(key, mastered) {
    var list = getMistakes();
    list.forEach(function (m) { if (mistakeKey(m) === key) m.mastered = !!mastered; });
    return saveMistakes(list);
  }
  function removeMistake(key) {
    return saveMistakes(getMistakes().filter(function (m) { return mistakeKey(m) !== key; }));
  }
  function activeMistakeCount(list) {
    return (list || getMistakes()).filter(function (m) { return !m.mastered; }).length;
  }
  // 纯逻辑：按章节统计未掌握错题
  function statsByChapter(list) {
    var stats = {};
    (list || []).forEach(function (m) {
      if (m.mastered) return;
      stats[m.chapter] = (stats[m.chapter] || 0) + 1;
    });
    return Object.keys(stats).map(function (c) { return { chapter: c, count: stats[c] }; })
      .sort(function (a, b) { return b.count - a.count; });
  }

  /* ---------- 学习进度 ---------- */
  function getProgress() { return read(KEYS.progress, { last: null, chapters: {} }); }
  // 纯逻辑：记录某章做到第几题（done 为已作答题号集合的数组）
  function mergeProgress(progress, chapterIndex, questionIndex, total, now) {
    progress.last = { chapter: chapterIndex, question: questionIndex, at: now };
    var ch = progress.chapters[chapterIndex] || { done: [], total: total || 0 };
    if (ch.done.indexOf(questionIndex) === -1) ch.done.push(questionIndex);
    if (total) ch.total = total;
    progress.chapters[chapterIndex] = ch;
    return progress;
  }
  function recordProgress(chapterIndex, questionIndex, total) {
    return write(KEYS.progress,
      mergeProgress(getProgress(), chapterIndex, questionIndex, total, new Date().toISOString()));
  }
  function chapterPercent(progress, chapterIndex) {
    var ch = (progress.chapters || {})[chapterIndex];
    if (!ch || !ch.total) return 0;
    return Math.min(100, Math.round(ch.done.length / ch.total * 100));
  }

  /* ---------- 今日一题 ---------- */
  function getDaily() { return read(KEYS.daily, {}); }
  function recordDaily(dateStr, title, text) {
    var daily = getDaily();
    daily[dateStr] = { title: title, text: text || '', at: new Date().toISOString() };
    return write(KEYS.daily, daily);
  }

  /* ---------- 卦例复盘 ---------- */
  function getCases() { return read(KEYS.cases, []); }
  function saveCases(list) { return write(KEYS.cases, list); }
  function addCase(item) {
    var list = getCases();
    item.id = 'c' + Date.now() + Math.floor(Math.random() * 1000);
    item.createdAt = new Date().toISOString();
    item.result = item.result || 'pending'; // pending | hit | miss | partial
    list.unshift(item);
    saveCases(list);
    return item;
  }
  function updateCase(id, patch) {
    var list = getCases();
    list.forEach(function (c) {
      if (c.id === id) Object.keys(patch).forEach(function (k) { c[k] = patch[k]; });
    });
    return saveCases(list);
  }
  function removeCase(id) {
    return saveCases(getCases().filter(function (c) { return c.id !== id; }));
  }
  // 纯逻辑：准确率（应验=1，部分应验=0.5，待反馈不计）
  function caseStats(list) {
    var judged = (list || []).filter(function (c) { return c.result && c.result !== 'pending'; });
    var score = judged.reduce(function (sum, c) {
      return sum + (c.result === 'hit' ? 1 : c.result === 'partial' ? 0.5 : 0);
    }, 0);
    return {
      total: (list || []).length,
      judged: judged.length,
      pending: (list || []).length - judged.length,
      accuracy: judged.length ? Math.round(score / judged.length * 100) : null
    };
  }

  var api = {
    KEYS: KEYS, mistakeKey: mistakeKey,
    getMistakes: getMistakes, addMistake: addMistake, mergeMistake: mergeMistake,
    setMastered: setMastered, removeMistake: removeMistake,
    activeMistakeCount: activeMistakeCount, statsByChapter: statsByChapter,
    getProgress: getProgress, recordProgress: recordProgress,
    mergeProgress: mergeProgress, chapterPercent: chapterPercent,
    getDaily: getDaily, recordDaily: recordDaily,
    getCases: getCases, addCase: addCase, updateCase: updateCase,
    removeCase: removeCase, caseStats: caseStats
  };
  global.LiuyaoStore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
