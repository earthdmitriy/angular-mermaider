import { describe, expect, test } from "vitest";
import { extractRefetencedProperties } from "../src/mermaider/extractReferencedProperties";

describe("extractRefetencedProperties", () => {
  test("extracts simple identifier before pipe", () => {
    const input = "client$ | async";
    const result = extractRefetencedProperties(input);
    expect(result).toEqual([
      {
        argument: "",
        key: "client$",
        path: "client$",
        type: "value",
      },
    ]);
  });

  test("detects function calls and identifiers with dots", () => {
    const input =
      "((container.value$ | async) ?? defaultValue()) | formatCurrency: (currency$ | async)";
    const result = extractRefetencedProperties(input);
    expect(result).toEqual([
      {
        argument: "",
        key: "container",
        path: "container.value$",
        type: "value",
      },
      {
        argument: "",
        key: "defaultValue",
        path: "defaultValue",
        type: "function",
      },
      {
        argument: "",
        key: "currency$",
        path: "currency$",
        type: "value",
      },
    ]);
  });

  test("ignores pipe names and string literals", () => {
    const input =
      "(user.name | titleCase) + ' static ' + compute('x') + 123 + (flag ? 'yes' : 'no')";
    const result = extractRefetencedProperties(input);
    expect(result).toEqual([
      {
        argument: "",
        key: "user",
        path: "user.name",
        type: "value",
      },
      {
        argument: "'x'",
        key: "compute",
        path: "compute",
        type: "function",
      },
      {
        argument: "",
        key: "flag",
        path: "flag",
        type: "value",
      },
    ]);
  });

  test("don't treat js primitives as properties", () => {
    const input = "true === false || null === undefined";
    const result = extractRefetencedProperties(input);
    expect(result).toEqual([]);
  });

  test("ignores a wide set of JS globals and control tokens", () => {
    const input = `true false null undefined NaN Infinity this window document Math JSON Number String Object Array console as of track`;
    const result = extractRefetencedProperties(input);
    expect(result).toEqual([]);
  });

  test("ignores primitives but keeps real identifiers and function calls", () => {
    const input =
      "user.name + true + window + compute(42) + Array.isArray(items)";
    const result = extractRefetencedProperties(input);
    expect(result).toEqual([
      { argument: "", key: "user", path: "user.name", type: "value" },
      { argument: "42", key: "compute", path: "compute", type: "function" },
      { argument: "", key: "items", path: "items", type: "value" },
    ]);
  });
});
