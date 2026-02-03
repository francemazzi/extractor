/**
 * Compose function - composes functions from right to left
 * Mathematical function composition
 */

import type { UnaryFn } from "../types";

/**
 * Composes functions from right to left
 * @param fns - Functions to compose
 * @returns Composed function
 * @example
 * const addOne = (x: number) => x + 1;
 * const double = (x: number) => x * 2;
 * const composed = compose(addOne, double);
 * composed(5); // 11 (double first, then addOne)
 */
export const compose = <T>(
  ...fns: UnaryFn<unknown, unknown>[]
): UnaryFn<T, unknown> => {
  return (value: T): unknown => {
    return fns.reduceRight((acc, fn) => fn(acc), value as unknown);
  };
};

/**
 * Type-safe compose for 2 functions
 */
export const compose2 = <T, R1, R2>(
  fn2: UnaryFn<R1, R2>,
  fn1: UnaryFn<T, R1>,
): UnaryFn<T, R2> => {
  return (value: T): R2 => fn2(fn1(value));
};

/**
 * Type-safe compose for 3 functions
 */
export const compose3 = <T, R1, R2, R3>(
  fn3: UnaryFn<R2, R3>,
  fn2: UnaryFn<R1, R2>,
  fn1: UnaryFn<T, R1>,
): UnaryFn<T, R3> => {
  return (value: T): R3 => fn3(fn2(fn1(value)));
};

/**
 * Type-safe compose for 4 functions
 */
export const compose4 = <T, R1, R2, R3, R4>(
  fn4: UnaryFn<R3, R4>,
  fn3: UnaryFn<R2, R3>,
  fn2: UnaryFn<R1, R2>,
  fn1: UnaryFn<T, R1>,
): UnaryFn<T, R4> => {
  return (value: T): R4 => fn4(fn3(fn2(fn1(value))));
};

/**
 * Type-safe compose for 5 functions
 */
export const compose5 = <T, R1, R2, R3, R4, R5>(
  fn5: UnaryFn<R4, R5>,
  fn4: UnaryFn<R3, R4>,
  fn3: UnaryFn<R2, R3>,
  fn2: UnaryFn<R1, R2>,
  fn1: UnaryFn<T, R1>,
): UnaryFn<T, R5> => {
  return (value: T): R5 => fn5(fn4(fn3(fn2(fn1(value)))));
};
