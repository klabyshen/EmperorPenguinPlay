/* Ekran: tahtayı çizer, fare/dokunma/klavye girişini oyuna iletir. */
(function (EPP) {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var Game = EPP.Game, Store = EPP.Storage, COLORS = EPP.Puzzles.COLORS;
  var t = EPP.I18n.t;
  var SIZES = [6, 7, 8, 9, 10, 11, 12];

  var settings = Store.loadSettings();
  var game = null, hint = null, cells = [], focusCell = 0, loading = false, pointer = null;

  /* ---------- Yardımcılar ---------- */

  function formatTime(ms) {
    var s = Math.floor(ms / 1000), h = Math.floor(s / 3600);
    var mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
    return (h ? h + ':' : '') + mm + ':' + ss;
  }

  function sizeName(n) { return n + '×' + n; }

  function colorNames() {
    return game.puzzle.colors.map(function (c) { return t('colors')[c]; });
  }

  function anyDialogOpen() { return !!document.querySelector('dialog[open]'); }

  function save() { if (game) Store.saveGame(game.serialize()); }

  function buildSeg(host, name, items, value, onChange) {
    host.innerHTML = '';
    items.forEach(function (it) {
      var label = document.createElement('label'), input = document.createElement('input'), span = document.createElement('span');
      input.type = 'radio';
      input.name = name;
      input.value = it[0];
      input.checked = it[0] === value;
      input.addEventListener('change', function () { onChange(it[0]); });
      span.textContent = it[1];
      if (it[2]) input.setAttribute('aria-label', it[2]);
      label.append(input, span);
      host.append(label);
    });
  }

  function confirmAction(title, text, yes, onYes) {
    var d = $('confirmDialog');
    $('confirmTitle').textContent = title;
    $('confirmText').textContent = text;
    $('confirmYes').textContent = yes;
    d.returnValue = '';
    d.onclose = function () { if (d.returnValue === 'yes') onYes(); };
    d.showModal();
  }

  /* ---------- Tahta ---------- */

  // Bölge sınırları karelerin üstünde tek bir çizim: birleşme yerlerinde açık köşe kalamaz.
  function regionBorders(n, regions) {
    var d = '';
    for (var i = 0; i < n * n; i++) {
      var r = Math.floor(i / n), c = i % n;
      if (c && regions[i] !== regions[i - 1]) d += 'M' + c + ' ' + r + 'v1';
      if (r && regions[i] !== regions[i - n]) d += 'M' + c + ' ' + r + 'h1';
    }
    return '<svg class="borders" viewBox="0 0 ' + n + ' ' + n + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  function buildBoard() {
    var n = game.n, regions = game.puzzle.regions, board = $('board');
    board.innerHTML = '';
    board.style.gridTemplate = 'repeat(' + n + ', minmax(0, 1fr)) / repeat(' + n + ', minmax(0, 1fr))';
    board.setAttribute('aria-rowcount', n);
    board.setAttribute('aria-colcount', n);
    cells = [];
    for (var r = 0; r < n; r++) {
      var row = document.createElement('div');
      row.setAttribute('role', 'row');
      row.style.display = 'contents';
      for (var c = 0; c < n; c++) {
        var i = r * n + c, el = document.createElement('div');
        el.setAttribute('role', 'gridcell');
        el.style.setProperty('--c', COLORS[game.puzzle.colors[regions[i]]]);
        el.style.setProperty('--r', r);
        el.dataset.edges = (r ? '' : 'first-row ') + (c ? '' : 'first-col');
        el.innerHTML = '<svg class="x" aria-hidden="true"><use href="#i-cross"/></svg>' +
          '<svg class="piece" aria-hidden="true"><use href="#i-penguin"/></svg>';
        row.append(el);
        cells.push(el);
      }
      board.append(row);
    }
    board.insertAdjacentHTML('beforeend', regionBorders(n, regions));
    focusCell = 0;
  }

  function render() {
    if (!game) return;
    var n = game.n, names = colorNames();
    var auto = settings.autoCross ? game.attacked() : [];
    var bad = settings.showErrors ? game.conflicts() : [];
    var h = hint || { place: -1, elim: [], clear: [], evidence: [], chain: [] };

    cells.forEach(function (el, i) {
      var m = game.marks[i], cls = ['cell', el.dataset.edges];
      var state = m === Game.PENGUIN ? t('statePenguin') : m === Game.CROSS || auto[i] ? t('stateCross') : t('stateEmpty');
      if (m === Game.PENGUIN) cls.push('penguin');
      else if (m === Game.CROSS) cls.push('cross');
      else if (auto[i]) cls.push('auto');
      if (bad.indexOf(i) >= 0) { cls.push('bad'); state += t('stateBad'); }
      if (h.evidence.indexOf(i) >= 0) cls.push('ev');
      if (h.elim.indexOf(i) >= 0) cls.push('target', 'ghost-x');
      if (h.clear.indexOf(i) >= 0) cls.push('target');
      if (h.place === i) cls.push('target', 'ghost-piece');
      var step = h.chain.indexOf(i), num = el.querySelector('.num');
      if (step >= 0) {
        cls.push('ev');
        if (!num) { num = document.createElement('span'); num.className = 'num'; el.append(num); }
        num.textContent = step + 1;
      } else if (num) num.remove();
      el.className = cls.join(' ');
      el.tabIndex = i === focusCell ? 0 : -1;
      el.setAttribute('aria-label', t('cell', {
        row: Math.floor(i / n) + 1, col: i % n + 1, color: names[game.puzzle.regions[i]], state: state
      }));
    });

    var board = $('board');
    board.classList.toggle('won', game.done);
    board.classList.toggle('hinting', !!hint);
    $('puzzleName').textContent = sizeName(n) + ' ' + t('level' + game.puzzle.level);
    $('penguinCount').textContent = t('count', { placed: game.penguins().length, n: n, hints: game.hints });
    $('timer').textContent = formatTime(game.elapsed);
    $('undo').disabled = loading || game.done || !game.undoStack.length;
    $('redo').disabled = loading || game.done || !game.redoStack.length;
    $('clear').disabled = loading || !game.hasProgress();
    $('hint').disabled = loading || game.done;
    renderPanel();
  }

  /* ---------- Yan panel: "Yeni oyun" ve "İpucu" sekmeleri ---------- */

  // İpucu sekmesi ilk ipucuyla eklenir ve oyun bitene kadar kalır; oyun bitince yerini sonuç alır.
  // describe() her çizimde yeniden çağrılır; böylece dil değişince metin de çevrilir.
  var message = null, tab = 'new';

  function idleMessage() {
    return { title: t('idleTitle'), text: t('idleText'), action: t('askHint') };
  }

  function renderPanel() {
    var hasSide = !!game && (game.hints > 0 || game.done);
    if (!hasSide) tab = 'new';
    $('tabSide').hidden = !hasSide;
    $('tabSide').textContent = t(game && game.done ? 'result' : 'hint');
    $('tabNew').setAttribute('aria-selected', tab === 'new');
    $('tabSide').setAttribute('aria-selected', tab === 'side');
    $('panel').dataset.tab = tab;
    var m = message ? message.describe() : idleMessage();
    $('messageTitle').textContent = m.title;
    $('messageText').textContent = m.text;
    $('messageAction').textContent = m.action;
    $('messageClose').hidden = !message || !message.closable;
  }

  function selectTab(name) {
    tab = name;
    renderPanel();
  }

  function showMessage(describe, action, closable) {
    message = { describe: describe, action: action, closable: closable };
    selectTab('side');
    $('messageBody').scrollTop = 0;
    // Bilgisayarda sayfa hiç kaymaz. Telefonda panel tahtanın altında kaldığı için, görünmüyorsa ona gidilir.
    if (window.matchMedia('(max-width: 760px)').matches) $('panel').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function closeMessage() {
    if (message) tab = 'new';
    hint = null;
    message = null;
    renderPanel();
  }

  function showHint() {
    if (!game || game.done || loading) return;
    if (hint) { selectTab('side'); return; }
    var h = hint = EPP.Hints.find(game);
    if (!h) return;
    game.hints++;
    showMessage(function () { return EPP.Hints.describe(h, game.n, colorNames()); }, function () {
      act(function () { return EPP.Hints.apply(game, h); });
    }, true);
    render();
    save();
  }

  /* ---------- Oyun akışı ---------- */

  function showResult(result) {
    showMessage(function () {
      var text = t('winText', { size: sizeName(game.n), level: t('level' + game.puzzle.level), time: formatTime(game.elapsed) });
      if (game.hints) text += t('winHinted');
      else if (result) {
        if (result.isBest && !result.first) text += t('winBest');
        else if (!result.isBest) text += t('winCompare', { best: formatTime(result.best) });
      }
      return { title: t('winTitle'), text: text, action: t('oneMore') };
    }, startNewGame, false);
  }

  // Tahtayı değiştiren her işlem buradan geçer.
  function act(fn) {
    if (!game || loading || !fn()) return;
    closeMessage();
    if (game.done) showResult(Store.recordWin(game.n, game.puzzle.level, Math.round(game.elapsed), game.hints));
    render();
    save();
  }

  function setLoading(on) {
    loading = on;
    $('start').disabled = on;
    $('board').classList.toggle('busy', on);
    if (!on) $('loading').hidden = true;
    render();
  }

  function startNewGame() {
    if (loading) return;
    var n = settings.size, level = settings.level;
    closeMessage();
    setLoading(true);
    var slow = setTimeout(function () { $('loading').hidden = false; }, 200);
    EPP.Puzzles.request(n, level, function (puzzle) {
      clearTimeout(slow);
      game = new Game(puzzle);
      buildBoard();
      setLoading(false);
      save();
      EPP.Puzzles.prefetch(n, level);
    });
  }

  function requestNewGame() {
    if (game && game.hasProgress()) {
      confirmAction(t('leaveTitle'), t('leaveText'), t('leaveYes'), startNewGame);
    } else startNewGame();
  }

  /* ---------- Fare ve dokunma ---------- */

  function gridPoint(e) {
    var box = $('board').getBoundingClientRect(), n = game.n;
    return { x: (e.clientX - box.left) / box.width * n, y: (e.clientY - box.top) / box.height * n };
  }

  function cellAt(p) {
    var c = Math.floor(p.x), r = Math.floor(p.y);
    return c < 0 || r < 0 || c >= game.n || r >= game.n ? -1 : r * game.n + c;
  }

  function onPointerDown(e) {
    if (!game || game.done || loading || pointer) return;
    var p = gridPoint(e), cell = cellAt(p);
    if (cell < 0) return;
    focusCell = cell;
    if (e.button === 2) { act(function () { return game.toggle(cell, Game.PENGUIN); }); return; }
    if (e.button !== 0) return;
    pointer = { id: e.pointerId, cell: cell, last: p, dragging: false };
    $('board').setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    var p = gridPoint(e), from = pointer.last;
    if (!pointer.dragging) {
      if (cellAt(p) === pointer.cell) return;
      pointer.dragging = true;
      if (hint) closeMessage();
      game.beginStroke(pointer.cell, settings.autoCross);
    }
    // Hızlı harekette kare atlamamak için aradaki noktalar da taranır.
    var steps = Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) * 4) || 1;
    for (var i = 1; i <= steps; i++) {
      var c = cellAt({ x: from.x + (p.x - from.x) * i / steps, y: from.y + (p.y - from.y) * i / steps });
      if (c >= 0) game.strokeOver(c);
    }
    pointer.last = p;
    render();
  }

  function onPointerEnd(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    var p = pointer;
    pointer = null;
    if (p.dragging) act(function () { return game.endStroke(); });
    else if (e.type === 'pointerup') act(function () { return game.tap(p.cell, settings.autoCross); });
  }

  /* ---------- Klavye ---------- */

  function moveFocus(dr, dc) {
    var n = game.n, r = Math.floor(focusCell / n) + dr, c = focusCell % n + dc;
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    cells[focusCell].tabIndex = -1;
    focusCell = r * n + c;
    cells[focusCell].tabIndex = 0;
    cells[focusCell].focus();
  }

  function onBoardKey(e) {
    if (!game || loading || pointer || e.ctrlKey || e.metaKey || e.altKey) return;
    var moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    var key = e.key.toLowerCase();
    if (moves[e.key]) moveFocus(moves[e.key][0], moves[e.key][1]);
    else if (key === ' ' || key === 'enter') act(function () { return game.tap(focusCell, settings.autoCross); });
    else if (key === 'x') act(function () { return game.toggle(focusCell, Game.CROSS); });
    else if (key === 'p') act(function () { return game.toggle(focusCell, Game.PENGUIN); });
    else return;
    e.preventDefault();
  }

  function onGlobalKey(e) {
    if (!game || pointer || anyDialogOpen() || !(e.ctrlKey || e.metaKey)) return;
    var key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) act(function () { return game.undo(); });
    else if (key === 'y' || key === 'z') act(function () { return game.redo(); });
    else return;
    e.preventDefault();
  }

  /* ---------- Süre ---------- */

  var lastTick = performance.now(), lastSave = 0;

  function tick() {
    var now = performance.now(), delta = Math.min(now - lastTick, 2000);
    lastTick = now;
    if (!game || game.done || loading || document.hidden || anyDialogOpen()) return;
    game.elapsed += delta;
    $('timer').textContent = formatTime(game.elapsed);
    if (now - lastSave > 5000) { lastSave = now; save(); }
  }

  /* ---------- Ayarlar ve istatistik ---------- */

  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function applyTheme() {
    var dark = settings.theme === 'dark' || (settings.theme === 'auto' && darkQuery.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }

  function change(key, value) {
    settings[key] = value;
    Store.saveSettings(settings);
    applyTheme();
    $('levelNote').textContent = t('levelNote' + settings.level);
    render();
  }

  function renderStats(level) {
    var all = Store.loadStats();
    $('statsBody').innerHTML = '';
    SIZES.forEach(function (n) {
      var e = all[n + '-' + level], tr = document.createElement('tr');
      var values = [sizeName(n), e ? e.solved : 0, e && e.best !== null ? formatTime(e.best) : '–', e ? formatTime(e.totalMs / e.solved) : '–'];
      values.forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.append(td); });
      $('statsBody').append(tr);
    });
  }

  function levelItems() { return [1, 2, 3].map(function (l) { return [l, t('level' + l)]; }); }

  function openStats() {
    var level = game ? game.puzzle.level : settings.level;
    buildSeg($('statsSeg'), 'statsLevel', levelItems(), level, function (l) { level = l; renderStats(l); });
    renderStats(level);
    $('resetStats').onclick = function () {
      confirmAction(t('resetTitle'), t('resetText'), t('reset'), function () {
        Store.resetStats();
        renderStats(level);
      });
    };
    $('statsDialog').showModal();
  }

  /* ---------- Dil ---------- */

  function setLanguage(lang) {
    EPP.I18n.set(lang);
    document.documentElement.lang = lang;
    document.querySelector('meta[name="description"]').content = t('metaDescription');
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-label]').forEach(function (el) { el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
    buildSeg($('langSeg'), 'lang', [['tr', 'TR'], ['en', 'EN']], lang, function (v) { change('lang', v); setLanguage(v); $('langSeg').querySelector(':checked').focus(); });
    buildSeg($('sizeSeg'), 'size', SIZES.map(function (n) { return [n, String(n), sizeName(n)]; }), settings.size, function (v) { change('size', v); });
    buildSeg($('levelSeg'), 'level', levelItems(), settings.level, function (v) { change('level', v); });
    buildSeg($('themeSeg'), 'theme', [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]], settings.theme, function (v) { change('theme', v); });
    $('levelNote').textContent = t('levelNote' + settings.level);
    renderPanel();
    render();
  }

  /* ---------- Başlangıç ---------- */

  $('setErrors').checked = settings.showErrors;
  $('setAuto').checked = settings.autoCross;
  applyTheme();
  setLanguage(settings.lang || (/^tr\b/i.test(navigator.language) ? 'tr' : 'en'));
  darkQuery.addEventListener('change', applyTheme);

  $('setErrors').addEventListener('change', function () { change('showErrors', this.checked); });
  $('setAuto').addEventListener('change', function () { change('autoCross', this.checked); });
  $('openHelp').addEventListener('click', function () { $('helpDialog').showModal(); });
  $('openStats').addEventListener('click', openStats);
  $('openSettings').addEventListener('click', function () { $('settingsDialog').showModal(); });
  $('newGame').addEventListener('submit', function (e) { e.preventDefault(); requestNewGame(); });
  $('undo').addEventListener('click', function () { act(function () { return game.undo(); }); });
  $('redo').addEventListener('click', function () { act(function () { return game.redo(); }); });
  $('clear').addEventListener('click', function () { act(function () { return game.clear(); }); });
  $('hint').addEventListener('click', showHint);
  $('messageAction').addEventListener('click', function () { if (message) message.action(); else showHint(); });
  $('tabNew').addEventListener('click', function () { selectTab('new'); });
  $('tabSide').addEventListener('click', function () { selectTab('side'); });
  $('messageClose').addEventListener('click', function () { closeMessage(); render(); });

  var board = $('board');
  board.addEventListener('pointerdown', onPointerDown);
  board.addEventListener('pointermove', onPointerMove);
  board.addEventListener('pointerup', onPointerEnd);
  board.addEventListener('pointercancel', onPointerEnd);
  board.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  board.addEventListener('keydown', onBoardKey);
  document.addEventListener('keydown', onGlobalKey);
  document.addEventListener('visibilitychange', function () { tick(); if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  setInterval(tick, 250);

  var saved = Store.loadGame();
  if (saved) {
    game = new Game(saved.puzzle, saved);
    buildBoard();
    if (game.done) showResult(null);
    render();
    EPP.Puzzles.prefetch(settings.size, settings.level);
  } else startNewGame();

  if (!settings.seenHelp) {
    change('seenHelp', true);
    $('helpDialog').showModal();
  }
})(EPP);
