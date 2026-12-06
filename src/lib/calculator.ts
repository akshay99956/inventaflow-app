// Calculator input handling and expression evaluation - pure logic, no DOM.
// Keypad presses go through applyInput(); results are read with previewResult().

export type CalcKey =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "."
  | "+"
  | "-"
  | "×"
  | "÷"
  | "%"
  | "="
  | "C"
  | "⌫";

export interface CalcState {
  expression: string;
  error: string | null;
  /** True right after "=" so the next digit starts a new calculation. */
  justEvaluated: boolean;
}

export const initialCalcState: CalcState = {
  expression: "",
  error: null,
  justEvaluated: false,
};

const MAX_EXPRESSION_LENGTH = 48;
const OPERATORS: readonly string[] = ["+", "-", "×", "÷"];
const DIVIDE_BY_ZERO = "Cannot divide by zero";
const INVALID = "Not a valid expression";

function isOperator(value: string): boolean {
  return OPERATORS.includes(value);
}

function currentToken(expression: string): string {
  let i = expression.length - 1;
  while (i >= 0 && /[0-9.]/.test(expression[i])) i--;
  return expression.slice(i + 1);
}

function trimTo(value: string): string {
  return value.length > MAX_EXPRESSION_LENGTH ? value.slice(0, MAX_EXPRESSION_LENGTH) : value;
}

/** Plain, ungrouped text for copying and for feeding back into the expression. */
export function plainResult(value: number): string {
  if (!Number.isFinite(value)) return "Error";
  return String(Math.round(value * 1e8) / 1e8);
}

/** Grouped display text (Indian digit grouping). */
export function formatResult(value: number): string {
  if (!Number.isFinite(value)) return "Error";
  const rounded = Math.round(value * 1e8) / 1e8;
  return rounded.toLocaleString("en-IN", { maximumFractionDigits: 8 });
}

export function applyInput(state: CalcState, key: CalcKey): CalcState {
  if (key === "C") return initialCalcState;

  if (state.error) {
    // Any press after an error starts over.
    return key === "=" ? initialCalcState : applyInput(initialCalcState, key);
  }

  const { expression } = state;
  const last = expression.slice(-1);
  const token = currentToken(expression);
  const isDigit = /^[0-9]$/.test(key);

  if (state.justEvaluated && (isDigit || key === ".")) {
    return applyInput(initialCalcState, key);
  }

  if (isDigit) {
    if (expression === "" || isOperator(last)) {
      return { ...state, expression: trimTo(expression + key), error: null, justEvaluated: false };
    }
    if (token === "0") {
      return {
        ...state,
        expression: trimTo(expression.slice(0, -1) + key),
        error: null,
        justEvaluated: false,
      };
    }
    return { ...state, expression: trimTo(expression + key), error: null, justEvaluated: false };
  }

  if (key === ".") {
    if (expression === "" || isOperator(last)) {
      return { ...state, expression: trimTo(expression + "0."), error: null, justEvaluated: false };
    }
    if (token.includes(".")) return state;
    return { ...state, expression: trimTo(expression + "."), error: null, justEvaluated: false };
  }

  if (isOperator(key)) {
    if (expression === "") {
      return key === "-" ? { ...state, expression: "-", error: null, justEvaluated: false } : state;
    }
    if (isOperator(last)) {
      return {
        ...state,
        expression: trimTo(expression.slice(0, -1) + key),
        error: null,
        justEvaluated: false,
      };
    }
    if (token === "") return state;
    return { ...state, expression: trimTo(expression + key), error: null, justEvaluated: false };
  }

  if (key === "%") {
    if (token === "") return state;
    const value = Number(token) / 100;
    if (!Number.isFinite(value)) return { ...state, error: INVALID };
    const head = expression.slice(0, expression.length - token.length);
    return { ...state, expression: trimTo(head + plainResult(value)), error: null, justEvaluated: false };
  }

  if (key === "⌫") {
    const next = expression.slice(0, -1);
    return { ...state, expression: next === "-" ? "" : next, error: null, justEvaluated: false };
  }

  // "="
  const result = evaluateExpression(expression);
  if (!result.ok) return { ...state, error: result.error, justEvaluated: false };
  return { expression: plainResult(result.value), error: null, justEvaluated: true };
}

/** Live value of the expression so far, or null while it is incomplete. */
export function previewResult(expression: string): number | null {
  const result = evaluateExpression(expression);
  return result.ok ? result.value : null;
}

type Token = { type: "num"; value: number } | { type: "op"; value: "+" | "-" | "*" | "/" };
type EvalResult =
  | { ok: true; value: number; error?: undefined }
  | { ok: false; value?: undefined; error: string };

const PRECEDENCE: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2 };

export function evaluateExpression(expression: string): EvalResult {
  const tokens = tokenize(expression);
  if (!tokens || tokens.length === 0) return { ok: false, error: INVALID };
  return evalRPN(toRPN(tokens));
}

function tokenize(expression: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expression.length) {
    const ch = expression[i];
    const previous = tokens[tokens.length - 1];
    const startsNumber =
      /[0-9.]/.test(ch) || (ch === "-" && (i === 0 || previous?.type === "op"));

    if (startsNumber) {
      let j = ch === "-" ? i + 1 : i;
      let digits = 0;
      let dots = 0;
      while (j < expression.length && /[0-9.]/.test(expression[j])) {
        if (expression[j] === ".") dots++;
        else digits++;
        j++;
      }
      if (digits === 0 || dots > 1) return null;
      const value = Number(expression.slice(i, j));
      if (!Number.isFinite(value)) return null;
      tokens.push({ type: "num", value });
      i = j;
      continue;
    }

    const op = ch === "×" ? "*" : ch === "÷" ? "/" : ch === "+" || ch === "-" ? ch : null;
    if (!op) return null;
    tokens.push({ type: "op", value: op });
    i++;
  }

  return tokens;
}

function toRPN(tokens: Token[]): Token[] {
  const output: Token[] = [];
  const stack: Token[] = [];

  for (const token of tokens) {
    if (token.type === "num") {
      output.push(token);
      continue;
    }
    while (
      stack.length > 0 &&
      stack[stack.length - 1]!.type === "op" &&
      PRECEDENCE[stack[stack.length - 1]!.value] >= PRECEDENCE[token.value]
    ) {
      output.push(stack.pop()!);
    }
    stack.push(token);
  }

  while (stack.length > 0) output.push(stack.pop()!);
  return output;
}

function evalRPN(rpn: Token[]): EvalResult {
  const stack: number[] = [];

  for (const token of rpn) {
    if (token.type === "num") {
      stack.push(token.value);
      continue;
    }
    const right = stack.pop();
    const left = stack.pop();
    if (left === undefined || right === undefined) return { ok: false, error: INVALID };

    let value: number;
    switch (token.value) {
      case "+":
        value = left + right;
        break;
      case "-":
        value = left - right;
        break;
      case "*":
        value = left * right;
        break;
      default:
        if (right === 0) return { ok: false, error: DIVIDE_BY_ZERO };
        value = left / right;
    }
    stack.push(value);
  }

  if (stack.length !== 1) return { ok: false, error: INVALID };
  return { ok: true, value: stack[0]! };
}
