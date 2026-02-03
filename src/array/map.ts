/**
 * Functional map implementation
 * Pure function that creates a new array without mutating the original
 */

import type { UnaryFn } from "../types";
import { curry2 } from "../core/curry";

/**
 * Maps over an array with a transformation function
 * @param fn - Transformation function
 * @param array - Input array
 * @returns New array with transformed values
 * @example
 * map(x => x * 2, [1, 2, 3]); // [2, 4, 6]
 */
export const map = <T, R>(fn: UnaryFn<T, R>, array: readonly T[]): R[] => {
  const result: R[] = [];
  for (let i = 0; i < array.length; i++) {
    result.push(fn(array[i]));
  }
  return result;
};

/**
 * Curried version of map
 * @example
 * const double = mapCurried((x: number) => x * 2);
 * double([1, 2, 3]); // [2, 4, 6]
 */
export const mapCurried = curry2(map);

/**
 * Maps with index
 * @param fn - Transformation function that receives value and index
 * @param array - Input array
 * @returns New array with transformed values
 * @example
 * mapWithIndex((x, i) => x + i, [10, 20, 30]); // [10, 21, 32]
 */
export const mapWithIndex = <T, R>(
  fn: (value: T, index: number) => R,
  array: readonly T[],
): R[] => {
  const result: R[] = [];
  for (let i = 0; i < array.length; i++) {
    result.push(fn(array[i], i));
  }
  return result;
};

/**
 * Maps over nested arrays (one level deep)
 * @param fn - Transformation function
 * @param arrays - Array of arrays
 * @returns New array of arrays with transformed values
 * @example
 * mapNested(x => x * 2, [[1, 2], [3, 4]]); // [[2, 4], [6, 8]]
 */
export const mapNested = <T, R>(
  fn: UnaryFn<T, R>,
  arrays: readonly (readonly T[])[],
): R[][] => {
  return map((innerArray) => map(fn, innerArray), arrays);
};
