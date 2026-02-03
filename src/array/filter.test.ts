import { describe, it, expect } from "vitest";
import { filter, filterCurried, reject, partition } from "./filter";

describe("filter", () => {
  it("should filter an array", () => {
    const isEven = (x: number): boolean => x % 2 === 0;
    const result = filter(isEven, [1, 2, 3, 4, 5]);
    expect(result).toEqual([2, 4]);
  });

  it("should not mutate original array", () => {
    const original = [1, 2, 3, 4];
    const isEven = (x: number): boolean => x % 2 === 0;
    filter(isEven, original);
    expect(original).toEqual([1, 2, 3, 4]);
  });
});

describe("filterCurried", () => {
  it("should curry filter function", () => {
    const onlyEvens = filterCurried((x: number) => x % 2 === 0);
    const result = onlyEvens([1, 2, 3, 4]);
    expect(result).toEqual([2, 4]);
  });
});

describe("reject", () => {
  it("should reject elements matching predicate", () => {
    const isEven = (x: number): boolean => x % 2 === 0;
    const result = reject(isEven, [1, 2, 3, 4, 5]);
    expect(result).toEqual([1, 3, 5]);
  });
});

describe("partition", () => {
  it("should partition array into matching and non-matching", () => {
    const isEven = (x: number): boolean => x % 2 === 0;
    const result = partition(isEven, [1, 2, 3, 4, 5]);
    expect(result).toEqual([
      [2, 4],
      [1, 3, 5],
    ]);
  });
});
