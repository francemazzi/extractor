/**
 * Pipe function - composes functions from left to right
 * Allows chaining operations in a readable way
 */

import type { UnaryFn } from "../types";

/**
 * Pipes a value through a series of functions
 * @param value - Initial value
 * @param fns - Functions to apply in sequence
 * @returns Final transformed value
 * @example
 * const result = pipe(
 *   5,
 *   x => x * 2,
 *   x => x + 1
 * ); // 11
 */
export const pipe = <T>(
  value: T,
  ...fns: UnaryFn<unknown, unknown>[]
): unknown => {
  return fns.reduce((acc, fn) => fn(acc), value as unknown);
};

/**
 * Type-safe pipe for 2 functions
 */
export const pipe2 = <T, R1, R2>(
  value: T,
  fn1: UnaryFn<T, R1>,
  fn2: UnaryFn<R1, R2>,
): R2 => {
  return fn2(fn1(value));
};

/**
 * Type-safe pipe for 3 functions
 */
export const pipe3 = <T, R1, R2, R3>(
  value: T,
  fn1: UnaryFn<T, R1>,
  fn2: UnaryFn<R1, R2>,
  fn3: UnaryFn<R2, R3>,
): R3 => {
  return fn3(fn2(fn1(value)));
};

/**
 * Type-safe pipe for 4 functions
 */
export const pipe4 = <T, R1, R2, R3, R4>(
  value: T,
  fn1: UnaryFn<T, R1>,
  fn2: UnaryFn<R1, R2>,
  fn3: UnaryFn<R2, R3>,
  fn4: UnaryFn<R3, R4>,
): R4 => {
  return fn4(fn3(fn2(fn1(value))));
};

/**
 * Type-safe pipe for 5 functions
 */
export const pipe5 = <T, R1, R2, R3, R4, R5>(
  value: T,
  fn1: UnaryFn<T, R1>,
  fn2: UnaryFn<R1, R2>,
  fn3: UnaryFn<R2, R3>,
  fn4: UnaryFn<R3, R4>,
  fn5: UnaryFn<R4, R5>,
): R5 => {
  return fn5(fn4(fn3(fn2(fn1(value)))));
};
