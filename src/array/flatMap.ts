/**
 * Functional flatMap implementation
 * Pure function that maps and flattens arrays
 */

import type { UnaryFn } from '../types';
import { curry2 } from '../core/curry';

/**
 * Maps and flattens an array (one level deep)
 * @param fn - Function that returns an array
 * @param array - Input array
 * @returns New flattened array
 * @example
 * flatMap(x => [x, x * 2], [1, 2]); // [1, 2, 2, 4]
 */
export const flatMap = <T, R>(
  fn: UnaryFn<T, R[]>,
  array: readonly T[]
): R[] => {
  const result: R[] = [];
  for (let i = 0; i < array.length; i++) {
    const mapped = fn(array[i]);
    for (let j = 0; j < mapped.length; j++) {
      result.push(mapped[j]);
    }
  }
  return result;
};

/**
 * Curried version of flatMap
 * @example
 * const duplicate = flatMapCurried((x: number) => [x, x]);
 * duplicate([1, 2, 3]); // [1, 1, 2, 2, 3, 3]
 */
export const flatMapCurried = curry2(flatMap);

/**
 * Flattens an array one level deep
 * @param array - Nested array
 * @returns Flattened array
 * @example
 * flatten([[1, 2], [3, 4]]); // [1, 2, 3, 4]
 */
export const flatten = <T>(array: readonly (readonly T[])[]): T[] => {
  return flatMap((x) => [...x], array);
};

/**
 * Deeply flattens a nested array structure
 * @param array - Deeply nested array
 * @returns Completely flattened array
 * @example
 * flattenDeep([[1, [2]], [3, [4, [5]]]]); // [1, 2, 3, 4, 5]
 */
export const flattenDeep = <T>(array: unknown[]): T[] => {
  const result: T[] = [];
  
  const flattenRecursive = (arr: unknown[]): void => {
    for (let i = 0; i < arr.length; i++) {
      if (Array.isArray(arr[i])) {
        flattenRecursive(arr[i] as unknown[]);
      } else {
        result.push(arr[i] as T);
      }
    }
  };
  
  flattenRecursive(array);
  return result;
};

/**
 * Compacts an array by removing falsy values
 * @param array - Input array
 * @returns Array without falsy values
 * @example
 * compact([0, 1, false, 2, '', 3, null, undefined]); // [1, 2, 3]
 */
export const compact = <T>(array: readonly (T | null | undefined | false | 0 | '')[]): T[] => {
  const result: T[] = [];
  for (let i = 0; i < array.length; i++) {
    if (array[i]) {
      result.push(array[i] as T);
    }
  }
  return result;
};

/**
 * Removes duplicate values from an array
 * @param array - Input array
 * @returns Array with unique values
 * @example
 * unique([1, 2, 2, 3, 1, 4]); // [1, 2, 3, 4]
 */
export const unique = <T>(array: readonly T[]): T[] => {
  const seen = new Set<T>();
  const result: T[] = [];
  
  for (let i = 0; i < array.length; i++) {
    if (!seen.has(array[i])) {
      seen.add(array[i]);
      result.push(array[i]);
    }
  }
  
  return result;
};
