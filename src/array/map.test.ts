import { describe, it, expect } from "vitest";
import { map, mapCurried, mapWithIndex, mapNested } from "./map";

describe("map", () => {
  it("should map over an array", () => {
    const double = (x: number): number => x * 2;
    const result = map(double, [1, 2, 3]);
    expect(result).toEqual([2, 4, 6]);
  });

  it("should not mutate original array", () => {
    const original = [1, 2, 3];
    const double = (x: number): number => x * 2;
    map(double, original);
    expect(original).toEqual([1, 2, 3]);
  });

  it("should handle empty array", () => {
    const double = (x: number): number => x * 2;
    const result = map(double, []);
    expect(result).toEqual([]);
  });
});

describe("mapCurried", () => {
  it("should curry map function", () => {
    const double = mapCurried((x: number) => x * 2);
    const result = double([1, 2, 3]);
    expect(result).toEqual([2, 4, 6]);
  });
});

describe("mapWithIndex", () => {
  it("should map with index", () => {
    const addIndex = (x: number, i: number): number => x + i;
    const result = mapWithIndex(addIndex, [10, 20, 30]);
    expect(result).toEqual([10, 21, 32]);
  });
});

describe("mapNested", () => {
  it("should map over nested arrays", () => {
    const double = (x: number): number => x * 2;
    const result = mapNested(double, [
      [1, 2],
      [3, 4],
    ]);
    expect(result).toEqual([
      [2, 4],
      [6, 8],
    ]);
  });
});
