import ts from "typescript";
import type { Bindings, Evaluated, Evaluator } from "./analysis.mts";
import type { Pair } from "./types.mts";

export type ByteValues = { values: number[]; complete: boolean; masked: number[] };

export type LiteralPairs = { pairs: Pair[]; masked: number[] };

export function hex(value: number, width: number): string {
  return value.toString(16).padStart(width, "0");
}

export function pairKey(pair: Pair): string {
  return `${hex(pair.cla, 2)}${hex(pair.ins, 2)}`;
}

export function toBytes(evaluated: Evaluated<number>): ByteValues {
  const masked = evaluated.values.filter(value => value < 0 || value > 0xff);
  const values = [...new Set(evaluated.values.map(value => value & 0xff))].sort((a, b) => a - b);
  return { values, complete: evaluated.complete, masked };
}

export function findProperty(
  evaluator: Evaluator,
  literal: ts.ObjectLiteralExpression,
  key: string,
): ts.Expression | undefined {
  for (const property of [...literal.properties].reverse()) {
    if (ts.isSpreadAssignment(property)) {
      const spread = evaluator.objectLiteral(property.expression);
      const found = spread === undefined ? undefined : findProperty(evaluator, spread, key);
      if (found !== undefined) return found;
    } else if (evaluator.propertyKey(property.name as ts.PropertyName) === key) {
      if (ts.isPropertyAssignment(property)) return property.initializer;
      if (ts.isShorthandPropertyAssignment(property)) return property.name;
    }
  }
  return undefined;
}

export function hasHeader(evaluator: Evaluator, literal: ts.ObjectLiteralExpression): boolean {
  return (
    findProperty(evaluator, literal, "cla") !== undefined &&
    findProperty(evaluator, literal, "ins") !== undefined
  );
}

export function buildPairs(
  cla: ByteValues,
  ins: ByteValues,
  p1: ByteValues,
  p2: ByteValues,
): LiteralPairs {
  const pairs = cla.values.flatMap(claValue =>
    ins.values.map(insValue => ({
      cla: claValue,
      ins: insValue,
      ...(p1.complete && p1.values.length > 0 ? { p1: p1.values } : {}),
      ...(p2.complete && p2.values.length > 0 ? { p2: p2.values } : {}),
    })),
  );
  return { pairs, masked: [...cla.masked, ...ins.masked, ...p1.masked, ...p2.masked] };
}

export function pairsFromLiteral(
  evaluator: Evaluator,
  literal: ts.ObjectLiteralExpression,
  bindings?: Bindings,
): LiteralPairs {
  const read = (key: string) =>
    toBytes(evaluator.numbers(findProperty(evaluator, literal, key), bindings));
  return buildPairs(read("cla"), read("ins"), read("p1"), read("p2"));
}
