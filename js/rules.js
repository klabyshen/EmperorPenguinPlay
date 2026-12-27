/*
 * Oyun kuralları.
 *
 * Motor modülleri (rules, solver, generator, game, i18n, hints) EPP.defs altında fonksiyon olarak tutulur.
 * Böylece puzzle-loader.js ve tests.html bu fonksiyonların kaynağından Web Worker kurabilir;
 * dosya diskten (file://) açıldığında worker için ayrı dosya yüklemek mümkün değildir.
 */
var EPP = window.EPP || {};
EPP.defs = {};

EPP.defs.rules = function (EPP) {
  'use strict';

  // İki kare birbirini engelliyor mu? (satır, sütun, bölge ya da komşuluk)
  function conflicts(n, regions, a, b) {
    if (a === b) return false;
    var ar = Math.floor(a / n), ac = a % n;
    var br = Math.floor(b / n), bc = b % n;
    if (ar === br || ac === bc) return true;
    if (regions[a] === regions[b]) return true;
    return Math.abs(ar - br) === 1 && Math.abs(ac - bc) === 1;
  }

  // Kural bozan penguenlerin kare numaraları.
  function findConflicts(n, regions, penguins) {
    var bad = {};
    for (var i = 0; i < penguins.length; i++) {
      for (var j = i + 1; j < penguins.length; j++) {
        if (conflicts(n, regions, penguins[i], penguins[j])) {
          bad[penguins[i]] = true;
          bad[penguins[j]] = true;
        }
      }
    }
    return Object.keys(bad).map(Number);
  }

  function isSolved(n, regions, penguins) {
    return penguins.length === n && findConflicts(n, regions, penguins).length === 0;
  }

  EPP.Rules = { conflicts: conflicts, findConflicts: findConflicts, isSolved: isSolved };
};
EPP.defs.rules(EPP);
