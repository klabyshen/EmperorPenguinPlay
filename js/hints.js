/*
 * İpucu: find() oyuncunun o anki tahtasından sıradaki mantıklı adımı bulur,
 * describe() onu seçili dilde anlatır. Ayrı oldukları için dil, ipucu açıkken de değişebilir.
 */
EPP.defs.hints = function (EPP) {
  'use strict';

  function mistake(kind, cells) {
    return { type: 'mistake', kind: kind, clear: cells, elim: [], place: -1, evidence: [], chain: [] };
  }

  function find(game) {
    if (game.done) return null;
    var sol = game.puzzle.solution;
    var wrong = game.penguins().filter(function (c) { return sol.indexOf(c) < 0; });
    if (wrong.length) return mistake('hintWrongPenguin', wrong);
    wrong = game.crosses().filter(function (c) { return sol.indexOf(c) >= 0; });
    if (wrong.length) return mistake('hintWrongCross', wrong);

    var S = EPP.Solver, ctx = S.prepare(game.n, game.puzzle.regions);
    var st = S.newState(ctx, game.penguins(), game.crosses());
    var step = S.nextStep(ctx, st, 3, { hint: true });
    if (!step) return null;

    var evidence = [];
    step.units.forEach(function (u) { evidence = evidence.concat(S.unitCands(ctx, st, u)); });
    return {
      type: step.tech, step: step, place: step.place, elim: step.elim, clear: [], evidence: evidence,
      chain: (step.chain || []).map(function (x) { return x.cell; })
    };
  }

  /* colors: bölge numarasına göre renk adları (seçili dilde) */
  function describe(hint, n, colors) {
    var t = EPP.I18n.t;
    if (hint.type === 'mistake') {
      return { title: t('hintMistakeTitle'), text: t(hint.kind, { many: hint.clear.length > 1 }), action: t('doFix') };
    }
    function where(units) {
      var kind = Math.floor(units[0] / n);
      return t('where', { kind: kind, names: units.map(function (u) { return kind === 2 ? colors[u - 2 * n] : String(u % n + 1); }) });
    }
    var step = hint.step, key = { single: 'hintSingle', group: 'hintGroup', blocker: 'hintBlocker', chain: 'hintChain' }[step.tech];
    var params = {
      k: step.k,
      many: step.elim.length > 1,
      units: where(step.units),
      targets: step.targets ? where(step.targets) : '',
      steps: (step.chain || []).map(function (x) { return where([x.unit]); })
    };
    return { title: t(key + 'Title', params), text: t(key, params), action: t(hint.place >= 0 ? 'doPlace' : 'doCross') };
  }

  function apply(game, hint) {
    var G = EPP.Game;
    if (hint.clear.length) return game.set(hint.clear, G.EMPTY);
    if (hint.place >= 0) return game.set([hint.place], G.PENGUIN);
    return game.set(hint.elim, G.CROSS);
  }

  EPP.Hints = { find: find, describe: describe, apply: apply };
};
EPP.defs.hints(EPP);
