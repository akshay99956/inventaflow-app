import { describe, expect, test } from "bun:test";
import { resolveVoiceItem } from "./voiceBilling";

const products = [
  { id: "sugar", name: "Sugar" },
  { id: "rice", name: "Basmati Rice" },
  { id: "milk", name: "Milk" },
  { id: "oil", name: "Sunflower Oil" },
  { id: "sugar-pack", name: "Sugar 1kg" },
];

describe("voice billing", () => {
  test("adds a spoken product with its leading numeric quantity", () => {
    expect(resolveVoiceItem("Add 2 sugar", products)).toEqual({
      productId: "sugar",
      productName: "Sugar",
      quantity: 2,
    });
  });

  test("understands spoken number words and units", () => {
    expect(resolveVoiceItem("add two kg Basmati Rice", products)).toEqual({
      productId: "rice",
      productName: "Basmati Rice",
      quantity: 2,
    });
  });

  test("accepts a quantity and unit after the product", () => {
    expect(resolveVoiceItem("Milk 3 pcs", products)).toEqual({
      productId: "milk",
      productName: "Milk",
      quantity: 3,
    });
  });

  test("defaults to one when no quantity is spoken", () => {
    expect(resolveVoiceItem("add sunflower oil", products)).toEqual({
      productId: "oil",
      productName: "Sunflower Oil",
      quantity: 1,
    });
  });

  test("does not treat a full product name suffix as a quantity", () => {
    expect(resolveVoiceItem("Sugar 1kg", products)).toEqual({
      productId: "sugar-pack",
      productName: "Sugar 1kg",
      quantity: 1,
    });
  });

  test("rejects unknown products and invalid quantities", () => {
    expect(resolveVoiceItem("add 2 unknown", products)).toBeNull();
    expect(resolveVoiceItem("add 0 milk", products)).toBeNull();
  });
});
