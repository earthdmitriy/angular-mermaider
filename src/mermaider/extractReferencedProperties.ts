import { PropertyReference } from "./types.js";

const stripPropName = (prop: string) => {
  const dotIndex = prop.indexOf(".");
  if (dotIndex === -1) return prop;
  return prop.substring(0, dotIndex);
};

/**
 * Extracts source names (component properties, function calls)
 * from an Angular expression that may contain pipes. Supports:
 * - Simple identifiers (e.g. `value$`)
 * - Dot property chains (e.g. `container.value$`)
 * - Function calls (e.g. `defaultValue()`)
 * - Nested expressions and operators (`??`, `|`, `?:`, parentheses)
 *
 * Pipe names (identifiers immediately following `|`) are ignored.
 * String literals (quoted) are removed to avoid matching inside them.
 * The result contains unique names in order of first appearance.
 *
 * @param value expression string, for example:
 *   "((container.value$ | async) ?? defaultValue()) | formatCurrency: (currency$ | async)"
 * @returns array of source names, for example:
 *   ["container.value$", "defaultValue()", "currency$"]
 */

export const extractRefetencedProperties = (
  value: string,
): PropertyReference[] => {
  // Remove string literal contents (single, double and backticks),
  // replacing them with spaces of the same length so positions of other chars stay the same.
  const withoutStrings = value.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, (match) =>
    " ".repeat(match.length),
  );

  const result: PropertyReference[] = [];
  const seen = new Set<string>();

  // Identifiers we should ignore as they are JS primitives, globals or keywords
  const IGNORED_IDENTIFIERS = new Set<string>([
    "true",
    "false",
    "null",
    "undefined",
    "NaN",
    "Infinity",
    "this",
    "window",
    "document",
    "Math",
    "JSON",
    "Number",
    "String",
    "Object",
    "Array",
    "console",
    // control-like tokens that might appear in templates
    "as",
    "of",
    "track",
  ]);

  // Find identifiers possibly containing dots (property chains).
  // Identifier: starts with letter, _ or $, then may contain letters/digits/_/$,
  // and may repeat via dot notation (dot cannot start or end the identifier).
  const identifierRegex =
    /[a-zA-Z_$][a-zA-Z0-9_$]*(?:\.[a-zA-Z_$][a-zA-Z0-9_$]*)*/g;

  let match: RegExpExecArray | null;
  while ((match = identifierRegex.exec(withoutStrings)) !== null) {
    const identifier = match[0];
    const index = match.index;

    // Find the previous non-space character
    let prevNonSpace = "";
    let j = index - 1;
    while (j >= 0 && /\s/.test(withoutStrings[j])) {
      j--;
    }
    if (j >= 0) {
      prevNonSpace = withoutStrings[j];
    }

    // If the previous non-space character is '|' this identifier is a pipe name -> skip
    if (prevNonSpace === "|") {
      continue;
    }

    // Check whether this identifier is a function call.
    // Look at the next non-space character after the identifier.
    let k = index + identifier.length;
    while (k < withoutStrings.length && /\s/.test(withoutStrings[k])) {
      k++;
    }
    const nextChar = withoutStrings[k];
    const isCall = nextChar === "(";

    // determine base name (before any dot) to compare against ignored list
    const baseName = stripPropName(identifier);

    if (
      IGNORED_IDENTIFIERS.has(identifier) ||
      IGNORED_IDENTIFIERS.has(baseName)
    ) {
      continue;
    }

    if (isCall) {
      // find matching closing ')', accounting for nested parentheses
      let depth = 0;
      let end = -1;
      for (let i = k; i < withoutStrings.length; i++) {
        const ch = withoutStrings[i];
        if (ch === "(") depth++;
        else if (ch === ")") {
          depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }

      // Use the original input string to preserve string-literal contents
      const arg = end > k ? value.slice(k + 1, end).trim() : "";
      const name = identifier;
      const key = `${name}|function|${arg}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push({
          key: stripPropName(name),
          path: name,
          type: "function",
          argument: arg,
        });
      }
    } else {
      const name = identifier;
      const key = `${name}|value|`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push({
          key: stripPropName(name),
          path: name,
          type: "value",
          argument: "",
        });
      }
    }
  }

  return result;
};
