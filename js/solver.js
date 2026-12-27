/*
 * İki ayrı çözücü:
 *  - findSolutions: geri izlemeli arama (bit maskeleriyle). Çözümün tek olduğunu doğrular.
 *  - nextStep / rate: insan gibi mantık yürüten çözücü. Zorluğu ve ipuçlarını üretir.
 *
 * Teknikler ve seviyeleri (tahta boyutundan bağımsız):
 *  1 Kolay : tek kalan kare; tek satır/sütuna sıkışan bölge (ve tersi)
 *  2 Orta  : bir birimi tamamen kapatan kare; ikili gruplar
 *  3 Zor   : üçlü ve daha büyük gruplar; varsayım zinciri
 */
EPP.defs.solver = function (EPP) {
  'use strict';

  var ROW = 0, COL = 1, REG = 2;

  function popcount(x) {
    var c = 0;
    while (x) { x &= x - 1; c++; }
    return c;
  }

  // En az seçeneği kalan satır ya da bölgeden dallanır; büyük tahtalarda arama ağacı çok küçülür.
  // Satırlar bit maskesidir: open[r] içindeki c. bit, (r, c) karesinin hâlâ boş olduğunu söyler.
  function findSolutions(n, regions, limit) {
    var out = [], cols = new Array(n), inRow = [], g, r, c;
    for (g = 0; g < n; g++) inRow.push(new Array(n).fill(0));
    for (c = 0; c < n * n; c++) inRow[regions[c]][Math.floor(c / n)] |= 1 << (c % n);

    function go(open, rowsDone, regsDone, placed) {
      if (placed === n) { out.push(cols.slice()); return; }
      var best = 99, bestRow = -1, bestReg = -1, r, g, k;
      for (r = 0; r < n; r++) {
        if (rowsDone & (1 << r)) continue;
        k = popcount(open[r]);
        if (k < best) { best = k; bestRow = r; }
      }
      for (g = 0; g < n && best; g++) {
        if (regsDone & (1 << g)) continue;
        for (r = 0, k = 0; r < n && k < best; r++) k += popcount(open[r] & inRow[g][r]);
        if (k < best) { best = k; bestRow = -1; bestReg = g; }
      }
      if (!best) return;
      for (r = 0; r < n; r++) {
        if (bestRow >= 0 && r !== bestRow) continue;
        var m = bestRow >= 0 ? open[r] : open[r] & inRow[bestReg][r];
        while (m) {
          var bit = m & -m;
          m ^= bit;
          cols[r] = 31 - Math.clz32(bit);
          g = regions[r * n + cols[r]];
          var next = new Array(n);
          for (k = 0; k < n; k++) next[k] = k === r ? 0 : open[k] & ~(bit | inRow[g][k]);
          if (r > 0) next[r - 1] &= ~(bit << 1 | bit >> 1);
          if (r < n - 1) next[r + 1] &= ~(bit << 1 | bit >> 1);
          go(next, rowsDone | (1 << r), regsDone | (1 << g), placed + 1);
          if (out.length >= limit) return;
        }
      }
    }
    go(new Array(n).fill((1 << n) - 1), 0, 0, 0);
    return out;
  }

  // Birim numaraları: satırlar 0..n-1, sütunlar n..2n-1, bölgeler 2n..3n-1
  function prepare(n, regions) {
    var N = n * n, i, j, a, b;
    var units = [], unitsOf = [], sees = [], mat = new Uint8Array(N * N);
    for (i = 0; i < 3 * n; i++) units.push([]);
    for (i = 0; i < N; i++) {
      var u = [Math.floor(i / n), n + (i % n), 2 * n + regions[i]];
      unitsOf.push(u);
      for (j = 0; j < 3; j++) units[u[j]].push(i);
    }
    for (a = 0; a < N; a++) {
      var list = [];
      for (b = 0; b < N; b++) {
        if (EPP.Rules.conflicts(n, regions, a, b)) {
          list.push(b);
          mat[a * N + b] = 1;
        }
      }
      sees.push(list);
    }
    return { n: n, N: N, regions: regions, units: units, unitsOf: unitsOf, sees: sees, mat: mat };
  }

  function place(ctx, st, cell) {
    var i, s = ctx.sees[cell], u = ctx.unitsOf[cell];
    for (i = 0; i < s.length; i++) st.cand[s[i]] = 0;
    st.cand[cell] = 0;
    for (i = 0; i < 3; i++) st.done[u[i]] = 1;
    st.penguins++;
  }

  function newState(ctx, penguins, crosses) {
    var st = { cand: new Uint8Array(ctx.N).fill(1), done: new Uint8Array(3 * ctx.n), penguins: 0 };
    (crosses || []).forEach(function (c) { st.cand[c] = 0; });
    (penguins || []).forEach(function (c) { place(ctx, st, c); });
    return st;
  }

  function unitCands(ctx, st, u) {
    var out = [], cells = ctx.units[u];
    for (var i = 0; i < cells.length; i++) if (st.cand[cells[i]]) out.push(cells[i]);
    return out;
  }

  // Önce bölgeler, sonra satır ve sütunlar: ipuçları bölgelerle daha kolay okunur.
  function unitOrder(n) {
    var o = [];
    for (var i = 0; i < n; i++) o.push(2 * n + i);
    for (i = 0; i < 2 * n; i++) o.push(i);
    return o;
  }

  function findSingle(ctx, st) {
    var order = unitOrder(ctx.n);
    for (var i = 0; i < order.length; i++) {
      if (st.done[order[i]]) continue;
      var c = unitCands(ctx, st, order[i]);
      if (c.length === 1) return { tech: 'single', level: 1, place: c[0], elim: [], units: [order[i]] };
    }
    return null;
  }

  // k adet A birimi yalnızca k adet B birimine sığıyorsa, o B birimlerinde başka penguen olamaz.
  var KINDS = [[REG, ROW], [REG, COL], [ROW, REG], [COL, REG], [ROW, COL], [COL, ROW]];

  function findGroup(ctx, st, k) {
    var n = ctx.n;
    for (var q = 0; q < KINDS.length; q++) {
      var A = KINDS[q][0], B = KINDS[q][1];
      if (k === 1 && A !== REG && B !== REG) continue; // bu, "tek kalan kare" demektir
      var ids = [], masks = [];
      for (var i = 0; i < n; i++) {
        if (st.done[A * n + i]) continue;
        var m = 0, cs = ctx.units[A * n + i];
        for (var j = 0; j < cs.length; j++) {
          if (st.cand[cs[j]]) m |= 1 << (ctx.unitsOf[cs[j]][B] - B * n);
        }
        ids.push(i);
        masks.push(m);
      }
      if (k > ids.length / 2) continue; // büyük gruplar, tümleyenleriyle zaten bulunur
      var step = searchGroup(ctx, st, k, A, B, ids, masks, 0, 0, 0, 0);
      if (step) return step;
    }
    return null;
  }

  function searchGroup(ctx, st, k, A, B, ids, masks, from, size, inA, union) {
    var n = ctx.n;
    if (size === k) {
      if (popcount(union) !== k) return null;
      var elim = [], as = [], bs = [];
      for (var b = 0; b < n; b++) {
        if (inA & (1 << b)) as.push(A * n + b);
        if (!(union & (1 << b))) continue;
        bs.push(B * n + b);
        var cells = ctx.units[B * n + b];
        for (var i = 0; i < cells.length; i++) {
          if (st.cand[cells[i]] && !(inA & (1 << (ctx.unitsOf[cells[i]][A] - A * n)))) elim.push(cells[i]);
        }
      }
      if (!elim.length) return null;
      return { tech: 'group', level: k >= 3 ? 3 : k, k: k, place: -1, elim: elim, units: as, targets: bs };
    }
    for (var x = from; x < ids.length; x++) {
      var u = union | masks[x];
      if (popcount(u) > k) continue;
      var r = searchGroup(ctx, st, k, A, B, ids, masks, x + 1, size + 1, inA | (1 << ids[x]), u);
      if (r) return r;
    }
    return null;
  }

  // Bir kare, bir birimin kalan bütün karelerini engelliyorsa orada penguen olamaz.
  function findBlocker(ctx, st) {
    var order = unitOrder(ctx.n), best = null;
    for (var i = 0; i < order.length; i++) {
      if (st.done[order[i]]) continue;
      var cs = unitCands(ctx, st, order[i]);
      if (!cs.length || (best && cs.length >= best.size)) continue;
      var s = ctx.sees[cs[0]], elim = [];
      for (var j = 0; j < s.length; j++) {
        if (!st.cand[s[j]]) continue;
        var all = true;
        for (var t = 1; t < cs.length && all; t++) all = ctx.mat[s[j] * ctx.N + cs[t]] === 1;
        if (all) elim.push(s[j]);
      }
      if (elim.length) {
        best = { tech: 'blocker', level: 2, place: -1, elim: elim, units: [order[i]], size: cs.length };
      }
    }
    return best;
  }

  // "Buraya penguen koysaydım" zinciri: yalnızca tek kalan karelerle ilerler.
  function chainFrom(ctx, st, cell, maxLen) {
    var sim = { cand: st.cand.slice(), done: st.done.slice(), penguins: st.penguins }, chain = [];
    place(ctx, sim, cell);
    for (;;) {
      var single = null;
      for (var u = 3 * ctx.n - 1; u >= 0; u--) {
        if (sim.done[u]) continue;
        var cells = ctx.units[u], cnt = 0, last = -1;
        for (var i = 0; i < cells.length && cnt < 2; i++) if (sim.cand[cells[i]]) { cnt++; last = cells[i]; }
        if (cnt === 0) return { chain: chain, dead: u };
        if (cnt === 1 && !single) single = { cell: last, unit: u };
      }
      if (!single || chain.length >= maxLen) return null;
      chain.push(single);
      place(ctx, sim, single.cell);
    }
  }

  function findChain(ctx, st, maxLen, shortest) {
    var best = null;
    for (var c = 0; c < ctx.N; c++) {
      if (!st.cand[c]) continue;
      var r = chainFrom(ctx, st, c, best ? best.chain.length - 1 : maxLen);
      if (!r) continue;
      best = { tech: 'chain', level: 3, place: -1, elim: [c], units: [r.dead], chain: r.chain };
      if (!shortest || !best.chain.length) break;
    }
    return best;
  }

  // Zorluk ölçümünde izin verilen en uzun zincir. Daha uzunu tahmin gibi hissettirir.
  var MAX_CHAIN = 3;

  /* Sıradaki en kolay mantıklı adım. opts.hint: ipucu için en kısa zinciri arar. */
  function nextStep(ctx, st, maxLevel, opts) {
    var hint = opts && opts.hint;
    var step = findSingle(ctx, st) || findGroup(ctx, st, 1);
    if (step || maxLevel < 2) return step;
    step = findBlocker(ctx, st) || findGroup(ctx, st, 2);
    if (step || maxLevel < 3) return step;
    for (var k = 3; k <= ctx.n / 2; k++) {
      step = findGroup(ctx, st, k);
      if (step) return step;
    }
    return findChain(ctx, st, hint ? ctx.N : MAX_CHAIN, hint);
  }

  function applyStep(ctx, st, step) {
    if (step.place >= 0) place(ctx, st, step.place);
    step.elim.forEach(function (c) { st.cand[c] = 0; });
  }

  /* Bulmacayı mantıkla çözer. level: gereken en zor tekniğin seviyesi. */
  function rate(ctx, maxLevel) {
    var st = newState(ctx), counts = [0, 0, 0, 0], level = 1, step;
    while (st.penguins < ctx.n && (step = nextStep(ctx, st, maxLevel || 3))) {
      counts[step.level]++;
      if (step.level > level) level = step.level;
      applyStep(ctx, st, step);
    }
    return { solved: st.penguins === ctx.n, level: level, counts: counts, state: st };
  }

  EPP.Solver = {
    findSolutions: findSolutions, prepare: prepare, newState: newState,
    nextStep: nextStep, applyStep: applyStep, rate: rate, unitCands: unitCands
  };
};
EPP.defs.solver(EPP);
