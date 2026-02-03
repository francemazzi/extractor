/**
 * Functional filter implementation
 * Pure function that creates a new array without mutating the original
 */

import type { Predicate } from "../types";
import { curry2 } from "../core/curry";

/**
 * Filters an array based on a predicate
 * @param predicate - Function that returns true for elements to keep
 * @param array - Input array
 * @returns New array with filtered values
 * @example
 * filter(x => x > 2, [1, 2, 3, 4]); // [3, 4]
 */
export const filter = <T>(
  predicate: Predicate<T>,
  array: readonly T[],
): T[] => {
  const result: T[] = [];
  for (let i = 0; i < array.length; i++) {
    if (predicate(array[i])) {
      result.push(array[i]);
    }
  }
  return result;
};

/**
 * Curried version of filter
 * @example
 * const onlyEvens = filterCurried((x: number) => x % 2 === 0);
 * onlyEvens([1, 2, 3, 4]); // [2, 4]
 */
export const filterCurried = curry2(filter);

/**
 * Filters with index
 * @param predicate - Function that receives value and index
 * @param array - Input array
 * @returns New array with filtered values
 * @example
 * filterWithIndex((x, i) => i % 2 === 0, [10, 20, 30, 40]); // [10, 30]
 */
export const filterWithIndex = <T>(
  predicate: (value: T, index: number) => boolean,
  array: readonly T[],
): T[] => {
  const result: T[] = [];
  for (let i = 0; i < array.length; i++) {
    if (predicate(array[i], i)) {
      result.push(array[i]);
    }
  }
  return result;
};

/**
 * Rejects elements that match the predicate (inverse of filter)
 * @param predicate - Function that returns true for elements to reject
 * @param array - Input array
 * @returns New array without rejected values
 * @example
 * reject(x => x > 2, [1, 2, 3, 4]); // [1, 2]
 */
export const reject = <T>(
  predicate: Predicate<T>,
  array: readonly T[],
): T[] => {
  return filter((value) => !predicate(value), array);
};

/**
 * Partitions an array into two arrays based on a predicate
 * @param predicate - Function to test elements
 * @param array - Input array
 * @returns Tuple of [matching, non-matching] arrays
 * @example
 * partition(x => x > 2, [1, 2, 3, 4]); // [[3, 4], [1, 2]]
 */
export const partition = <T>(
  predicate: Predicate<T>,
  array: readonly T[],
): [T[], T[]] => {
  const matching: T[] = [];
  const nonMatching: T[] = [];

  for (let i = 0; i < array.length; i++) {
    if (predicate(array[i])) {
      matching.push(array[i]);
    } else {
      nonMatching.push(array[i]);
    }
  }

  return [matching, nonMatching];
};
