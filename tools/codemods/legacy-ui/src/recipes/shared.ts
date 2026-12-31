import * as ts from "typescript/ast";
import type { StyleEntries } from "../rows.ts";
import type { LeftInPlaceReason } from "../types.ts";

function isStyledCall(identifier: ts.Identifier): boolean {
  const parent = identifier.parent;
  return (
    ts.isCallExpression(parent) &&
    parent.arguments.some(argument => argument === identifier) &&
    ts.isIdentifier(parent.expression) &&
    parent.expression.text === "styled"
  );
}

export function nonElementReason(identifier: ts.Identifier): LeftInPlaceReason {
  return isStyledCall(identifier) ? "styled-wrapper" : "non-jsx-reference";
}

// styled-components lets a later shorthand override an earlier side; a React Native style object does not.
export function clashesWithSeen(key: string, seen: ReadonlySet<string>): boolean {
  if (seen.has(key)) return true;
  if (key !== "margin" && key !== "padding") return false;
  return [...seen].some(seenKey => seenKey.startsWith(key));
}

export function objectAttributeText(
  name: string,
  entries: readonly (readonly [string, string])[],
): string {
  const body = entries.map(([key, value]) => `${key}: ${value}`).join(", ");
  return `${name}={{ ${body} }}`;
}

export function styleAttributeText(entries: StyleEntries): string {
  return objectAttributeText(
    "style",
    entries.map(([key, value]) => [key, JSON.stringify(value)] as const),
  );
}
