/**
 * Returns an array of numbers from start with a given length, incremented by step.
 *
 * Usage: numbers(0, 3)    -> [0, 1, 2]
 *        numbers(1, 3)    -> [1, 2, 3]
 *        numbers(1, 3, 2) -> [1, 3, 5]
 */
export function numbers(start, length, step = 1) {
  return Array.from({ length }, (_, i) => start + i * step);
}
