/**
 * Functional reduce implementation
 * Pure function for aggregating array values
 */

import type { Reducer } from "../types";
import { curry3 } from "../core/curry";

/**
 * Reduces an array to a single value
 * @param reducer - Function that combines accumulator and current value
 * @param initial - Initial accumulator value
 * @param array - Input array
 * @returns Final accumulated value
 * @example
 * reduce((acc, x) => acc + x, 0, [1, 2, 3]); // 6
 */
export const reduce = <T, R>(
  reducer: Reducer<T, R>,
  initial: R,
  array: readonly T[],
): R => {
  let accumulator = initial;
  for (let i = 0; i < array.length; i++) {
    accumulator = reducer(accumulator, array[i]);
  }
  return accumulator;
};

/**
 * Curried version of reduce
 * @example
 * const sum = reduceCurried((acc: number, x: number) => acc + x, 0);
 * sum([1, 2, 3]); // 6
 */
export const reduceCurried = curry3(reduce);

/**
 * Reduces from right to left
 * @param reducer - Function that combines accumulator and current value
 * @param initial - Initial accumulator value
 * @param array - Input array
 * @returns Final accumulated value
 * @example
 * reduceRight((acc, x) => acc - x, 0, [1, 2, 3]); // -6
 */
export const reduceRight = <T, R>(
  reducer: Reducer<T, R>,
  initial: R,
  array: readonly T[],
): R => {
  let accumulator = initial;
  for (let i = array.length - 1; i >= 0; i--) {
    accumulator = reducer(accumulator, array[i]);
  }
  return accumulator;
};

/**
 * Reduces with index
 * @param reducer - Function that receives accumulator, value, and index
 * @param initial - Initial accumulator value
 * @param array - Input array
 * @returns Final accumulated value
 * @example
 * reduceWithIndex((acc, x, i) => acc + x * i, 0, [1, 2, 3]); // 8
 */
export const reduceWithIndex = <T, R>(
  reducer: (accumulator: R, value: T, index: number) => R,
  initial: R,
  array: readonly T[],
): R => {
  let accumulator = initial;
  for (let i = 0; i < array.length; i++) {
    accumulator = reducer(accumulator, array[i], i);
  }
  return accumulator;
};

/**
 * Scans an array (like reduce but returns all intermediate values)
 * @param reducer - Function that combines accumulator and current value
 * @param initial - Initial accumulator value
 * @param array - Input array
 * @returns Array of all intermediate accumulated values
 * @example
 * scan((acc, x) => acc + x, 0, [1, 2, 3]); // [0, 1, 3, 6]
 */
export const scan = <T, R>(
  reducer: Reducer<T, R>,
  initial: R,
  array: readonly T[],
): R[] => {
  const result: R[] = [initial];
  let accumulator = initial;

  for (let i = 0; i < array.length; i++) {
    accumulator = reducer(accumulator, array[i]);
    result.push(accumulator);
  }

  return result;
};
