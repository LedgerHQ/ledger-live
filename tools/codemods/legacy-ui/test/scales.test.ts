import { describe, expect, it } from "@jest/globals";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript/ast";
import { parse } from "../src/parse.ts";
import { radii, SCALES_SOURCE, space } from "../src/scales.ts";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");

function numberArrayExport(sourceFile: ts.SourceFile, name: string): number[] | undefined {
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== name) continue;
      let initializer = declaration.initializer;
      while (
        initializer &&
        (ts.isAsExpression(initializer) || ts.isParenthesizedExpression(initializer))
      ) {
        initializer = initializer.expression;
      }
      if (initializer && ts.isArrayLiteralExpression(initializer)) {
        return initializer.elements.map(element => Number(element.getText()));
      }
    }
  }
  return undefined;
}

describe("scales", () => {
  const sourceFile = parse(
    SCALES_SOURCE,
    fs.readFileSync(path.join(REPO_ROOT, SCALES_SOURCE), "utf8"),
  );

  it("space equals the native-ui scale", () => {
    expect(space).toEqual(numberArrayExport(sourceFile, "space"));
  });

  it("radii equals the native-ui scale", () => {
    expect(radii).toEqual(numberArrayExport(sourceFile, "radii"));
  });
});
