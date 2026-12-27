/* Bulmaca kaynağı: üretimi arka planda (Web Worker) yapar ve sıradakini önceden hazırlar. */
(function (EPP) {
  'use strict';

  // Sıra, translations.js'teki renk adlarıyla aynıdır.
  var COLORS = ['#82b1f1', '#f8ac66', '#8ccf95', '#ee7a74', '#b498ea', '#f6e272', '#66d0d2', '#f8b4da', '#b48d6c', '#c4ccd6', '#5673b8', '#a7a94c'];

  function rgb(hex) {
    return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); });
  }
  function distance(a, b) {
    var x = rgb(COLORS[a]), y = rgb(COLORS[b]);
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
  }

  // Komşu bölgeler birbirine benzemesin: birkaç rastgele dağılımdan en ayırt edilebilir olanı.
  function pickColors(n, regions) {
    var pairs = {}, best = null, bestScore = -1;
    regions.forEach(function (g, c) {
      EPP.Generator.neighbors(n, c).forEach(function (x) { if (regions[x] > g) pairs[g + ',' + regions[x]] = [g, regions[x]]; });
    });
    pairs = Object.keys(pairs).map(function (k) { return pairs[k]; });
    // Son iki renk yalnız 11 ve 12 bölgeli tahtalarda gerekir.
    var pool = COLORS.slice(0, Math.max(10, n)).map(function (_, i) { return i; });
    for (var t = 0; t < 80; t++) {
      var cand = EPP.Generator.shuffle(pool.slice(), Math.random).slice(0, n);
      var score = Math.min.apply(null, pairs.map(function (p) { return distance(cand[p[0]], cand[p[1]]); }));
      if (score > bestScore) { bestScore = score; best = cand; }
    }
    return best;
  }

  function finish(p) {
    p.colors = pickColors(p.n, p.regions);
    return p;
  }

  function newSeed() { return Math.floor(Math.random() * 4294967296); }

  var worker = null, workerBroken = false, job = null, ready = {};

  function startWorker() {
    var src = 'var EPP={};(' + EPP.defs.rules + ')(EPP);(' + EPP.defs.solver + ')(EPP);(' + EPP.defs.generator + ')(EPP);' +
      'onmessage=function(e){postMessage(EPP.Generator.generate(e.data[0],e.data[1],e.data[2]));};';
    var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = function (e) { settle(e.data); };
    worker.onerror = function (e) {
      if (e.preventDefault) e.preventDefault();
      workerBroken = true;
      worker = null;
      if (job) runInline(job);
    };
  }

  function runInline(j) {
    setTimeout(function () { if (job === j) settle(EPP.Generator.generate(j.n, j.level, newSeed())); }, 30);
  }

  function settle(p) {
    var j = job;
    job = null;
    if (!j) return;
    if (j.callback) j.callback(finish(p));
    else ready[j.key] = p;
  }

  function run(n, level, callback) {
    job = { key: n + '-' + level, n: n, level: level, callback: callback };
    if (!workerBroken && !worker) {
      try { startWorker(); } catch (e) { workerBroken = true; }
    }
    if (workerBroken) runInline(job);
    else worker.postMessage([n, level, newSeed()]);
  }

  /* Bulmacayı callback'e verir. Yeni istek, bekleyen eski isteğin yerine geçer. */
  function request(n, level, callback) {
    var key = n + '-' + level;
    if (ready[key]) {
      var p = ready[key];
      delete ready[key];
      callback(finish(p));
      return;
    }
    if (job && job.key === key) { job.callback = callback; return; }
    if (job && worker) { worker.terminate(); worker = null; }
    run(n, level, callback);
  }

  function prefetch(n, level) {
    // Worker yoksa önceden hazırlamak ekranı dondurur.
    if (!job && !workerBroken && !ready[n + '-' + level]) run(n, level, null);
  }

  EPP.Puzzles = { COLORS: COLORS, request: request, prefetch: prefetch, pickColors: pickColors };
})(EPP);
