import { describe, expect, test } from "bun:test";
import { filterInventory, parseStockQuantity } from "./inventoryView";

const items = [
  { name: "Rice", sku: "R-01", storage_location: "Shop", category: "Food", quantity: 10, low_stock_threshold: 10 },
  { name: "Soap", sku: "S-01", quantity: 0, low_stock_threshold: 2 },
  { name: "Milk", quantity: -1, low_stock_threshold: 3 },
  { name: "Tea", category: "Food", quantity: 20, low_stock_threshold: 5 },
];

describe("mobile inventory", () => {
  test("low stock includes the threshold, zero and negative stock, lowest first", () => {
    expect(filterInventory(items, "", "", "low").map(item => item.quantity)).toEqual([-1, 0, 10]);
  });
  test("out of stock includes shortages", () => {
    expect(filterInventory(items, "", "", "out").map(item => item.quantity)).toEqual([-1, 0]);
  });
  test("search combines case-insensitive product and SKU or location with category", () => {
    expect(filterInventory(items, " RICE r-01 shop ", "Food", "low").map(item => item.name)).toEqual(["Rice"]);
    expect(filterInventory(items, "rice", "Other", "all")).toEqual([]);
  });
  test("quantity updates preserve negative and fractional quantities", () => {
    expect(parseStockQuantity("-1")).toBe(-1);
    expect(parseStockQuantity("2.5")).toBe(2.5);
    expect(parseStockQuantity("0")).toBe(0);
  });
  test("empty and nonfinite quantities cannot be saved", () => {
    expect(parseStockQuantity("")).toBeNull();
    expect(parseStockQuantity("invalid")).toBeNull();
    expect(parseStockQuantity("Infinity")).toBeNull();
  });
});