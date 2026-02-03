/**
 * Functional object omit implementation
 * Pure function that creates new objects without mutation
 */

import { curry2 } from "../core/curry";

/**
 * Omits specified keys from an object
 * @param keys - Array of keys to omit
 * @param obj - Source object
 * @returns New object without omitted keys
 * @example
 * omit(['b'], { a: 1, b: 2, c: 3 }); // { a: 1, c: 3 }
 */
export const omit = <T extends Record<string, unknown>, K extends keyof T>(
  keys: readonly K[],
  obj: T,
): Omit<T, K> => {
  const keysToOmit = new Set(keys);
  const result = {} as Omit<T, K>;
  const allKeys = Object.keys(obj) as (keyof T)[];

  for (let i = 0; i < allKeys.length; i++) {
    const key = allKeys[i];
    if (!keysToOmit.has(key as K)) {
      (result as Record<string, unknown>)[key as string] = obj[key];
    }
  }

  return result;
};

/**
 * Curried version of omit
 * @example
 * const omitPassword = omitCurried(['password']);
 * omitPassword({ name: 'John', password: '123' }); // { name: 'John' }
 */
export const omitCurried = curry2(omit);

/**
 * Omits keys that satisfy a predicate
 * @param predicate - Function to test each key-value pair
 * @param obj - Source object
 * @returns New object without omitted key-value pairs
 * @example
 * omitBy((v) => v < 3, { a: 1, b: 3, c: 4 }); // { b: 3, c: 4 }
 */
export const omitBy = <T extends Record<string, unknown>>(
  predicate: (value: T[keyof T], key: keyof T) => boolean,
  obj: T,
): Partial<T> => {
  const result = {} as Partial<T>;
  const keys = Object.keys(obj) as (keyof T)[];

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (!predicate(obj[key], key)) {
      result[key] = obj[key];
    }
  }

  return result;
};

/**
 * Omits all keys with undefined values
 * @param obj - Source object
 * @returns New object without undefined values
 * @example
 * omitUndefined({ a: 1, b: undefined, c: 3 }); // { a: 1, c: 3 }
 */
export const omitUndefined = <T extends Record<string, unknown>>(
  obj: T,
): Partial<T> => {
  return omitBy((value) => value === undefined, obj);
};

/**
 * Omits all keys with null or undefined values
 * @param obj - Source object
 * @returns New object without null or undefined values
 * @example
 * omitNullable({ a: 1, b: null, c: 3, d: undefined }); // { a: 1, c: 3 }
 */
export const omitNullable = <T extends Record<string, unknown>>(
  obj: T,
): Partial<T> => {
  return omitBy((value) => value === null || value === undefined, obj);
};

/**
 * Omits all keys with falsy values
 * @param obj - Source object
 * @returns New object without falsy values
 * @example
 * omitFalsy({ a: 1, b: 0, c: '', d: false, e: null }); // { a: 1 }
 */
export const omitFalsy = <T extends Record<string, unknown>>(
  obj: T,
): Partial<T> => {
  return omitBy((value) => !value, obj);
};
