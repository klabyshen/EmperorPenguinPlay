/* Tarayıcıda kalıcı kayıt: ayarlar, istatistik, yarım kalan oyun. */
(function (EPP) {
  'use strict';

  var PREFIX = EPP.storagePrefix || 'emperorpenguinplay.v1.'; // testler kendi önekini verir

  // Depolama kapalı ya da dolu olabilir; oyun kayıtsız da çalışmaya devam eder.
  function read(key) {
    try { return JSON.parse(localStorage.getItem(PREFIX + key)); } catch (e) { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }

  var DEFAULTS = { showErrors: true, autoCross: false, theme: 'auto', lang: '', size: 8, level: 1, seenHelp: false }; // lang boşsa tarayıcı dili kullanılır

  function loadSettings() {
    var s = read('settings') || {}, out = {};
    for (var k in DEFAULTS) out[k] = typeof s[k] === typeof DEFAULTS[k] ? s[k] : DEFAULTS[k];
    if (!(out.size >= 6 && out.size <= 12)) out.size = DEFAULTS.size;
    if (!(out.level >= 1 && out.level <= 3)) out.level = DEFAULTS.level;
    if (['auto', 'light', 'dark'].indexOf(out.theme) < 0) out.theme = DEFAULTS.theme;
    if (['tr', 'en'].indexOf(out.lang) < 0) out.lang = '';
    return out;
  }

  function isValidGame(g) {
    var p = g && g.puzzle;
    if (!p || !(p.n >= 6 && p.n <= 12) || !(p.level >= 1 && p.level <= 3)) return false;
    var N = p.n * p.n;
    return Array.isArray(p.regions) && p.regions.length === N &&
      p.regions.every(function (r) { return r >= 0 && r < p.n; }) &&
      Array.isArray(p.solution) && EPP.Rules.isSolved(p.n, p.regions, p.solution) &&
      Array.isArray(p.colors) && p.colors.length === p.n &&
      Array.isArray(g.marks) && g.marks.length === N &&
      g.marks.every(function (m) { return m === 0 || m === 1 || m === 2; });
  }

  function loadGame() {
    var g = read('game');
    return isValidGame(g) ? g : null;
  }

  function loadStats() {
    var s = read('stats');
    return s && typeof s === 'object' ? s : {};
  }

  // İpucu kullanılan oyun istatistiğe hiç girmez; null döner.
  function recordWin(n, level, ms, hints) {
    if (hints) return null;
    var all = loadStats(), key = n + '-' + level;
    var e = all[key] || { solved: 0, totalMs: 0, best: null };
    var isBest = e.best === null || ms < e.best;
    all[key] = { solved: e.solved + 1, totalMs: e.totalMs + ms, best: isBest ? ms : e.best };
    write('stats', all);
    return { isBest: isBest, best: all[key].best, first: e.best === null };
  }

  EPP.Storage = {
    loadSettings: loadSettings,
    saveSettings: function (s) { return write('settings', s); },
    loadGame: loadGame,
    saveGame: function (g) { return write('game', g); },
    loadStats: loadStats,
    resetStats: function () { return write('stats', {}); },
    recordWin: recordWin
  };
})(EPP);
