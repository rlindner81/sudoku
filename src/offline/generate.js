import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

import Counter from "../util/Counter.js";
import Sudoku, { isValidSize } from "../util/Sudoku.js";
import PRNG from "../util/PRNG.js";

const { values } = parseArgs({
  options: {
    size: { type: "string" },
    count: { type: "string" },
    attempts: { type: "string" },
    filename: { type: "string" },
  },
});

const successCounter = new Counter("success");

const size = Number.parseInt(values.size, 10) || 10;
const count = Number.parseInt(values.count, 10) || 20;
const attempts = Number.parseInt(values.attempts, 10) || 5000;
const filename = values.filename || `newGrids${size}.json`;

const prng = new PRNG("42");
const sudoku = new Sudoku(size, prng);

function generateGrids() {
  const boardPacks = {};
  if (!isValidSize(size)) {
    return;
  }
  console.log("solver", sudoku.toString());

  const solutions = [];
  for (let i = 0; i < count;) {
    const grid = sudoku.generateHintGrid(attempts);
    if (grid !== null) {
      successCounter.log();
      i++;
      solutions.push(grid);
      boardPacks[size] = solutions;
      writeFileSync(filename, JSON.stringify(boardPacks, null, 2));
    }
  }
}

generateGrids();
