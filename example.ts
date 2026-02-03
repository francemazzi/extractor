/**
 * Example usage of the functional utilities
 */

import {
  pipe2,
  pipe3,
  compose2,
  curry2,
  map,
  mapCurried,
  filter,
  filterCurried,
  reduce,
  flatMap,
  unique,
  pick,
  omit,
  merge,
  mergeDeep,
} from "./src/index";

console.log("=== Functional Programming Examples ===\n");

// Example 1: Pipe with arrays
console.log("1. Pipe example:");
const numbers = [1, 2, 3, 4, 5, 6];
const result1 = pipe3(
  numbers,
  (arr) => filter((x) => x > 2, arr),
  (arr) => map((x) => x * 2, arr),
  (arr) => reduce((acc, x) => acc + x, 0, arr),
);
console.log("   Input:", numbers);
console.log("   Filter > 2, multiply by 2, sum:", result1); // 30

// Example 2: Curried functions
console.log("\n2. Curried functions:");
const double = mapCurried((x: number) => x * 2);
const onlyEvens = filterCurried((x: number) => x % 2 === 0);

const data = [1, 2, 3, 4, 5];
const result2 = pipe2(data, onlyEvens, double);
console.log("   Input:", data);
console.log("   Only evens, then double:", result2); // [4, 8]

// Example 3: Composition
console.log("\n3. Composition:");
const addOne = (x: number) => x + 1;
const multiplyByThree = (x: number) => x * 3;
const composed = compose2(addOne, multiplyByThree);
console.log("   Composed (multiply by 3, then add 1) of 5:", composed(5)); // 16

// Example 4: FlatMap and unique
console.log("\n4. FlatMap and unique:");
const words = ["hello", "world"];
const letters = flatMap((word) => word.split(""), words);
const uniqueLetters = unique(letters);
console.log("   Words:", words);
console.log("   All letters:", letters);
console.log("   Unique letters:", uniqueLetters);

// Example 5: Object operations
console.log("\n5. Object operations:");
const user = {
  id: 1,
  name: "John",
  email: "john@example.com",
  password: "secret",
  age: 30,
};

const publicUser = omit(["password"], user);
console.log("   User:", user);
console.log("   Public user (omit password):", publicUser);

const nameAndEmail = pick(["name", "email"], user);
console.log("   Pick name and email:", nameAndEmail);

// Example 6: Deep merge
console.log("\n6. Deep merge:");
const config1 = {
  server: { host: "localhost", port: 3000 },
  features: { auth: true },
};
const config2 = {
  server: { port: 8080 },
  features: { logging: true },
};
const merged = mergeDeep(config1, config2);
console.log("   Config 1:", config1);
console.log("   Config 2:", config2);
console.log("   Merged config:", merged);

// Example 7: Currying custom functions
console.log("\n7. Custom curried function:");
const add = (a: number, b: number) => a + b;
const curriedAdd = curry2(add);
const add5 = curriedAdd(5);
console.log("   Curried add(5)(3):", add5(3)); // 8
console.log("   Curried add(10)(20):", curriedAdd(10)(20)); // 30

// Example 8: Complex pipeline
console.log("\n8. Complex pipeline:");
const products = [
  { id: 1, name: "Laptop", price: 1000, category: "electronics" },
  { id: 2, name: "Phone", price: 500, category: "electronics" },
  { id: 3, name: "Desk", price: 300, category: "furniture" },
  { id: 4, name: "Chair", price: 150, category: "furniture" },
];

const expensiveElectronics = pipe3(
  products,
  (items) => filter((p) => p.category === "electronics", items),
  (items) => filter((p) => p.price > 600, items),
  (items) => map((p) => pick(["name", "price"], p), items),
);

console.log("   Products:", products);
console.log("   Expensive electronics:", expensiveElectronics);

console.log("\n=== All examples completed successfully! ===");
