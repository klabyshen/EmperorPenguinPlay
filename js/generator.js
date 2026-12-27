/*
 * Bulmaca üretimi. Aynı (seed, boyut, zorluk) her zaman aynı bulmacayı verir.
 *  1. Penguenler rastgele, kurala uygun yerleştirilir.
 *  2. Bölgeler penguenlerin çevresinde büyütülür.
 *  3. Başka çözüm varsa, onu bozan bir sınır karesi komşu bölgeye verilir.
 *  4. Mantık çözücüsü zorluğu ölçer; istenen zorluk değilse yeniden denenir.
 */
EPP.defs.generator = function (EPP) {
  'use strict';

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(a, rand) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1)), t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function neighbors(n, c) {
    var out = [], r = Math.floor(c / n), k = c % n;
    if (r > 0) out.push(c - n);
    if (r < n - 1) out.push(c + n);
    if (k > 0) out.push(c - 1);
    if (k < n - 1) out.push(c + 1);
    return out;
  }

  function randomPenguins(n, rand) {
    var cols = [], used = 0;
    function go(r) {
      if (r === n) return true;
      var order = shuffle(Array.from({ length: n }, function (_, i) { return i; }), rand);
      for (var i = 0; i < n; i++) {
        var c = order[i];
        if (used & (1 << c) || (r > 0 && Math.abs(c - cols[r - 1]) < 2)) continue;
        cols[r] = c;
        used |= 1 << c;
        if (go(r + 1)) return true;
        used &= ~(1 << c);
      }
      return false;
    }
    go(0);
    return cols;
  }

  function growRegions(n, penguins, rand) {
    var regions = new Array(n * n).fill(-1), weight = [], frontier = [], left = n * n - n;
    penguins.forEach(function (c, r) {
      regions[r * n + c] = r;
      weight.push(0.15 + rand() * rand() * 2);
    });
    penguins.forEach(function (c, r) { push(r * n + c, r); });
    function push(cell, g) {
      neighbors(n, cell).forEach(function (x) { if (regions[x] < 0) frontier.push([x, g]); });
    }
    while (left) {
      var i = Math.floor(rand() * frontier.length), f = frontier[i];
      if (regions[f[0]] < 0 && rand() * 2.15 > weight[f[1]]) continue;
      frontier[i] = frontier[frontier.length - 1];
      frontier.pop();
      if (regions[f[0]] >= 0) continue;
      regions[f[0]] = f[1];
      left--;
      push(f[0], f[1]);
    }
    return regions;
  }

  // Kare çıkarılınca bölgenin kalanı tek parça mı?
  function staysConnected(n, regions, cell) {
    var g = regions[cell], total = 0, start = -1;
    for (var i = 0; i < regions.length; i++) if (regions[i] === g && i !== cell) { total++; start = i; }
    if (!total) return false;
    var seen = {}, stack = [start], count = 0;
    seen[start] = seen[cell] = true;
    while (stack.length) {
      var c = stack.pop();
      count++;
      neighbors(n, c).forEach(function (x) {
        if (regions[x] === g && !seen[x]) { seen[x] = true; stack.push(x); }
      });
    }
    return count === total;
  }

  // Kareyi komşu bir bölgeye aktarır; mümkün değilse false.
  function moveCell(n, regions, cell, rand) {
    var g = regions[cell];
    var opts = neighbors(n, cell).filter(function (x) { return regions[x] !== g; });
    if (!opts.length || !staysConnected(n, regions, cell)) return false;
    regions[cell] = regions[opts[Math.floor(rand() * opts.length)]];
    return true;
  }

  function makeUnique(n, regions, penguins, rand) {
    for (var tries = 0; tries < 80; tries++) {
      var sols = EPP.Solver.findSolutions(n, regions, 2);
      if (sols.length === 1) return true;
      var alt = sols[0].join() === penguins.join() ? sols[1] : sols[0];
      var cells = [];
      alt.forEach(function (c, r) { if (c !== penguins[r]) cells.push(r * n + c); });
      shuffle(cells, rand);
      var moved = false;
      for (var i = 0; i < cells.length && !moved; i++) moved = moveCell(n, regions, cells[i], rand);
      if (!moved) return false;
    }
    return false;
  }

  function attempt(n, rand) {
    var penguins = randomPenguins(n, rand);
    var regions = growRegions(n, penguins, rand);
    if (!makeUnique(n, regions, penguins, rand)) return null;
    return { n: n, regions: regions, solution: penguins.map(function (c, r) { return r * n + c; }) };
  }

  // Seviyenin kendi tekniği en az bu kadar kez gerekmeli; eşikler her boyutta aynıdır.
  var MIN_STEPS = [0, 1, 3, 3];
  // Tek karelik bölge bedava penguen demektir.
  var MAX_TINY = [0, 2, 1, 1];

  function tinyRegions(n, regions) {
    var size = new Array(n).fill(0);
    regions.forEach(function (g) { size[g]++; });
    return size.filter(function (s) { return s === 1; }).length;
  }

  function assess(p) {
    return EPP.Solver.rate(EPP.Solver.prepare(p.n, p.regions), 3);
  }

  function fits(p, r, level) {
    return r.solved && r.level === level && r.counts[level] >= MIN_STEPS[level] &&
      tinyRegions(p.n, p.regions) <= MAX_TINY[level];
  }

  // Zor bulmacalar rastgele nadir çıkar. Sınır karelerini tek tek oynatıp, çözüm tek
  // kaldığı sürece daha zor olan hâli tutarak ilerlemek çok daha hızlıdır.
  function harden(p, r, level, rand) {
    var n = p.n, isPenguin = {};
    p.solution.forEach(function (c) { isPenguin[c] = true; });
    function score(x) { return x.counts[3] * 4 + x.counts[2]; }
    for (var i = 0; i < 25 * n; i++) {
      if (fits(p, r, level)) return r;
      var cell = Math.floor(rand() * n * n), old = p.regions[cell];
      if (isPenguin[cell] || !moveCell(n, p.regions, cell, rand)) continue;
      if (EPP.Solver.findSolutions(n, p.regions, 2).length === 1) {
        var next = assess(p);
        if (next.solved && score(next) >= score(r)) { r = next; continue; }
      }
      p.regions[cell] = old;
    }
    return r;
  }

  function generate(n, level, seed) {
    var rand = rng(seed);
    for (var tries = 1; ; tries++) {
      var p = attempt(n, rand);
      if (!p) continue;
      var r = assess(p);
      if (level === 3 && r.solved) r = harden(p, r, level, rand);
      if (!fits(p, r, level)) continue;
      p.level = level;
      p.seed = seed;
      return p;
    }
  }

  EPP.Generator = { generate: generate, attempt: attempt, rng: rng, shuffle: shuffle, neighbors: neighbors };
};
EPP.defs.generator(EPP);
