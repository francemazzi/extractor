/**
 * Common type definitions for the library
 */

// Function types
export type UnaryFn<T, R> = (value: T) => R;
export type BinaryFn<T1, T2, R> = (arg1: T1, arg2: T2) => R;
export type Predicate<T> = (value: T) => boolean;
export type Reducer<T, R> = (accumulator: R, current: T) => R;

// Utility types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P];
};

// Object manipulation types
export type PickByKeys<T, K extends keyof T> = {
  [P in K]: T[P];
};

export type OmitByKeys<T, K extends keyof T> = {
  [P in Exclude<keyof T, K>]: T[P];
};
