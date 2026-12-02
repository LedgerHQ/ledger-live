import ts from "typescript";
import { createAnalysisProgram, createEvaluator, createKitResolver, walk } from "./analysis.mts";
import {
  buildPairs,
  findProperty,
  hasHeader,
  hex,
  pairKey,
  pairsFromLiteral,
  toBytes,
} from "./pairs.mts";
import type { VirtualPackage } from "./types.mts";

const FILE = "/@test/pkg/src/a.ts";

function literals(source: string) {
  const pkg: VirtualPackage = {
    name: "@test/pkg",
    version: "1.0.0",
    root: "/@test/pkg",
    files: new Map([[FILE, source]]),
    mapCount: 1,
    emptyMaps: 0,
    missingContent: [],
  };
  const program = createAnalysisProgram(pkg.files, createKitResolver([pkg]));
  const found = new Map<string, ts.ObjectLiteralExpression>();
  walk(program.sourceFile(FILE), node => {
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      found.set(node.name.getText(), node.initializer);
    }
  });
  return {
    evaluator: createEvaluator(program),
    found: (name: string) => found.get(name) as ts.ObjectLiteralExpression,
  };
}

describe("hex and pairKey", () => {
  it("should pad lowercase hex and join CLA and INS", () => {
    expect(hex(0x5, 4)).toBe("0005");
    expect(pairKey({ cla: 0xe0, ins: 0x4 })).toBe("e004");
  });
});

describe("toBytes", () => {
  it("should mask values outside one byte, report them and sort unique bytes", () => {
    expect(toBytes({ values: [0x6dd, 0x01, -1, 0x01], complete: true, parameters: [] })).toEqual({
      values: [0x01, 0xdd, 0xff],
      complete: true,
      masked: [0x6dd, -1],
    });
  });
});

describe("buildPairs", () => {
  const bytes = (values: number[], complete = true) => ({ values, complete, masked: [] });

  it("should build the cartesian product and keep complete P1/P2 sets only", () => {
    expect(
      buildPairs(bytes([0xe0]), bytes([1, 2]), bytes([0, 0x80]), bytes([3], false)).pairs,
    ).toEqual([
      { cla: 0xe0, ins: 1, p1: [0, 0x80] },
      { cla: 0xe0, ins: 2, p1: [0, 0x80] },
    ]);
    expect(buildPairs(bytes([0xe0]), bytes([1]), bytes([]), bytes([0])).pairs).toEqual([
      { cla: 0xe0, ins: 1, p2: [0] },
    ]);
  });

  it("should collect the masked values of every field", () => {
    const masked = (value: number) => ({ values: [value & 0xff], complete: true, masked: [value] });
    expect(buildPairs(masked(0x1e0), masked(0x101), masked(0x102), masked(0x103)).masked).toEqual([
      0x1e0, 0x101, 0x102, 0x103,
    ]);
  });
});

describe("findProperty and hasHeader", () => {
  const source = [
    "const BASE = { cla: 0xe0, ins: 0x01 };",
    "declare const unknownBase: { cla: number };",
    "const ins = 0x05;",
    "const spread = { ...BASE, ins: 0x02 };",
    "const overridden = { ins: 0x03, ...BASE };",
    "const unresolvedSpread = { ...unknownBase, p1: 0 };",
    "const shorthand = { cla: 0xb0, ins };",
    "const withMethod = { cla() { return 1; }, get ins() { return 2; } };",
  ].join("\n");
  const { evaluator, found } = literals(source);

  it("should let the last property win and look inside resolvable spreads", () => {
    expect(findProperty(evaluator, found("spread"), "ins")?.getText()).toBe("0x02");
    expect(findProperty(evaluator, found("spread"), "cla")?.getText()).toBe("0xe0");
    expect(findProperty(evaluator, found("overridden"), "ins")?.getText()).toBe("0x01");
    expect(findProperty(evaluator, found("unresolvedSpread"), "cla")).toBeUndefined();
  });

  it("should return the name of a shorthand property and ignore methods and accessors", () => {
    expect(evaluator.numbers(findProperty(evaluator, found("shorthand"), "ins")).values).toEqual([
      0x05,
    ]);
    expect(findProperty(evaluator, found("withMethod"), "cla")).toBeUndefined();
  });

  it("should require both cla and ins for a header", () => {
    expect(hasHeader(evaluator, found("spread"))).toBe(true);
    expect(hasHeader(evaluator, found("unresolvedSpread"))).toBe(false);
    expect(hasHeader(evaluator, found("withMethod"))).toBe(false);
  });
});

describe("pairsFromLiteral", () => {
  it("should read every header field of an object literal", () => {
    const { evaluator, found } = literals(
      "declare const first: boolean; const header = { cla: 0xe0, ins: 0x6dd, p1: first ? 0x00 : 0x80, p2: 0x00 };",
    );
    expect(pairsFromLiteral(evaluator, found("header"))).toEqual({
      pairs: [{ cla: 0xe0, ins: 0xdd, p1: [0, 0x80], p2: [0] }],
      masked: [0x6dd],
    });
  });

  it("should evaluate parameters through the bindings it receives", () => {
    const { evaluator, found } = literals(
      "function header(p1: number) { const built = { cla: 0xe0, ins: 0x02, p1 }; return built; }\nheader(0x01);",
    );
    const owner = ts.findAncestor(
      found("built"),
      ts.isFunctionDeclaration,
    ) as ts.FunctionDeclaration;
    const [call] = evaluator.callSites(owner);
    expect(
      pairsFromLiteral(evaluator, found("built"), evaluator.bindCall(owner, call)).pairs,
    ).toEqual([{ cla: 0xe0, ins: 0x02, p1: [0x01] }]);
  });
});
