import { describe, expect, test } from "bun:test";
import {
  applyInput,
  evaluateExpression,
  formatResult,
  initialCalcState,
  plainResult,
  previewResult,
} from "./calculator";

function press(state, keys) {
  return keys.reduce((current, key) => applyInput(current, key), state);
}

describe("calculator keypad", () => {
  test("digits build the expression and a leading zero is replaced", () => {
    expect(press(initialCalcState, ["1", "2"]).expression).toBe("12");
    expect(press(initialCalcState, ["0", "5"]).expression).toBe("5");
    expect(press(initialCalcState, ["0", "."]).expression).toBe("0.");
  });

  test("a decimal point is added once and never doubles up", () => {
    expect(press(initialCalcState, [".", "5"]).expression).toBe("0.5");
    expect(press(initialCalcState, ["1", ".", ".", "5"]).expression).toBe("1.5");
  });

  test("a new operator replaces the one already typed", () => {
    expect(press(initialCalcState, ["5", "+", "×"]).expression).toBe("5×");
    expect(press(initialCalcState, ["5", "÷", "-"]).expression).toBe("5-");
  });

  test("backspace and clear edit the expression", () => {
    expect(press(initialCalcState, ["1", "2", "⌫"]).expression).toBe("1");
    expect(press(initialCalcState, ["-", "⌫"]).expression).toBe("");
    expect(press(initialCalcState, ["9", "+", "C"]).expression).toBe("");
  });

  test("percent divides the current number by 100", () => {
    expect(press(initialCalcState, ["5", "0", "%"]).expression).toBe("0.5");
    expect(press(initialCalcState, ["2", "0", "0", "%", "×", "3"]).expression).toBe("2×3");
  });

  test("equals gives a result and the next digit starts over", () => {
    const done = press(initialCalcState, ["1", "2", "+", "7", "="]);
    expect(done.expression).toBe("19");
    expect(done.justEvaluated).toBe(true);
    expect(applyInput(done, "5").expression).toBe("5");
    expect(applyInput(done, "+").expression).toBe("19+");
  });

  test("division by zero reports an error and the next digit clears it", () => {
    const failed = press(initialCalcState, ["5", "÷", "0", "="]);
    expect(failed.error).toBe("Cannot divide by zero");
    expect(applyInput(failed, "7").expression).toBe("7");
    expect(applyInput(failed, "C").expression).toBe("");
  });
});

describe("calculator evaluation", () => {
  test("multiplication and division happen before addition and subtraction", () => {
    expect(evaluateExpression("2+3×4")).toEqual({ ok: true, value: 14 });
    expect(evaluateExpression("20-6÷3")).toEqual({ ok: true, value: 18 });
    expect(evaluateExpression("10-2-3")).toEqual({ ok: true, value: 5 });
  });

  test("a leading minus makes a negative number", () => {
    expect(evaluateExpression("-5+3")).toEqual({ ok: true, value: -2 });
  });

  test("incomplete or malformed expressions are rejected", () => {
    expect(evaluateExpression("5+").ok).toBe(false);
    expect(evaluateExpression("5..5").ok).toBe(false);
    expect(evaluateExpression("").ok).toBe(false);
  });

  test("previewResult returns null while the expression is incomplete", () => {
    expect(previewResult("12+7")).toBe(19);
    expect(previewResult("12+")).toBe(null);
  });

  test("results are grouped for display and plain for copying", () => {
    expect(formatResult(1234567.5)).toBe("12,34,567.5");
    expect(plainResult(1234567.5)).toBe("1234567.5");
    expect(plainResult(0.1 + 0.2)).toBe("0.3");
  });
});
