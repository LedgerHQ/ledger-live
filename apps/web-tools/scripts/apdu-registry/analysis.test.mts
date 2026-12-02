import ts from "typescript";
import {
  createAnalysisHost,
  createAnalysisProgram,
  createEvaluator,
  createKitResolver,
  createLegacyResolver,
  lineOf,
  returnedExpression,
  unwrapExpression,
  walk,
} from "./analysis.mts";
import type { AnalysisProgram, EvaluatorLimits } from "./analysis.mts";
import { manifestJson } from "./fixtures/builders.mts";
import { createMemoryIo } from "./fixtures/memoryIo.mts";
import type { VirtualPackage } from "./types.mts";

const PKG = "/@test/pkg";

function virtualPackage(
  name: string,
  files: Record<string, string>,
  entry?: string,
): VirtualPackage {
  return {
    name,
    version: "1.0.0",
    root: `/${name}`,
    files: new Map(Object.entries(files)),
    entry,
    mapCount: 1,
    emptyMaps: 0,
    missingContent: [],
  };
}

function analyse(files: Record<string, string>, limits?: EvaluatorLimits) {
  const pkg = virtualPackage("@test/pkg", files, `${PKG}/src/index.ts`);
  const program = createAnalysisProgram(pkg.files, createKitResolver([pkg]));
  return { program, evaluator: createEvaluator(program, limits) };
}

function findNode<T extends ts.Node>(
  program: AnalysisProgram,
  file: string,
  accept: (node: ts.Node) => node is T,
  index = 0,
): T {
  const found: T[] = [];
  walk(program.sourceFile(file), node => {
    if (accept(node)) found.push(node);
  });
  return found[index];
}

function probe(program: AnalysisProgram, name: string, file = `${PKG}/src/a.ts`): ts.Expression {
  const declaration = findNode(
    program,
    file,
    (node): node is ts.VariableDeclaration =>
      ts.isVariableDeclaration(node) && node.name.getText() === name,
  );
  return declaration.initializer as ts.Expression;
}

function numbersOf(source: string, name: string, limits?: EvaluatorLimits) {
  const { program, evaluator } = analyse({ [`${PKG}/src/a.ts`]: source }, limits);
  return evaluator.numbers(probe(program, name));
}

function stringsOf(source: string, name: string) {
  const { program, evaluator } = analyse({ [`${PKG}/src/a.ts`]: source });
  return evaluator.strings(probe(program, name));
}

describe("createAnalysisHost", () => {
  const files = new Map([
    ["/x/a.ts", "export const a = 1;"],
    ["/x/v.tsx", "export {};"],
  ]);
  const host = createAnalysisHost(files, specifier =>
    specifier === "./v" ? "/x/v.tsx" : undefined,
  );

  it("should serve only the files of the map", () => {
    expect(host.getSourceFile("/x/a.ts", ts.ScriptTarget.ESNext)?.text).toBe("export const a = 1;");
    expect(host.getSourceFile("/x/missing.ts", ts.ScriptTarget.ESNext)).toBeUndefined();
    expect(host.fileExists("/x/a.ts")).toBe(true);
    expect(host.readFile("/x/a.ts")).toBe("export const a = 1;");
  });

  it("should expose a neutral environment that never writes", () => {
    expect(host.getDefaultLibFileName({})).toBe("/lib.d.ts");
    expect(host.getCurrentDirectory()).toBe("/");
    expect(host.getCanonicalFileName("/A.ts")).toBe("/A.ts");
    expect(host.useCaseSensitiveFileNames()).toBe(true);
    expect(host.getNewLine()).toBe("\n");
    expect(host.writeFile("/out.js", "", false)).toBeUndefined();
  });

  it("should resolve module literals through the resolver with the right extension", () => {
    const sourceFile = ts.createSourceFile(
      "/x/a.ts",
      'import "./v"; import "./none";',
      ts.ScriptTarget.ESNext,
      true,
    );
    const literals = sourceFile.statements.map(
      statement => (statement as ts.ImportDeclaration).moduleSpecifier as ts.StringLiteral,
    );
    const resolutions = host.resolveModuleNameLiterals?.(
      literals,
      "/x/a.ts",
      undefined,
      {},
      sourceFile,
      undefined,
    );
    expect(resolutions?.map(resolution => resolution.resolvedModule?.extension)).toEqual([
      ts.Extension.Tsx,
      undefined,
    ]);
  });
});

describe("createKitResolver", () => {
  const kit = virtualPackage(
    "@ledgerhq/kit",
    {
      "/@ledgerhq/kit/index.ts": "",
      "/@ledgerhq/kit/src/index.ts": "",
      "/@ledgerhq/kit/src/a.ts": "",
      "/@ledgerhq/kit/src/dir/index.ts": "",
      "/@ledgerhq/kit/src/api/model/Apdu.ts": "",
      "/@ledgerhq/kit/src/internal/di.ts": "",
      "/@ledgerhq/kit/src/shared/util.ts": "",
      "/@ledgerhq/kit/src/view.tsx": "",
      "/@ledgerhq/kit/package.ts": "",
    },
    "/@ledgerhq/kit/index.ts",
  );
  const extra = virtualPackage(
    "@ledgerhq/kit-extra",
    { "/@ledgerhq/kit-extra/src/index.ts": "", "/@ledgerhq/kit-extra/src/sub/path.ts": "" },
    "/@ledgerhq/kit-extra/src/index.ts",
  );
  const plain = virtualPackage("plain", { "/plain/src/a.ts": "", "/plain/src/lib/b.ts": "" });
  const resolve = createKitResolver([kit, extra, plain]);
  const from = "/@ledgerhq/kit/src/a.ts";

  it("should resolve relative specifiers with .js, directory and .tsx candidates", () => {
    expect(resolve("./dir/index.js", from)).toBe("/@ledgerhq/kit/src/dir/index.ts");
    expect(resolve("./dir", from)).toBe("/@ledgerhq/kit/src/dir/index.ts");
    expect(resolve("./view", from)).toBe("/@ledgerhq/kit/src/view.tsx");
    expect(resolve("./a.ts", from)).toBe("/@ledgerhq/kit/src/a.ts");
    expect(resolve("./missing", from)).toBeUndefined();
  });

  it("should map @root, @api, @internal and any other alias of the importing package", () => {
    expect(resolve("@root/package", from)).toBe("/@ledgerhq/kit/package.ts");
    expect(resolve("@api/model/Apdu", from)).toBe("/@ledgerhq/kit/src/api/model/Apdu.ts");
    expect(resolve("@internal/di", from)).toBe("/@ledgerhq/kit/src/internal/di.ts");
    expect(resolve("@shared/util", from)).toBe("/@ledgerhq/kit/src/shared/util.ts");
    expect(resolve("@lib/b", "/plain/src/a.ts")).toBe("/plain/src/lib/b.ts");
  });

  it("should resolve loaded packages by longest name to their entry or src subpath", () => {
    expect(resolve("@ledgerhq/kit", from)).toBe("/@ledgerhq/kit/index.ts");
    expect(resolve("@ledgerhq/kit-extra", from)).toBe("/@ledgerhq/kit-extra/src/index.ts");
    expect(resolve("@ledgerhq/kit-extra/sub/path", from)).toBe(
      "/@ledgerhq/kit-extra/src/sub/path.ts",
    );
  });

  it("should leave npm packages that are not loaded unresolved", () => {
    expect(resolve("@ledgerhq/signer-utils", from)).toBeUndefined();
    expect(resolve("purify-ts", from)).toBeUndefined();
  });
});

describe("createLegacyResolver", () => {
  const eth = "/repo/libs/ledgerjs/packages/hw-app-eth";
  const celo = "/repo/libs/ledgerjs/packages/hw-app-celo";
  const files = new Map([
    [`${eth}/src/Eth.ts`, "export default class Eth {}"],
    [`${celo}/src/Celo.ts`, 'import Eth from "@ledgerhq/hw-app-eth";'],
    [`${celo}/src/utils.ts`, ""],
  ]);
  const io = createMemoryIo({
    files: {
      ...Object.fromEntries(files),
      [`${eth}/package.json`]: manifestJson({
        name: "@ledgerhq/hw-app-eth",
        version: "1.0.0",
        exports: { ".": { "@ledgerhq/source": "./src/Eth.ts", default: "./lib/Eth.js" } },
      }),
      "/repo/node_modules/@ledgerhq/outside/package.json": manifestJson({
        name: "@ledgerhq/outside",
        version: "1.0.0",
        exports: { ".": { "@ledgerhq/source": "./src/index.ts" } },
      }),
      "/repo/node_modules/@ledgerhq/outside/src/index.ts": "",
    },
    symlinks: { [`${celo}/node_modules/@ledgerhq/hw-app-eth`]: eth },
  });
  const resolve = createLegacyResolver(io, files);

  it("should resolve relative specifiers inside the map", () => {
    expect(resolve("./utils", `${celo}/src/Celo.ts`)).toBe(`${celo}/src/utils.ts`);
    expect(resolve("../../hw-app-eth/src/Eth", `${celo}/src/Celo.ts`)).toBe(`${eth}/src/Eth.ts`);
  });

  it("should resolve a workspace package through the @ledgerhq/source condition to its real path", () => {
    expect(resolve("@ledgerhq/hw-app-eth", `${celo}/src/Celo.ts`)).toBe(`${eth}/src/Eth.ts`);
  });

  it("should refuse packages that resolve outside the map or not at all", () => {
    expect(resolve("@ledgerhq/outside", `${celo}/src/Celo.ts`)).toBeUndefined();
    expect(resolve("@ledgerhq/missing", `${celo}/src/Celo.ts`)).toBeUndefined();
  });
});

describe("unwrapExpression, walk, lineOf and returnedExpression", () => {
  const { program } = analyse({
    [`${PKG}/src/a.ts`]: [
      "const wrapped = ((<number>(1 as number)) satisfies number)!;",
      "const arrow = (x: number) => ({ x });",
      "function single() { return 1; }",
      "function twice(a: boolean) { if (a) { return 1; } return 2; }",
      "declare function bodiless(): number;",
      "function withCallback() { [1].map(x => { return x; }); return 7; }",
      "",
    ].join("\n"),
  });

  it("should strip every wrapper around an expression", () => {
    expect(ts.isNumericLiteral(unwrapExpression(probe(program, "wrapped")))).toBe(true);
  });

  it("should report one-based lines", () => {
    expect(lineOf(probe(program, "arrow"))).toBe(2);
  });

  it("should return the expression body, the single top-level return or nothing", () => {
    const arrow = probe(program, "arrow") as ts.ArrowFunction;
    const functions: ts.FunctionDeclaration[] = [];
    walk(program.sourceFile(`${PKG}/src/a.ts`), node => {
      if (ts.isFunctionDeclaration(node)) functions.push(node);
    });
    const [single, twice, bodiless, withCallback] = functions;
    expect(ts.isParenthesizedExpression(returnedExpression(arrow) as ts.Node)).toBe(true);
    expect(returnedExpression(single)?.getText()).toBe("1");
    expect(returnedExpression(withCallback)?.getText()).toBe("7");
    expect(returnedExpression(twice)).toBeUndefined();
    expect(returnedExpression(bodiless)).toBeUndefined();
    expect(returnedExpression(undefined)).toBeUndefined();
  });
});

describe("createEvaluator numbers", () => {
  it("should evaluate numeric literals and every wrapper", () => {
    expect(numbersOf("const v = ((0xe0 as number)!);", "v")).toEqual({
      values: [0xe0],
      complete: true,
      parameters: [],
    });
  });

  it("should unite both branches of conditionals, || and ??", () => {
    const source =
      "declare const c: boolean; declare const n: number | undefined; const v = c ? 1 : 2; const w = n ?? 3; const x = n || 4;";
    expect(numbersOf(source, "v").values).toEqual([1, 2]);
    expect(numbersOf(source, "w")).toMatchObject({ values: [3], complete: false });
    expect(numbersOf(source, "x")).toMatchObject({ values: [4], complete: false });
  });

  it.each([
    ["0x02 << 4", 0x20],
    ["0x80 | 0x01", 0x81],
    ["0xff & 0x0f", 0x0f],
    ["1 + 2", 3],
    ["5 - 2", 3],
    ["3 * 4", 12],
    ["0x80 >> 4", 0x08],
    ["-16 >>> 28", 15],
  ])("should compute %s", (expression, expected) => {
    expect(numbersOf(`const v = ${expression};`, "v")).toEqual({
      values: [expected],
      complete: true,
      parameters: [],
    });
  });

  it("should leave other operators and non-numeric operands unresolved", () => {
    expect(numbersOf("const v = 1 === 1;", "v").complete).toBe(false);
    expect(numbersOf('const v = "a" + 1;', "v")).toMatchObject({ values: [], complete: false });
  });

  it("should cap the cartesian product of binary operators", () => {
    const source = "declare const a: boolean; const v = (a ? 1 : 2) | (a ? 4 : 8);";
    expect(numbersOf(source, "v", { depth: 20, values: 3 })).toEqual({
      values: [5, 9, 6],
      complete: false,
      parameters: [],
    });
  });

  it("should negate with prefix minus and refuse other prefix operators", () => {
    expect(numbersOf("const v = -0x10;", "v").values).toEqual([-16]);
    expect(numbersOf("const v = ~1;", "v").complete).toBe(false);
  });

  it("should resolve method-local enums with the same name in their own scope", () => {
    const source = [
      "function getChallenge() { enum APDU_FIELDS { CLA = 0xe0, INS = 0x20 } const v = APDU_FIELDS.INS; return v; }",
      "function provideDomainName() { enum APDU_FIELDS { CLA = 0xe0, INS = 0x22 } const w = APDU_FIELDS.INS; return w; }",
    ].join("\n");
    expect(numbersOf(source, "v").values).toEqual([0x20]);
    expect(numbersOf(source, "w").values).toEqual([0x22]);
  });

  it("should resolve enum auto-increment, as const objects, element access, class statics and this.header", () => {
    const source = [
      "enum INS { GET = 0x05, NEXT }",
      'const HEADERS = { cla: 0xe0, "p-2": 0x07 } as const;',
      "class Command { static readonly INS = 0x10; private readonly header = { cla: 0xb0 }; read() { const h = this.header.cla; return h; } }",
      "const next = INS.NEXT;",
      "const cla = HEADERS.cla;",
      'const p2 = HEADERS["p-2"];',
      "const statics = Command.INS;",
      "",
    ].join("\n");
    expect(numbersOf(source, "next").values).toEqual([6]);
    expect(numbersOf(source, "cla").values).toEqual([0xe0]);
    expect(numbersOf(source, "p2").values).toEqual([0x07]);
    expect(numbersOf(source, "statics").values).toEqual([0x10]);
    expect(numbersOf(source, "h").values).toEqual([0xb0]);
  });

  it("should follow imports, re-exports and export * chains", () => {
    const { program, evaluator } = analyse({
      [`${PKG}/src/a.ts`]: 'import { INS, CLA } from "./barrel"; const v = INS.GET; const w = CLA;',
      [`${PKG}/src/barrel.ts`]: 'export * from "./enums"; export { CLA } from "./constants";',
      [`${PKG}/src/enums.ts`]: "export enum INS { GET = 0x30 }",
      [`${PKG}/src/constants.ts`]: "export const CLA = 0xe0;",
    });
    expect(evaluator.numbers(probe(program, "v")).values).toEqual([0x30]);
    expect(evaluator.numbers(probe(program, "w")).values).toEqual([0xe0]);
  });

  it("should stop on cycles, on the depth limit and on unknown references", () => {
    expect(numbersOf("const a: number = b; const b: number = a; const v = a;", "v").complete).toBe(
      false,
    );
    expect(
      numbersOf("const a = 1; const b = a; const c = b; const v = c;", "v", {
        depth: 2,
        values: 32,
      }).complete,
    ).toBe(false);
    expect(numbersOf("const v = unknownThing;", "v").complete).toBe(false);
    expect(numbersOf("const v = undefined;", "v").complete).toBe(false);
    expect(
      numbersOf("declare const i: number; const list = [1, 2]; const v = list[i];", "v").complete,
    ).toBe(false);
  });

  it("should unite a let initializer with its plain reassignments in the same function", () => {
    const source = [
      "function f(o: { ins?: number }, other: { p: number }) {",
      "  let complete = 0x02;",
      "  complete = 0x03;",
      "  let partial = o.ins;",
      "  partial = 0x04;",
      "  partial += 1;",
      "  let unrelated = 0;",
      "  unrelated = 9;",
      "  other.p = 7;",
      "  var noInit;",
      "  noInit = 5;",
      "  const v = complete; const w = partial; const x = noInit;",
      "  return [v, w, x, unrelated];",
      "}",
    ].join("\n");
    expect(numbersOf(source, "v")).toEqual({ values: [2, 3], complete: true, parameters: [] });
    expect(numbersOf(source, "w")).toMatchObject({ values: [4], complete: false });
    expect(numbersOf(source, "x")).toMatchObject({ values: [5], complete: false });
  });

  it("should leave const declarations without initializer and enum members without constant unresolved", () => {
    const source = [
      'enum E { A = "abc".length }',
      "const items = [1];",
      "for (const item of items) { const v = item; }",
      "const w = E.A;",
      "class K { declare field: number; read() { const x = this.field; return x; } }",
      "const { destructured } = { destructured: 1 };",
      "const y = destructured;",
      "const z = { missingValue }.missingValue;",
    ].join("\n");
    expect(numbersOf(source, "v").complete).toBe(false);
    expect(numbersOf(source, "w").complete).toBe(false);
    expect(numbersOf(source, "x").complete).toBe(false);
    expect(numbersOf(source, "y").complete).toBe(false);
    expect(numbersOf(source, "z").complete).toBe(false);
  });

  it("should return parameter references unless bindings supply the argument", () => {
    const source = [
      "function send(instruction: number, { ins: renamed, p1 }: { ins: number; p1: number }) {",
      "  const v = instruction; const w = renamed; const x = p1;",
      "  return [v, w, x];",
      "}",
      "send(0x05, { ins: 0x06, p1: 0x07 });",
    ].join("\n");
    const { program, evaluator } = analyse({ [`${PKG}/src/a.ts`]: source });
    const owner = findNode(program, `${PKG}/src/a.ts`, ts.isFunctionDeclaration);
    const instruction = evaluator.numbers(probe(program, "v"));
    expect(instruction.parameters).toEqual([{ owner, index: 0, property: undefined }]);
    expect(evaluator.numbers(probe(program, "w")).parameters).toEqual([
      { owner, index: 1, property: "ins" },
    ]);
    expect(evaluator.numbers(probe(program, "x")).parameters).toEqual([
      { owner, index: 1, property: "p1" },
    ]);
    const [call] = evaluator.callSites(owner);
    const bindings = evaluator.bindCall(owner, call);
    expect(evaluator.numbers(probe(program, "v"), bindings).values).toEqual([0x05]);
    expect(evaluator.numbers(probe(program, "w"), bindings).values).toEqual([0x06]);
    expect(evaluator.numbers(probe(program, "x"), bindings).values).toEqual([0x07]);
  });

  it("should evaluate calls to functions with a single returned expression", () => {
    const source = [
      "const pick = (p1: number) => p1 | 0x80;",
      "function header({ ins }: { ins: number }) { return ins; }",
      "function loop(n: number): number { return loop(n); }",
      "function nothing() {}",
      "const v = pick(0x01);",
      "const w = header({ ins: 0x02 });",
      "const x = loop(1);",
      "const y = nothing();",
      "const z = Math.max(1, 2);",
    ].join("\n");
    expect(numbersOf(source, "v").values).toEqual([0x81]);
    expect(numbersOf(source, "w").values).toEqual([0x02]);
    expect(numbersOf(source, "x").complete).toBe(false);
    expect(numbersOf(source, "y").complete).toBe(false);
    expect(numbersOf(source, "z").complete).toBe(false);
  });

  it("should accept an undefined expression as unresolved", () => {
    const { evaluator } = analyse({ [`${PKG}/src/a.ts`]: "" });
    expect(evaluator.numbers(undefined).complete).toBe(false);
    expect(evaluator.strings(undefined).complete).toBe(false);
  });
});

describe("createEvaluator strings and keys", () => {
  it("should read strings, template literals, arrays and sets", () => {
    const source = [
      'const LEDGER_OS_NAME = "BOLOS";',
      "const tpl = `OLOS`;",
      "declare const x: string;",
      "const sub = `a${x}`;",
      "const names = [LEDGER_OS_NAME, tpl];",
      'const set = new Set(["A", "B"]);',
      "const empty = new Set();",
      "const bare = new Set;",
      "const map = new Map();",
      'const mixed = [1, "one"];',
    ].join("\n");
    expect(stringsOf(source, "names").values).toEqual(["BOLOS", "OLOS"]);
    expect(stringsOf(source, "sub").complete).toBe(false);
    expect(stringsOf(source, "set").values).toEqual(["A", "B"]);
    expect(stringsOf(source, "empty")).toEqual({ values: [], complete: true, parameters: [] });
    expect(stringsOf(source, "bare")).toEqual({ values: [], complete: true, parameters: [] });
    expect(stringsOf(source, "map").complete).toBe(false);
    expect(stringsOf(source, "mixed")).toMatchObject({ values: ["one"], complete: false });
  });

  it("should read literal, computed, numeric and private property keys", () => {
    const source = [
      'const CODE = "6a80";',
      "declare const dynamic: string;",
      'const map = { plain: 1, "quoted": 2, [CODE]: 3, 0x10: 4, [dynamic]: 5 };',
      "class K { #secret = 1; }",
    ].join("\n");
    const { program, evaluator } = analyse({ [`${PKG}/src/a.ts`]: source });
    const literal = probe(program, "map") as ts.ObjectLiteralExpression;
    const keys = literal.properties.map(property =>
      evaluator.propertyKey(property.name as ts.PropertyName),
    );
    expect(keys).toEqual(["plain", "quoted", "6a80", "16", undefined]);
    const privateField = findNode(program, `${PKG}/src/a.ts`, ts.isPropertyDeclaration);
    expect(evaluator.propertyKey(privateField.name)).toBeUndefined();
  });
});

describe("createEvaluator elements and objects", () => {
  const source = [
    "const BASE = [0xe0, 0x01] as const;",
    "const APDU = [...BASE, 0x00, 0x00, undefined];",
    "declare const unknownList: number[];",
    "const SPREAD_UNKNOWN = [...unknownList, 1];",
    "const ALIAS = APDU;",
    "const HEADER = { cla: 0xe0, ins: 0x02 };",
    "const build = (p1: number) => ({ ...HEADER, p1 });",
    "function blockBuild(p2: number) { return { cla: 0xb0, ins: 0x01, p2 }; }",
    "const fromCall = build(0x01);",
    "const fromBlock = blockBuild(0x03);",
    "const fromAlias = HEADER;",
    "const notObject = 1;",
    "const notArray = HEADER;",
    "const fromUnknownCall = unknownFactory();",
    "const NESTED = { inner: { cla: 0xe1, ins: 0x03 } };",
    "const fromProperty = NESTED.inner;",
    "class WithHeader { private readonly header = { cla: 0xe2, ins: 0x04 }; read() { const fromField = this.header; return fromField; } }",
    "function fromParameter(list: number[]) { const fromParam = list; return fromParam; }",
  ].join("\n");
  const { program, evaluator } = analyse({ [`${PKG}/src/a.ts`]: source });

  it("should flatten array literals through identifiers, as const and resolvable spreads", () => {
    expect(evaluator.elements(probe(program, "ALIAS"))?.map(element => element.getText())).toEqual([
      "0xe0",
      "0x01",
      "0x00",
      "0x00",
      "undefined",
    ]);
    expect(
      evaluator.elements(probe(program, "SPREAD_UNKNOWN"))?.map(element => element.getText()),
    ).toEqual(["...unknownList", "1"]);
    expect(evaluator.elements(probe(program, "notArray"))).toBeUndefined();
  });

  it("should stop following identifiers at the depth limit", () => {
    const limited = createEvaluator(program, { depth: 0, values: 32 });
    expect(limited.elements(probe(program, "ALIAS"))).toBeUndefined();
    expect(limited.objectLiteral(probe(program, "fromAlias"))).toBeUndefined();
  });

  it("should find object literals through identifiers and factory calls with bound parameters", () => {
    expect(evaluator.objectLiteral(probe(program, "fromAlias"))?.getText()).toBe(
      "{ cla: 0xe0, ins: 0x02 }",
    );
    const fromCall = evaluator.objectSource(probe(program, "fromCall"));
    expect(fromCall?.literal.getText()).toBe("{ ...HEADER, p1 }");
    const p1 = fromCall?.literal.properties[1] as ts.ShorthandPropertyAssignment;
    expect(evaluator.numbers(p1.name, fromCall?.bindings).values).toEqual([0x01]);
    const fromBlock = evaluator.objectSource(probe(program, "fromBlock"));
    const p2 = fromBlock?.literal.properties[2] as ts.ShorthandPropertyAssignment;
    expect(evaluator.numbers(p2.name, fromBlock?.bindings).values).toEqual([0x03]);
    expect(evaluator.objectLiteral(probe(program, "notObject"))).toBeUndefined();
    expect(evaluator.objectLiteral(probe(program, "fromUnknownCall"))).toBeUndefined();
  });

  it("should follow property assignments and class fields but not parameters", () => {
    expect(evaluator.objectLiteral(probe(program, "fromProperty"))?.getText()).toBe(
      "{ cla: 0xe1, ins: 0x03 }",
    );
    expect(evaluator.objectLiteral(probe(program, "fromField"))?.getText()).toBe(
      "{ cla: 0xe2, ins: 0x04 }",
    );
    expect(evaluator.elements(probe(program, "fromParam"))).toBeUndefined();
  });
});

describe("createEvaluator call sites and bindings", () => {
  const source = [
    "class App {",
    "  async #sendChunks(cla: number, ins: number) { return [cla, ins]; }",
    "  getVersion() { return this.#sendChunks(0x00, 0x03); }",
    "  sign() { return this.#sendChunks(0x00, 0x04); }",
    "  unused(a: number) { return a; }",
    "}",
    "function chunked({ ins }: { ins: number }, extra?: number) { return [ins, extra]; }",
    "declare const options: { ins: number };",
    "chunked(options);",
    "chunked({ ins: 0x06 });",
    "chunked(...[]);",
    "chunked();",
    "notDeclaredAnywhere();",
  ].join("\n");
  const { program, evaluator } = analyse({ [`${PKG}/src/a.ts`]: source });
  const methods = (index: number) =>
    findNode(program, `${PKG}/src/a.ts`, ts.isMethodDeclaration, index);

  it("should index the callers of a private method", () => {
    expect(evaluator.callSites(methods(0)).map(call => call.getText())).toEqual([
      "this.#sendChunks(0x00, 0x03)",
      "this.#sendChunks(0x00, 0x04)",
    ]);
    expect(evaluator.callSites(methods(3))).toEqual([]);
  });

  it("should bind positional and destructured parameters and skip what the call does not provide", () => {
    const chunked = findNode(program, `${PKG}/src/a.ts`, ts.isFunctionDeclaration);
    const [withIdentifier, withLiteral, withSpread, withNothing] = evaluator.callSites(chunked);
    expect(evaluator.bindCall(chunked, withIdentifier).size).toBe(0);
    expect(
      [...evaluator.bindCall(chunked, withLiteral).values()].map(value => value.getText()),
    ).toEqual(["0x06"]);
    expect(evaluator.bindCall(chunked, withSpread).size).toBe(0);
    expect(evaluator.bindCall(chunked, withNothing).size).toBe(0);
  });

  it("should resolve aliased import symbols", () => {
    const aliased = analyse({
      [`${PKG}/src/a.ts`]: 'import { C } from "./c"; const v = C; const literal = 1;',
      [`${PKG}/src/c.ts`]: "export const C = 1;",
    });
    const identifier = probe(aliased.program, "v");
    expect(aliased.evaluator.symbolOf(identifier)?.valueDeclaration?.getSourceFile().fileName).toBe(
      `${PKG}/src/c.ts`,
    );
    expect(aliased.evaluator.symbolOf(probe(aliased.program, "literal"))).toBeUndefined();
  });
});
