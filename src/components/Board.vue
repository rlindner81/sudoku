<script setup>
import { ref, watch } from "vue";
import { numbers } from "../util/helper.js";
import Sudoku, { charFromNum, numFromChar } from "../util/Sudoku.js";
import PRNG from "../util/PRNG.js";
import logger from "../util/logger.js";

const props = defineProps({
  size: {
    type: Number,
    required: true,
  },
  seed: {
    type: String,
    required: true,
  },
  grids: {
    type: Array,
    required: true,
  },
  difficultyQuotient: {
    type: Number,
    required: true,
  },
  symbols: {
    type: Array,
    required: true,
  },
});

const board = ref([]);
let prng = null;
let sudoku = null;
let hintGrid = null;
let fullGrid = null;

function countOccurrences(grid, size) {
  const occurrences = Array.from({ length: size + 1 }, () => 0);
  for (const i of numbers(0, grid.length)) {
    occurrences[grid[i]]++;
  }
  return occurrences;
}

function scaleDifficulty(size, difficultyQuotient, targetHintGrid, targetFullGrid) {
  const hintPositions = prng.shuffle(numbers(0, sudoku.cells));
  const hints = targetHintGrid.filter((c) => c !== 0).length;
  let missingHints = Math.ceil(sudoku.cells / difficultyQuotient) - hints;

  const occurrences = countOccurrences(targetHintGrid, size);
  let least = occurrences.indexOf(Math.min(...occurrences));
  for (let i = 0; i < sudoku.cells; i++) {
    const x = hintPositions[i];
    if (targetHintGrid[x] !== 0 || targetFullGrid[x] !== least) {
      continue;
    }
    if (missingHints-- <= 0) {
      break;
    }
    targetHintGrid[x] = targetFullGrid[x];
    occurrences[least]++;
    least = occurrences.indexOf(Math.min(...occurrences));
  }
}

function randomRelabel(state) {
  state.labels ??= prng.shuffle(numbers(1, props.size));
  logger.debug("before relabel", state.grid.map(charFromNum).join(""), state.labels);

  for (let i = 0; i < sudoku.cells; i++) {
    const value = state.grid[i];
    if (value !== 0) {
      state.grid[i] = state.labels[value - 1];
    }
  }

  logger.debug(" after relabel", state.grid.map(charFromNum).join(""));
}

function randomTranspose(state) {
  if (sudoku.width !== sudoku.height) {
    return;
  }
  state.transpose ??= prng.rand() < 0.5;
  logger.debug("before transpose", state.grid.map(charFromNum).join(""), state.transpose);

  if (state.transpose) {
    for (let i = 0; i < props.size; i++) {
      for (let j = 0; j < i; j++) {
        const x = j + props.size * i;
        const y = i + props.size * j;
        [state.grid[x], state.grid[y]] = [state.grid[y], state.grid[x]];
      }
    }
  }

  logger.debug(" after transpose", state.grid.map(charFromNum).join(""));
}

function getPermutationIndices(isRow = true) {
  const width = isRow ? sudoku.width : sudoku.height;
  const height = isRow ? sudoku.height : sudoku.width;
  const indices = [];
  for (let i = 0; i < width; i++) {
    indices.push(prng.shuffle(numbers(i * height, height)));
  }
  return prng.shuffle(indices).flat();
}

function randomRowPermutation(state) {
  state.rows ??= getPermutationIndices(true);
  logger.debug("before row permute", state.grid.map(charFromNum).join(""), state.rows);

  const oldGrid = state.grid.slice();
  for (let i = 0; i < props.size; i++) {
    for (let j = 0; j < props.size; j++) {
      const x = j + props.size * i;
      const y = j + props.size * state.rows[i];
      state.grid[x] = oldGrid[y];
    }
  }

  logger.debug(" after row permute", state.grid.map(charFromNum).join(""));
}

function randomColumnPermutation(state) {
  state.cols ??= getPermutationIndices(false);
  logger.debug("before col permute", state.grid.map(charFromNum).join(""), state.cols);

  const oldGrid = state.grid.slice();
  for (let i = 0; i < props.size; i++) {
    for (let j = 0; j < props.size; j++) {
      const x = j + props.size * i;
      const y = state.cols[j] + props.size * i;
      state.grid[x] = oldGrid[y];
    }
  }

  logger.debug(" after col permute", state.grid.map(charFromNum).join(""));
}

function generate() {
  prng = new PRNG(props.seed);
  sudoku = new Sudoku(props.size, prng);

  const grid = props.grids[Math.floor(prng.rand() * props.grids.length)];
  const hintBoard = sudoku.boardFromGrid(grid);
  const fullBoard = sudoku.searchAnySolution(hintBoard);
  const nextHintGrid = grid.split("").map(numFromChar);
  const nextFullGrid = sudoku.gridFromBoard(fullBoard).split("").map(numFromChar);

  logger.debug("initial hintgrid", nextHintGrid.map(charFromNum).join(""));
  logger.debug("initial fullgrid", nextFullGrid.map(charFromNum).join(""));

  logger.debug("occurrences before scale", countOccurrences(nextHintGrid, props.size));
  scaleDifficulty(props.size, props.difficultyQuotient, nextHintGrid, nextFullGrid);
  logger.debug("occurrences after scale", countOccurrences(nextHintGrid, props.size));
  logger.debug("after scale", nextHintGrid.map(charFromNum).join(""));

  for (const fn of [randomRelabel, randomTranspose, randomRowPermutation, randomColumnPermutation]) {
    const state = {};
    for (const currentGrid of [nextHintGrid, nextFullGrid]) {
      state.grid = currentGrid;
      fn(state);
    }
  }

  logger.debug("final hintgrid", nextHintGrid.map(charFromNum).join(""));
  logger.debug("final fullgrid", nextFullGrid.map(charFromNum).join(""));

  hintGrid = nextHintGrid;
  fullGrid = nextFullGrid;
  board.value = hintGrid.slice();
}

watch(() => [props.size, props.seed, props.difficultyQuotient], generate, { immediate: true });

function getBoardClasses() {
  return ["board", `size-${props.size}`];
}

function getRowClasses(i) {
  return {
    "board-row": true,
    "border-box-top": i !== 0 && i % sudoku.height === 0,
  };
}

function getColumnClasses(j) {
  return {
    "board-column": true,
    "border-box-left": j !== 0 && j % sudoku.width === 0,
  };
}

// NOTE: for consistent square cells, it is either this hack or line-height 0, which causes random problems in the
//       renderer. Print does seem to need the line-height 0 though.
function displayCell(value) {
  if (value === 0) return "\u00a0";
  return value <= props.symbols.length ? props.symbols[value - 1] : value;
}

function solve() {
  board.value = fullGrid.slice();
}

function reset() {
  board.value = hintGrid.slice();
}

defineExpose({ solve, reset });
</script>

<template>
  <table :class="getBoardClasses()">
    <tr v-for="(_, i) in size" :key="i" :class="getRowClasses(i)">
      <td v-for="(__, j) in size" :key="j" :class="getColumnClasses(j)">
        {{ displayCell(board[j + size * i]) }}
      </td>
    </tr>
  </table>
</template>

<style scoped>
.board {
  --border-board: 4px solid black;
  --border-box: 3px solid darkgray;
  --border-square: 2px solid lightgray;

  @media screen and (max-width: 800px) {
    --border-board: 3px solid black;
    --border-box: 2px solid darkgray;
    --border-square: 1px solid lightgray;
  }

  border-collapse: collapse;
  table-layout: fixed;
  vertical-align: middle;
  text-align: center;
  user-select: none;
  font-size: 2vw;

  @media (min-width: 1000px) {
    font-size: 20px;
  }

  &.size-16,
  &.size-15,
  &.size-14 {
    font-size: 3vw;
    @media (min-width: 1000px) {
      font-size: 30px;
    }
  }

  &.size-10,
  &.size-12 {
    font-size: 4vw;
    @media (min-width: 1000px) {
      font-size: 40px;
    }
  }

  &.size-9,
  &.size-8 {
    font-size: 5vw;
    @media (min-width: 1000px) {
      font-size: 50px;
    }
  }

  &.size-6,
  &.size-4 {
    font-size: 10vw;
    @media (min-width: 1000px) {
      font-size: 100px;
    }
  }

  .board-row:first-child .board-column {
    border-top: var(--border-board);
  }

  .board-row .board-column:first-child {
    border-left: var(--border-board);
  }

  .board-row:last-child .board-column {
    border-bottom: var(--border-board);
  }

  .board-row .board-column:last-child {
    border-right: var(--border-board);
  }

  .board-row.border-box-top {
    border-top: var(--border-box);
  }

  .board-row .board-column.border-box-left {
    border-left: var(--border-box);
  }

  .board-row .board-column {
    border: var(--border-square);

    @media print {
      line-height: 0;
    }
  }
}
</style>
