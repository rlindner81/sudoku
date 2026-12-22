/**
 * Note:
 * The `boardSize = boxWidth * boxHeight` are the main variables. Prime board sizes lead to boring/easy boards, so we
 * will ignore these.
 *
 * For example: `boardSize = 6 = 3 * 2 = boxWidth * boxHeight` looks as follows.
 *
 *   -----------------
 *   | 1 2 3 | 4 5 6 |
 *   | 4 5 6 | 1 2 3 |
 *   -----------------
 *   | 2 3 1 | 5 6 4 |
 *   | 5 6 4 | 2 3 1 |
 *   -----------------
 *   | 3 1 2 | 6 4 5 |
 *   | 6 4 5 | 3 1 2 |
 *   -----------------
 *
 */
import { numbers } from "./helper.js";

const EMPTY_CHAR = ".";
const HINT_QUOTIENT = 1 / 4;
const SEARCH_RECURSION_LIMIT = 2;
const SPREAD_LIMIT = 3;

/**
 * Given a number 0,1,..,[size] return the appropriate char '.','1',...,'9','A',... for the grid notation.
 */
export function charFromNum(i) {
  return i === 0 ? EMPTY_CHAR : i < 10 ? String.fromCharCode(i + 48) : String.fromCharCode(i + 55);
}

/**
 * Given a char '.','1',...,'9','A',... from the grid notation, return the corresponding number.
 */
export function numFromChar(c) {
  const i = c.charCodeAt(0);
  return c === EMPTY_CHAR ? 0 : 48 < i && i < 58 ? i - 48 : 65 <= i ? i - 55 : null;
}

/**
 * Easy check if a size is valid, i.e., not prime.
 */
export function isValidSize(size) {
  for (let i = 2, s = Math.sqrt(size); i <= s; i++) {
    if (size % i === 0) return true;
  }
  return false;
}

function clearAtPos(grid, pos) {
  return grid.slice(0, pos) + EMPTY_CHAR + grid.slice(pos + 1);
}

/**
 * Generate all static information about a Sudoku board given its size.
 */
export default class Sudoku {
  constructor(size, prng) {
    this.size = size;
    this.prng = prng;
    this.width = this.#widthForSize();
    this.height = this.size / this.width;
    this.cells = this.size * this.size;
    this.hints = this.#hintsForSize();
    this.empties = this.cells - this.hints;

    this.chars = numbers(1, this.size).map(charFromNum).join("");

    this.peersForPosition = [];
    this.unitsForPosition = [];
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const index = x + y * this.size;
        const row = numbers(y * this.size, this.size).filter((i) => i !== index);
        const column = numbers(x, this.size, this.size).filter((i) => i !== index);
        const box = this.#boxPositions(Math.floor(x / this.width), Math.floor(y / this.height)).filter(
          (i) => i !== index,
        );
        const sortedIndices = [...new Set([...row, ...column, ...box])].toSorted((a, b) => a - b);
        this.unitsForPosition.push([row, column, box]);
        this.peersForPosition.push(sortedIndices);
      }
    }
  }

  toString() {
    return `size ${this.size} = ${this.width}x${this.height} | hints ${this.hints}`;
  }

  /**
   * The appropriate box width for a given board size. Should be the smallest number bigger than the square root of the
   * size that is also a divisor.
   */
  #widthForSize() {
    for (let i = Math.ceil(Math.sqrt(this.size)); i < this.size; i++) {
      if (this.size % i === 0) {
        return i;
      }
    }
    return this.size;
  }

  /**
   * The appropriate minimal number of hints for a given board size. This is just guess work. Known minimals are:
   * Size: 4 => Hints: 4
   * Size: 9 => Hints: 17
   */
  #hintsForSize() {
    return Math.ceil(this.size * this.size * HINT_QUOTIENT);
  }

  #boxPositions(offsetX, offsetY) {
    const indices = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        indices.push(x + offsetX * this.width + (y + offsetY * this.height) * this.size);
      }
    }
    return indices;
  }

  /**
   * Return the board associated with a given grid by assigning all non-empty fields.
   */
  boardFromGrid(grid) {
    let board = {};
    for (let i = 0; i < this.cells; i++) {
      board[i] = this.chars;
    }
    for (let i = 0; i < this.cells; i++) {
      if (grid[i] !== EMPTY_CHAR) {
        board = this.assign(board, i, grid[i]);
        if (board === null) {
          return null;
        }
      }
    }
    return board;
  }

  /**
   * Return the grid associated with a board. Only cells with a unique value will be non-empty in the grid.
   */
  gridFromBoard(board) {
    return Array.from({ length: this.cells }, (_, i) => (board[i].length === 1 ? board[i] : EMPTY_CHAR)).join("");
  }

  /**
   * Assign char c to board[position] by eliminating all remaining values.
   */
  assign(board, position, c) {
    const remainingValues = board[position].replace(c, "");
    for (let i = 0; i < remainingValues.length; i++) {
      board = this.eliminate(board, position, remainingValues[i]);
      if (board === null) {
        return null;
      }
    }
    return board;
  }

  /**
   * Eliminate char c from board[position] and propagate appropriately.
   */
  eliminate(board, position, c) {
    if (!board[position].includes(c)) {
      return board;
    }
    board[position] = board[position].replace(c, "");

    // Nothing remaining means the board was not solvable
    if (board[position].length === 0) {
      return null;
    }

    // Only one value remaining means we can remove this for all peers
    if (board[position].length === 1) {
      const c2 = board[position];
      const peers = this.peersForPosition[position];
      for (const peer of peers) {
        board = this.eliminate(board, peer, c2);
        if (board === null) {
          return null;
        }
      }
    }

    // Check if c is the only remaining option in any of the units (row, column, or box)
    const units = this.unitsForPosition[position];
    for (const unit of units) {
      const cPositions = unit.filter((p) => board[p].includes(c));
      if (cPositions.length === 0) {
        return null;
      }
      if (cPositions.length === 1) {
        return this.assign(board, cPositions[0], c);
      }
    }
    return board;
  }

  /**
   * Given a board find out if it is solved and find the "search" position with the least number of values > 1.
   */
  searchInfoFromBoard(board) {
    let minValuesLength = this.size;
    let maxValuesLength = 0;
    let spread = this.size + 1;
    let position = null;
    for (let j = 0; j < this.cells; j++) {
      const valueLength = board[j].length;
      if (valueLength < minValuesLength) {
        minValuesLength = valueLength;
      }
      if (maxValuesLength < valueLength) {
        maxValuesLength = valueLength;
      }
      if (1 < valueLength && valueLength < spread) {
        spread = valueLength;
        position = j;
      }
    }
    const solved = minValuesLength === 1 && maxValuesLength === 1;
    return { solved, position, spread };
  }

  /**
   * Starting from a given board, find any valid solution.
   */
  searchAnySolution(board, depthLimit = -1, depth = 0) {
    if (board === null) {
      return null;
    }
    if (0 <= depthLimit && depthLimit < depth) {
      return board;
    }

    const searchInfo = this.searchInfoFromBoard(board);
    if (searchInfo.solved) {
      return board;
    }
    const searchValues = this.prng.shuffle(board[searchInfo.position].split(""));
    for (const value of searchValues) {
      let newBoard = this.assign({ ...board }, searchInfo.position, value);
      if (newBoard === null) {
        continue;
      }
      newBoard = this.searchAnySolution(newBoard, depthLimit, depth + 1);
      if (newBoard !== null) {
        return newBoard;
      }
    }
    return null;
  }

  generateFullGrid() {
    const baseGrid =
      this.prng.shuffle(numbers(1, this.size).map(charFromNum)).join("") + EMPTY_CHAR.repeat(this.cells - this.size);
    const baseBoard = this.boardFromGrid(baseGrid);
    const solution = this.searchAnySolution(baseBoard);
    return this.gridFromBoard(solution);
  }

  gridHasUniqueSolution(grid) {
    const board = this.boardFromGrid(grid);
    const fullBoard = this.searchAnySolution(board);
    const fullGrid = this.gridFromBoard(fullBoard);
    return this.hasUniqueSolution(board, fullGrid);
  }

  hasUniqueSolution(board, fullGrid, depth = 0) {
    const { solved, position, spread } = this.searchInfoFromBoard(board);
    if (solved) {
      return true;
    }
    if (SPREAD_LIMIT < spread) {
      console.log("hit spread limit at", spread);
      return false;
    }

    const realValue = fullGrid[position];
    const remainingValues = board[position].replace(realValue, "");
    for (const c of remainingValues) {
      const newBoard = this.assign({ ...board }, position, c);
      const solution = this.searchAnySolution(newBoard, SEARCH_RECURSION_LIMIT);
      if (solution !== null) {
        return false;
      }
    }

    board = this.assign(board, position, realValue);
    return this.hasUniqueSolution(board, fullGrid, depth + 1);
  }

  generateHintGrid(attempts) {
    const fullGrid = this.generateFullGrid();
    let positions = this.prng.shuffle(numbers(0, this.cells));
    let grid = fullGrid;

    for (let attempt = 0; attempt < attempts; attempt++) {
      if (positions.length <= this.hints) {
        return grid;
      }
      const newGrid = clearAtPos(grid, positions[0]);
      const board = this.boardFromGrid(newGrid);
      if (this.hasUniqueSolution(board, fullGrid)) {
        attempt = 0;
        attempts = Math.floor(attempts * (1 + 3 * Math.pow(this.hints / positions.length, 10)));
        grid = newGrid;
        positions = positions.slice(1);
      } else {
        positions = this.prng.shuffle(positions);
        attempt++;
      }
    }
    return null;
  }
}
