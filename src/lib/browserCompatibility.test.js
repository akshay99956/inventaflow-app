import { describe, expect, test } from "bun:test";
import {
  appendBrowserCompatibilityScan,
  createBrowserCompatibilityScan,
  parseBrowserCompatibilityHistory,
  shouldShowBrowserWarning,
} from "./browserCompatibility";

const check = (name, supported, essential = true) => ({ name, supported, essential, description: "" });
describe("browser warning rules", () => {
  test("unsupported essential features show a warning", () => {
    expect(shouldShowBrowserWarning([check("Local storage", false)], null)).toBe(true);
  });
  test("unsupported optional features also show a warning", () => {
    expect(shouldShowBrowserWarning([check("Quick sharing", false, false)], null)).toBe(true);
  });
  test("all supported features show no warning", () => {
    expect(shouldShowBrowserWarning([check("Local storage", true)], null)).toBe(false);
  });
  test("dismissal hides the same unsupported features", () => {
    expect(shouldShowBrowserWarning([check("Local storage", false)], "Local storage")).toBe(false);
  });
  test("a different unsupported feature is not hidden by an earlier dismissal", () => {
    expect(shouldShowBrowserWarning([check("Quick sharing", false, false)], "Local storage")).toBe(true);
  });
});

describe("browser compatibility scan history", () => {
  test("records the browser, passing count, and unsupported features", () => {
    const checks = [check("Local storage", true), check("Clipboard sharing", false, false)];
    const scan = createBrowserCompatibilityScan(checks, "2026-11-28T05:00:00.000Z", "Google Chrome");

    expect(scan).toEqual({
      scannedAt: "2026-11-28T05:00:00.000Z",
      browserName: "Google Chrome",
      passedCount: 1,
      totalCount: 2,
      essentialFailures: 0,
      unsupportedFeatures: ["Clipboard sharing"],
    });
  });

  test("puts the newest scan first and keeps only the configured history limit", () => {
    const history = Array.from({ length: 3 }, (_, index) => ({ ...createBrowserCompatibilityScan([]), scannedAt: `2026-11-2${index}T05:00:00.000Z` }));
    const newest = { ...createBrowserCompatibilityScan([]), scannedAt: "2026-11-28T05:00:00.000Z" };

    expect(appendBrowserCompatibilityScan(history, newest, 3)).toEqual([newest, history[0], history[1]]);
  });

  test("ignores malformed saved history", () => {
    expect(parseBrowserCompatibilityHistory("not valid json")).toEqual([]);
    expect(parseBrowserCompatibilityHistory(JSON.stringify([{ scannedAt: "invalid" }]))).toEqual([]);
  });
});