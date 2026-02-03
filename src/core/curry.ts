/**
 * Curry and partial application utilities
 */

import type { BinaryFn, UnaryFn } from "../types";

/**
 * Curries a binary function
 * @param fn - Function to curry
 * @returns Curried function
 * @example
 * const add = (a: number, b: number) => a + b;
 * const curriedAdd = curry2(add);
 * const add5 = curriedAdd(5);
 * add5(3); // 8
 */
export const curry2 = <T1, T2, R>(
  fn: BinaryFn<T1, T2, R>,
): ((arg1: T1) => (arg2: T2) => R) => {
  return (arg1: T1) => (arg2: T2) => fn(arg1, arg2);
};

/**
 * Curries a ternary function
 */
export const curry3 = <T1, T2, T3, R>(
  fn: (arg1: T1, arg2: T2, arg3: T3) => R,
): ((arg1: T1) => (arg2: T2) => (arg3: T3) => R) => {
  return (arg1: T1) => (arg2: T2) => (arg3: T3) => fn(arg1, arg2, arg3);
};

/**
 * Partially applies arguments to a function
 * @param fn - Function to partially apply
 * @param args - Arguments to apply
 * @returns Function with partial application
 * @example
 * const add = (a: number, b: number) => a + b;
 * const add5 = partial(add, 5);
 * add5(3); // 8
 */
export const partial = <T extends unknown[], R>(
  fn: (...args: T) => R,
  ...partialArgs: Partial<T>
): ((...args: unknown[]) => R) => {
  return (...restArgs: unknown[]): R => {
    return fn(...([...partialArgs, ...restArgs] as T));
  };
};

/**
 * Flips the arguments of a binary function
 * @param fn - Function to flip
 * @returns Function with flipped arguments
 * @example
 * const divide = (a: number, b: number) => a / b;
 * const flippedDivide = flip(divide);
 * flippedDivide(2, 10); // 5
 */
export const flip = <T1, T2, R>(
  fn: BinaryFn<T1, T2, R>,
): BinaryFn<T2, T1, R> => {
  return (arg2: T2, arg1: T1): R => fn(arg1, arg2);
};

/**
 * Creates a unary function from any function (takes only first argument)
 * @param fn - Function to convert
 * @returns Unary function
 */
export const unary = <T, R>(fn: (...args: unknown[]) => R): UnaryFn<T, R> => {
  return (arg: T): R => fn(arg);
};
