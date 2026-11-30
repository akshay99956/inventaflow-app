import { describe, expect, test } from "bun:test";
import { subtractStockQuantity } from "./stockUtils";

describe("sales stock tracking", () => {
  test("selling one item from zero stock records a quantity of -1", () => {
    expect(subtractStockQuantity(0, 1)).toBe(-1);
  });

  test("selling more than available stock records the full shortage", () => {
    expect(subtractStockQuantity(2, 5)).toBe(-3);
  });
});