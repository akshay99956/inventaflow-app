import { describe, expect, test } from "bun:test";
import {
  getPinActionForToggle,
  getPinStepAfterCurrentVerification,
  isValidPinPair,
} from "./pinFlow";

describe("PIN management flow", () => {
  test("turning PIN login on starts setup", () => {
    expect(getPinActionForToggle(false, true)).toBe("enable");
  });

  test("turning PIN login off starts disable after current PIN verification", () => {
    const action = getPinActionForToggle(true, false);
    expect(action).toBe("disable");
    expect(getPinStepAfterCurrentVerification(action)).toBe("disable");
  });

  test("changing a PIN continues to new PIN entry after current PIN verification", () => {
    expect(getPinStepAfterCurrentVerification("change")).toBe("new");
  });

  test("unchanged toggles do not start a PIN action", () => {
    expect(getPinActionForToggle(true, true)).toBeNull();
    expect(getPinActionForToggle(false, false)).toBeNull();
  });

  test("PIN confirmation requires matching six-digit values", () => {
    expect(isValidPinPair("123456", "123456")).toBe(true);
    expect(isValidPinPair("123456", "123457")).toBe(false);
    expect(isValidPinPair("12345", "12345")).toBe(false);
  });
});