import { test, expect } from "bun:test";
import { CURRENT_LEVEL, officialWordFor } from "./words";
import { testWordLevel } from "./tests";

test("Level 1 meanings compare against Courage, not Level 2 Benefit", () => {
  expect(officialWordFor(1, 1)?.word).toBe("Courage");
  expect(officialWordFor(1, 2)?.word).toBe("Benefit");
});

test("Level 1 tests stay historical while Level 2 permits a fresh submission", () => {
  expect(CURRENT_LEVEL).toBe(2);
  expect(testWordLevel({ details: [{ word: "Courage" }] })).toBe(1);
  expect(testWordLevel({ details: [{ word: "Benefit" }] })).toBe(2);
});