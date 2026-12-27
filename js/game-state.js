/* Oyun durumu: işaretler, geri alma, süre. Ekranla ilgisi yoktur, tek başına test edilir. */
EPP.defs.game = function (EPP) {
  'use strict';

  var EMPTY = 0, CROSS = 1, PENGUIN = 2;

  function Game(puzzle, saved) {
    saved = saved || {};
    this.puzzle = puzzle;
    this.n = puzzle.n;
    this.marks = saved.marks ? saved.marks.slice() : new Array(puzzle.n * puzzle.n).fill(EMPTY);
    this.elapsed = saved.elapsed || 0;
    this.hints = saved.hints || 0;
    this.done = !!saved.done;
    this.undoStack = [];
    this.redoStack = [];
    this.stroke = null;
  }

  Game.prototype.penguins = function () {
    var out = [];
    this.marks.forEach(function (m, i) { if (m === PENGUIN) out.push(i); });
    return out;
  };

  Game.prototype.crosses = function () {
    var out = [];
    this.marks.forEach(function (m, i) { if (m === CROSS) out.push(i); });
    return out;
  };

  Game.prototype.hasProgress = function () {
    return !this.done && this.marks.some(function (m) { return m !== EMPTY; });
  };

  Game.prototype.conflicts = function () {
    return EPP.Rules.findConflicts(this.n, this.puzzle.regions, this.penguins());
  };

  // Penguenlerin elediği boş kareler. Kaydedilmez, her seferinde hesaplanır;
  // böylece penguen kaldırılınca otomatik X'ler de kendiliğinden kalkar.
  Game.prototype.attacked = function () {
    var self = this, qs = this.penguins();
    return this.marks.map(function (m, i) {
      return m === EMPTY && qs.some(function (q) { return EPP.Rules.conflicts(self.n, self.puzzle.regions, q, i); });
    });
  };

  // Tüm değişiklikler buradan geçer: geri alma kaydı ve kazanma kontrolü tek yerde.
  Game.prototype.change = function (fn) {
    if (this.done) return false;
    var before = this.marks.slice();
    fn(this.marks);
    return this.commit(before);
  };

  Game.prototype.commit = function (before) {
    if (before.join('') === this.marks.join('')) return false;
    this.undoStack.push(before);
    this.redoStack = [];
    this.done = EPP.Rules.isSolved(this.n, this.puzzle.regions, this.penguins());
    return true;
  };

  // boş -> X -> penguen -> boş. Otomatik X görünen kare X sayılır, doğrudan penguene geçer.
  Game.prototype.tap = function (cell, autoCross) {
    var looksCrossed = this.marks[cell] === CROSS || (autoCross && this.attacked()[cell]);
    return this.change(function (m) {
      m[cell] = m[cell] === PENGUIN ? EMPTY : looksCrossed ? PENGUIN : CROSS;
    });
  };

  Game.prototype.toggle = function (cell, mark) {
    return this.change(function (m) { m[cell] = m[cell] === mark ? EMPTY : mark; });
  };

  Game.prototype.set = function (cells, mark) {
    return this.change(function (m) { cells.forEach(function (c) { m[c] = mark; }); });
  };

  Game.prototype.clear = function () {
    return this.change(function (m) { m.fill(EMPTY); });
  };

  // Sürükleme: bütün hareket tek bir geri alma adımıdır.
  Game.prototype.beginStroke = function (cell, autoCross) {
    if (this.done) return;
    this.stroke = {
      before: this.marks.slice(),
      erase: this.marks[cell] === CROSS,
      skip: autoCross ? this.attacked() : []
    };
    this.strokeOver(cell);
  };

  Game.prototype.strokeOver = function (cell) {
    var s = this.stroke;
    if (!s) return;
    if (s.erase && this.marks[cell] === CROSS) this.marks[cell] = EMPTY;
    else if (!s.erase && this.marks[cell] === EMPTY && !s.skip[cell]) this.marks[cell] = CROSS;
  };

  Game.prototype.endStroke = function () {
    var s = this.stroke;
    this.stroke = null;
    return s ? this.commit(s.before) : false;
  };

  Game.prototype.undo = function () { return this.travel(this.undoStack, this.redoStack); };
  Game.prototype.redo = function () { return this.travel(this.redoStack, this.undoStack); };
  Game.prototype.travel = function (from, to) {
    if (this.done || this.stroke || !from.length) return false;
    to.push(this.marks.slice());
    this.marks = from.pop();
    return true;
  };

  Game.prototype.serialize = function () {
    return { puzzle: this.puzzle, marks: this.marks, elapsed: Math.round(this.elapsed), hints: this.hints, done: this.done };
  };

  Game.EMPTY = EMPTY;
  Game.CROSS = CROSS;
  Game.PENGUIN = PENGUIN;
  EPP.Game = Game;
};
EPP.defs.game(EPP);
