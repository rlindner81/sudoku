<script setup>
import { onMounted, onUnmounted, ref, useTemplateRef, watch } from "vue";
import Board from "../components/Board.vue";

import gridspack from "../data/gridspack.json";
import difficulties from "../data/difficulties.json";
// https://unicode-table.com/en/blocks/miscellaneous-symbols-and-pictographs/
// https://emojipedia.org/nature/
import symbolspack from "../data/symbolspack.json";

const DEFAULT_SIZE = 9;
const DEFAULT_DIFFICULTY = "hard";
const DEFAULT_SYMBOLS = "alphanum";
const SEED_RE = /^\d{8}$/;

const sizes = Object.keys(gridspack).map((s) => Number.parseInt(s, 10));
const difficultyKeys = Object.keys(difficulties);
const symbolsKeys = Object.keys(symbolspack);

function randomSeed() {
  return Math.random().toString().slice(2, 10);
}

function readQueryFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawSize = Number.parseInt(params.get("size"), 10);
  const rawDifficulty = params.get("difficulty");
  const rawSymbols = params.get("symbols");
  const rawSeed = params.get("seed");

  const resolved = {
    size: sizes.includes(rawSize) ? rawSize : DEFAULT_SIZE,
    difficulty: difficultyKeys.includes(rawDifficulty) ? rawDifficulty : DEFAULT_DIFFICULTY,
    symbols: symbolsKeys.includes(rawSymbols) ? rawSymbols : DEFAULT_SYMBOLS,
    seed: rawSeed && SEED_RE.test(rawSeed) ? rawSeed : randomSeed(),
  };

  const changed =
    params.get("size") !== String(resolved.size) ||
    params.get("difficulty") !== resolved.difficulty ||
    params.get("symbols") !== resolved.symbols ||
    params.get("seed") !== resolved.seed;

  return { resolved, changed };
}

function buildSearchString(state) {
  const params = new URLSearchParams({
    size: String(state.size),
    difficulty: state.difficulty,
    symbols: state.symbols,
    seed: state.seed,
  });
  return `?${params.toString()}`;
}

const initial = readQueryFromUrl();
const size = ref(initial.resolved.size);
const difficulty = ref(initial.resolved.difficulty);
const symbols = ref(initial.resolved.symbols);
const seed = ref(initial.resolved.seed);

const boardRef = useTemplateRef("board");

if (initial.changed) {
  window.history.replaceState(null, "", buildSearchString(initial.resolved));
}

function syncUrl(method = "pushState") {
  const search = buildSearchString({
    size: size.value,
    difficulty: difficulty.value,
    symbols: symbols.value,
    seed: seed.value,
  });
  if (window.location.search !== search) {
    window.history[method](null, "", search);
  }
}

watch([size, difficulty, symbols], () => {
  syncUrl("pushState");
});

function onPopState() {
  const { resolved } = readQueryFromUrl();
  size.value = resolved.size;
  difficulty.value = resolved.difficulty;
  symbols.value = resolved.symbols;
  seed.value = resolved.seed;
}

onMounted(() => {
  window.addEventListener("popstate", onPopState);
});

onUnmounted(() => {
  window.removeEventListener("popstate", onPopState);
});

function onClickNew() {
  seed.value = randomSeed();
  syncUrl("pushState");
}

function onClickPrint() {
  window.print();
}
</script>

<template>
  <div class="sudoku">
    <header>
      <nav class="navbar no-print">
        <div class="container">
          <span class="navbar-brand">{{ difficulty }} Sudoku {{ seed }}</span>
        </div>
      </nav>
    </header>

    <main class="container">
      <div class="print-only print-header">
        <h1>{{ difficulty }} Sudoku {{ seed }}</h1>
      </div>

      <div class="controls no-print">
        <button type="button" class="btn" @click="onClickNew">New</button>

        <select v-model="size" name="size" class="btn" aria-label="Board size">
          <option v-for="s in sizes" :key="s" :value="s">Size {{ s }}</option>
        </select>

        <select v-model="difficulty" name="difficulty" class="btn" aria-label="Difficulty">
          <option v-for="d in difficultyKeys" :key="d" :value="d">{{ d }}</option>
        </select>

        <select v-model="symbols" name="symbols" class="btn" aria-label="Symbols">
          <option v-for="s in symbolsKeys" :key="s" :value="s">{{ s }}</option>
        </select>

        <button type="button" class="btn" @click="boardRef?.solve()">Solve</button>
        <button type="button" class="btn" @click="boardRef?.reset()">Reset</button>
        <button type="button" class="btn" @click="onClickPrint">Print</button>
      </div>

      <div class="board-wrapper">
        <Board
          ref="board"
          class="board"
          :size="size"
          :seed="seed"
          :grids="gridspack[size]"
          :difficulty-quotient="difficulties[difficulty]"
          :symbols="symbolspack[symbols]"
        />
      </div>
    </main>
  </div>
</template>

<style scoped>
.navbar {
  background-color: var(--color-dark);
  padding-block: 0.75rem;
}

.navbar-brand {
  color: var(--color-white);
  font-size: 1.25rem;
  text-transform: capitalize;
}

.print-header {
  padding-block: 1.5rem;

  h1 {
    margin: 0;
    text-transform: capitalize;
  }
}

.controls {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.75rem;
  padding-top: 1rem;
  padding-bottom: 0.5rem;

  @media (max-width: 720px) {
    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  }
}

.btn {
  display: inline-block;
  width: 100%;
  padding: 0.375rem 0.75rem;
  font: inherit;
  color: var(--color-white);
  text-align: center;
  text-transform: capitalize;
  background-color: var(--color-primary);
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0));
  border: 1px solid var(--color-primary);
  border-radius: 0.375rem;
  cursor: pointer;
  transition:
    background-color 0.15s ease-in-out,
    border-color 0.15s ease-in-out;

  &:hover {
    background-color: var(--color-primary-hover);
    border-color: var(--color-primary-hover);
  }

  &:active {
    background-color: var(--color-primary-active);
    border-color: var(--color-primary-active);
  }
}

.board-wrapper {
  width: 100%;
  aspect-ratio: 1;
  padding-block: 0.5rem;

  .board {
    width: 100%;
    height: 100%;
  }
}
</style>
