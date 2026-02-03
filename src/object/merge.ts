/**
 * Functional object merge implementation
 * Pure function that creates new objects without mutation
 */

import { curry2 } from "../core/curry";

/**
 * Shallow merges two objects
 * @param obj1 - First object
 * @param obj2 - Second object (takes precedence)
 * @returns New merged object
 * @example
 * merge({ a: 1, b: 2 }, { b: 3, c: 4 }); // { a: 1, b: 3, c: 4 }
 */
export const merge = <
  T extends Record<string, unknown>,
  U extends Record<string, unknown>,
>(
  obj1: T,
  obj2: U,
): T & U => {
  return { ...obj1, ...obj2 };
};

/**
 * Curried version of merge
 * @example
 * const addDefaults = mergeCurried({ theme: 'dark', lang: 'en' });
 * addDefaults({ theme: 'light' }); // { theme: 'light', lang: 'en' }
 */
export const mergeCurried = curry2(merge);

/**
 * Deep merges two objects recursively
 * @param obj1 - First object
 * @param obj2 - Second object (takes precedence)
 * @returns New deeply merged object
 * @example
 * mergeDeep({ a: { b: 1 } }, { a: { c: 2 } }); // { a: { b: 1, c: 2 } }
 */
export const mergeDeep = <T extends Record<string, unknown>>(
  obj1: T,
  obj2: Partial<T>,
): T => {
  const result = { ...obj1 };
  const keys = Object.keys(obj2) as (keyof T)[];

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value2 = obj2[key];

    if (value2 === undefined) {
      continue;
    }

    const value1 = result[key];

    if (isPlainObject(value1) && isPlainObject(value2)) {
      result[key] = mergeDeep(
        value1 as Record<string, unknown>,
        value2 as Record<string, unknown>,
      ) as T[keyof T];
    } else {
      result[key] = value2;
    }
  }

  return result;
};

/**
 * Merges multiple objects
 * @param objects - Array of objects to merge
 * @returns New merged object
 * @example
 * mergeAll([{ a: 1 }, { b: 2 }, { c: 3 }]); // { a: 1, b: 2, c: 3 }
 */
export const mergeAll = <T extends Record<string, unknown>>(
  objects: readonly Partial<T>[],
): T => {
  let result = {} as T;

  for (let i = 0; i < objects.length; i++) {
    result = merge(result, objects[i] as Record<string, unknown>) as T;
  }

  return result;
};

/**
 * Merges objects with a custom merge function for conflicts
 * @param mergeFn - Function to resolve conflicts
 * @param obj1 - First object
 * @param obj2 - Second object
 * @returns New merged object
 * @example
 * const sumMerge = (a: number, b: number) => a + b;
 * mergeWith(sumMerge, { a: 1, b: 2 }, { b: 3, c: 4 }); // { a: 1, b: 5, c: 4 }
 */
export const mergeWith = <T extends Record<string, unknown>>(
  mergeFn: (a: unknown, b: unknown) => unknown,
  obj1: T,
  obj2: Partial<T>,
): T => {
  const result = { ...obj1 };
  const keys = Object.keys(obj2) as (keyof T)[];

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value2 = obj2[key];

    if (value2 === undefined) {
      continue;
    }

    if (key in result) {
      result[key] = mergeFn(result[key], value2) as T[keyof T];
    } else {
      result[key] = value2;
    }
  }

  return result;
};

/**
 * Helper to check if a value is a plain object
 */
const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
};
