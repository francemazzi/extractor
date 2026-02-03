import { describe, it, expect } from "vitest";
import { pipe, pipe2, pipe3 } from "./pipe";

describe("pipe", () => {
  it("should pipe a value through multiple functions", () => {
    const addOne = (x: number): number => x + 1;
    const double = (x: number): number => x * 2;
    const square = (x: number): number => x * x;

    const result = pipe(5, addOne, double, square);
    expect(result).toBe(144); // ((5 + 1) * 2)^2 = 144
  });

  it("should handle single function", () => {
    const addOne = (x: number): number => x + 1;
    const result = pipe(5, addOne);
    expect(result).toBe(6);
  });

  it("should handle no functions", () => {
    const result = pipe(5);
    expect(result).toBe(5);
  });
});

describe("pipe2", () => {
  it("should pipe with type safety for 2 functions", () => {
    const toString = (x: number): string => x.toString();
    const addExclamation = (s: string): string => s + "!";

    const result = pipe2(42, toString, addExclamation);
    expect(result).toBe("42!");
  });
});

describe("pipe3", () => {
  it("should pipe with type safety for 3 functions", () => {
    const addOne = (x: number): number => x + 1;
    const toString = (x: number): string => x.toString();
    const addExclamation = (s: string): string => s + "!";

    const result = pipe3(41, addOne, toString, addExclamation);
    expect(result).toBe("42!");
  });
});
