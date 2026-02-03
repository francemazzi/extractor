/**
 * Functional object pick implementation
 * Pure function that creates new objects without mutation
 */

import { curry2 } from "../core/curry";

/**
 * Picks specified keys from an object
 * @param keys - Array of keys to pick
 * @param obj - Source object
 * @returns New object with only picked keys
 * @example
 * pick(['a', 'c'], { a: 1, b: 2, c: 3 }); // { a: 1, c: 3 }
 */
export const pick = <T extends Record<string, unknown>, K extends keyof T>(
  keys: readonly K[],
  obj: T,
): Pick<T, K> => {
  const result = {} as Pick<T, K>;

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (key in obj) {
      result[key] = obj[key];
    }
  }

  return result;
};

/**
 * Curried version of pick
 * @example
 * const pickNameAndAge = pickCurried(['name', 'age']);
 * pickNameAndAge({ name: 'John', age: 30, city: 'NYC' }); // { name: 'John', age: 30 }
 */
export const pickCurried = curry2(pick);

/**
 * Picks keys that satisfy a predicate
 * @param predicate - Function to test each key-value pair
 * @param obj - Source object
 * @returns New object with picked key-value pairs
 * @example
 * pickBy((v) => v > 2, { a: 1, b: 3, c: 4 }); // { b: 3, c: 4 }
 */
export const pickBy = <T extends Record<string, unknown>>(
  predicate: (value: T[keyof T], key: keyof T) => boolean,
  obj: T,
): Partial<T> => {
  const result = {} as Partial<T>;
  const keys = Object.keys(obj) as (keyof T)[];

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (predicate(obj[key], key)) {
      result[key] = obj[key];
    }
  }

  return result;
};

/**
 * Picks all keys of an object except those with undefined values
 * @param obj - Source object
 * @returns New object without undefined values
 * @example
 * pickDefined({ a: 1, b: undefined, c: 3 }); // { a: 1, c: 3 }
 */
export const pickDefined = <T extends Record<string, unknown>>(
  obj: T,
): Partial<T> => {
  return pickBy((value) => value !== undefined, obj);
};

/**
 * Picks all keys of an object except those with null or undefined values
 * @param obj - Source object
 * @returns New object without null or undefined values
 * @example
 * pickNonNullable({ a: 1, b: null, c: 3, d: undefined }); // { a: 1, c: 3 }
 */
export const pickNonNullable = <T extends Record<string, unknown>>(
  obj: T,
): Partial<T> => {
  return pickBy((value) => value !== null && value !== undefined, obj);
};
