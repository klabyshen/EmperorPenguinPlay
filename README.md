# EmperorPenguinPlay

**[Play it in your browser](https://klabyshen.github.io/EmperorPenguinPlay/)** | [All my games](https://klabyshen.github.io/)

A logic puzzle for the browser, in English and Turkish. Place one emperor penguin in every row, column and coloured ice region. No two penguins may touch, not even diagonally.

[![EmperorPenguinPlay board](assets/preview.png)](https://klabyshen.github.io/EmperorPenguinPlay/)

## Features

- Unlimited puzzles, generated in the browser. Each one has a single solution that can be reached without guessing.
- Seven board sizes (6×6 to 12×12) and three difficulty levels, chosen independently. Difficulty depends on the logic a puzzle requires, not on the size of the board.
- Hints that explain the next logical step.
- Undo, redo, drag to mark, optional automatic marks, timer and statistics.
- Mouse, touch and keyboard controls, with light and dark themes.

## Run it

Play it online at the link above, or open `index.html` in a browser. There is nothing to install or build, and it works offline.

Open `tests.html` to run the tests. They generate 840 puzzles and check that each has one solution, matches its difficulty level and can be finished using hints alone. The test output is in Turkish.

## How it works

Plain HTML, CSS and JavaScript, with no dependencies.

| File | Role |
|---|---|
| `js/rules.js` | Game rules |
| `js/solver.js` | Solution search, and a logic solver that sets difficulty and finds hints |
| `js/generator.js` | Puzzle generation |
| `js/puzzle-loader.js` | Runs the generator in a Web Worker and prepares the next puzzle in advance |
| `js/game-state.js` | Game state and undo history |
| `js/hints.js`, `js/translations.js` | Hint explanations and all interface text in both languages |
| `js/storage.js` | Settings, statistics and the current game, kept in the browser |
| `js/interface.js`, `js/ice-frame.js` | Drawing and input, and the ice around the panels |

## Türkçe

Her satıra, sütuna ve renkli buz bölgesine bir imparator penguen yerleştirdiğiniz mantık bulmacası. Penguenler çaprazdan bile birbirine değemez. [Tarayıcıda hemen oynayın](https://klabyshen.github.io/EmperorPenguinPlay/); dil sağ üstten TR / EN olarak değişir.
