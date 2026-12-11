import { describe, expect, it } from "@jest/globals";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { applyEdits } from "../src/edits.ts";
import { collectNativeUiImports, collectReferences, createImportPlan } from "../src/imports.ts";
import { resolveToken } from "../src/rows.ts";
import { transform } from "../src/index.ts";
import { casesOf } from "./helpers/cases.ts";

const LUMEN = "@ledgerhq/lumen-ui-rnative";

function run(source: string, fileName = "input.tsx") {
  return transform(source, { recipes: ["box-flex"], fileName });
}

function syntaxErrors(code: string): readonly ts.Diagnostic[] {
  const { diagnostics } = ts.transpileModule(code, {
    fileName: "input.tsx",
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve },
  });
  return diagnostics ?? [];
}

function component(attributes: string, tag = "Flex"): string {
  return [
    `import { ${tag} } from "@ledgerhq/native-ui";`,
    `export const Fixture = () => <${tag} ${attributes}><Text /></${tag}>;`,
    "",
  ].join("\n");
}

const TOKEN_KEYS = new Set([
  "margin",
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "padding",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "top",
  "right",
  "bottom",
  "left",
  "borderRadius",
]);

const TOKEN_VALUE = /^-?(s\d+|none|xs|sm)$/;

const NUMERIC_KEYS = new Set(["flex", "zIndex", "opacity"]);

function isNumericLiteral(node: ts.Expression): boolean {
  if (ts.isPrefixUnaryExpression(node)) return ts.isNumericLiteral(node.operand);
  return ts.isNumericLiteral(node);
}

function lxObjects(code: string): ts.ObjectLiteralExpression[] {
  const sourceFile = ts.createSourceFile(
    "expected.tsx",
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const found: ts.ObjectLiteralExpression[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === "lx" &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression &&
      ts.isObjectLiteralExpression(node.initializer.expression)
    ) {
      found.push(node.initializer.expression);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

describe("lx values", () => {
  const outputs = casesOf("box-flex").map(({ label, dir }) => ({
    label,
    code: fs.readFileSync(path.join(dir, "expected.tsx"), "utf8"),
  }));

  it("sees an lx object in the box-flex fixtures", () => {
    expect(outputs.flatMap(({ code }) => lxObjects(code)).length).toBeGreaterThan(10);
  });

  it.each(outputs)("$label: a scaled key holds a token, never a raw number", ({ code }) => {
    for (const object of lxObjects(code)) {
      for (const property of object.properties) {
        if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name)) continue;
        if (!TOKEN_KEYS.has(property.name.text)) continue;
        expect(ts.isStringLiteral(property.initializer)).toBe(true);
        expect((property.initializer as ts.StringLiteral).text).toMatch(TOKEN_VALUE);
      }
    }
  });

  it.each(outputs)(
    "$label: flex, zIndex and opacity hold a numeric literal, never a string",
    ({ code }) => {
      for (const object of lxObjects(code)) {
        for (const property of object.properties) {
          if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name)) continue;
          if (!NUMERIC_KEYS.has(property.name.text)) continue;
          expect(isNumericLiteral(property.initializer)).toBe(true);
        }
      }
    },
  );

  it("sees a numeric key in an lx object", () => {
    const keys = outputs.flatMap(({ code }) =>
      lxObjects(code).flatMap(object =>
        object.properties.flatMap(property =>
          ts.isPropertyAssignment(property) && ts.isIdentifier(property.name)
            ? [property.name.text]
            : [],
        ),
      ),
    );
    for (const key of NUMERIC_KEYS) expect(keys).toContain(key);
  });
});

describe("resolveToken", () => {
  it("maps the indexes of the scale to tokens and leaves index 14 to style", () => {
    expect(resolveToken("mt", 3)).toEqual({ lx: [["marginTop", "s8"]] });
    expect(resolveToken("px", 13)).toEqual({
      lx: [
        ["paddingLeft", "s96"],
        ["paddingRight", "s96"],
      ],
    });
    expect(resolveToken("mt", 14)).toEqual({ style: [["marginTop", 120]], reason: "off-scale" });
  });

  it("negates a margin token and treats a negative padding or offset as raw px", () => {
    expect(resolveToken("mt", -3)).toEqual({ lx: [["marginTop", "-s8"]] });
    expect(resolveToken("pt", -3)).toEqual({ style: [["paddingTop", -3]], reason: "off-scale" });
    expect(resolveToken("top", -3)).toEqual({ style: [["top", -3]], reason: "off-scale" });
  });

  it("reads borderRadius against the radii scale only", () => {
    expect(resolveToken("borderRadius", 2)).toEqual({ lx: [["borderRadius", "sm"]] });
    expect(resolveToken("borderRadius", 3)).toEqual({
      style: [["borderRadius", 3]],
      reason: "off-scale",
    });
    expect(resolveToken("borderRadius", "auto")).toBeUndefined();
    expect(resolveToken("borderRadius", "50%")).toEqual({
      style: [["borderRadius", "50%"]],
      reason: "percent",
    });
  });

  it("refuses a prop with no scale and an unsupported string", () => {
    expect(resolveToken("width", 1)).toBeUndefined();
    expect(resolveToken("mt", "16px")).toBeUndefined();
  });
});

describe("box-flex transform", () => {
  it("converts the nine layout props of a single element", () => {
    const { code, report } = run(
      component(
        'alignItems="center" flexDirection="row" justifyContent="center" flex={1} ' +
          'alignSelf="center" position="relative" zIndex={1} opacity={0.5} overflow="hidden"',
      ),
    );
    expect(code).toContain(
      '<Box lx={{ alignItems: "center", flexDirection: "row", justifyContent: "center", ' +
        'flex: 1, alignSelf: "center", position: "relative", zIndex: 1, opacity: 0.5, ' +
        'overflow: "hidden" }}>',
    );
    expect(report.converted).toHaveLength(1);
    expect(syntaxErrors(code)).toEqual([]);
  });

  it.each([
    ["flex={0}", "flex"],
    ["flex={-1}", "flex"],
    ['flex="1"', "flex"],
    ["flex={ratio}", "flex"],
    ['opacity="0.5"', "opacity"],
    ["opacity={fade}", "opacity"],
    ['zIndex="2"', "zIndex"],
    ["alignItems={1}", "alignItems"],
    ['alignItems={["center"]}', "alignItems"],
    ["alignItems={{ base: 1 }}", "alignItems"],
    ["alignItems={['center'] as const}", "alignItems"],
    ["alignItems={cond ? ['center'] : 'center'}", "alignItems"],
    ["alignItems={responsive}", "alignItems"],
    ["alignItems", "alignItems"],
  ])("leaves %s in place", (attributes, prop) => {
    const { code, report } = run(component(attributes));
    expect(code).toBe(component(attributes));
    expect(report.leftInPlace.map(entry => [entry.prop, entry.reason])).toEqual([
      [prop, "unlisted-prop"],
    ]);
  });

  it("leaves an expression that would move before a retained prop with a side effect", () => {
    const attributes =
      "alignItems={flag ? 'center' : 'flex-start'} testID={(flag = false, 'row')} " +
      "justifyContent={flag ? 'center' : 'flex-end'}";
    const { code, report } = run(component(attributes));
    expect(code).toBe(component(attributes));
    expect(report.leftInPlace.map(entry => [entry.prop, entry.reason])).toEqual([
      ["justifyContent", "unlisted-prop"],
    ]);
  });

  it("converts expressions around retained props that cannot have a side effect", () => {
    const { report } = run(
      component(
        "alignItems={flag ? 'center' : 'flex-start'} testID={id} " +
          "justifyContent={flag ? 'center' : 'flex-end'}",
      ),
    );
    expect(report.converted).toHaveLength(1);
  });

  it("converts a nested Flex inside a layout value that is left in place without overlapping edits", () => {
    const { code, report } = run(component("alignItems={alignmentOf(<Flex />)}"));
    expect(code).toContain("alignItems={alignmentOf(<Box />)}");
    expect(report.leftInPlace.map(entry => [entry.prop, entry.reason])).toEqual([
      ["alignItems", "unlisted-prop"],
    ]);
    expect(syntaxErrors(code)).toEqual([]);
  });

  it("accepts a numeric literal for flex, zIndex and opacity and a conditional of string literals for an enum key", () => {
    const { code } = run(
      component(
        "flex={2} zIndex={-1} opacity={0.5} alignSelf={wide ? 'center' : 'flex-start' as const} position={`absolute`}",
      ),
    );
    expect(code).toContain(
      "lx={{ flex: 2, zIndex: -1, opacity: 0.5, alignSelf: wide ? 'center' : 'flex-start' as const, position: `absolute` }}",
    );
  });

  it("leaves the ScrollView props of a ScrollContainer out of a Flex", () => {
    const { report } = run(component("contentContainerStyle={{}} showsHorizontalScrollIndicator"));
    expect(report.leftInPlace.map(entry => [entry.prop, entry.reason])).toEqual([
      ["contentContainerStyle", "unlisted-prop"],
      ["showsHorizontalScrollIndicator", "unlisted-prop"],
    ]);
  });

  it("keeps the comment after a removed attribute and never joins the next attribute to it", () => {
    const source = [
      'import { Flex } from "@ledgerhq/native-ui";',
      "export const Fixture = () => (",
      "  <Flex",
      '    alignItems="center" // first',
      "    mt={3} // second",
      '    testID="x"',
      "  />",
      ");",
      "",
    ].join("\n");
    const { code } = run(source);
    expect(code).toContain('lx={{ alignItems: "center", marginTop: "s8" }} // first');
    expect(code).toContain('testID="x"');
    expect(syntaxErrors(code)).toEqual([]);
  });

  it("scans a plain .ts file and reports a styled wrapper", () => {
    const source = [
      'import styled from "styled-components/native";',
      'import { Flex } from "@ledgerhq/native-ui";',
      "",
      "export const Overlay = styled(Flex)`",
      "  flex: 1;",
      "`;",
      "",
    ].join("\n");
    const result = run(source, "styles.ts");
    expect(result.code).toBe(source);
    expect(result.report.leftInPlace).toEqual([
      { component: "Flex", prop: "*", line: 4, reason: "styled-wrapper", action: "kept" },
    ]);
  });

  it("reports a Box and a Flex with their own component names", () => {
    const source = [
      'import { Box, Flex } from "@ledgerhq/native-ui";',
      'export const A = () => <Box bg="red" />;',
      'export const B = () => <Flex bg="red" />;',
      "",
    ].join("\n");
    expect(run(source).report.leftInPlace.map(entry => entry.component)).toEqual(["Box", "Flex"]);
  });

  it("does not convert a scroll-container prop on a Flex", () => {
    const { report } = run(component("horizontal"));
    expect(report.leftInPlace.map(entry => [entry.prop, entry.reason])).toEqual([
      ["horizontal", "unlisted-prop"],
    ]);
  });

  it("leaves an unused native-ui Box binding and aliases the Lumen Box", () => {
    const source = [
      'import { Box, Flex } from "@ledgerhq/native-ui";',
      "export const Fixture = () => <Flex mt={3} />;",
      "",
    ].join("\n");
    const { code } = run(source);
    expect(code.split("\n").slice(0, 2)).toEqual([
      'import { Box } from "@ledgerhq/native-ui";',
      `import { Box as LumenBox } from "${LUMEN}";`,
    ]);
  });

  it("inserts the Lumen Box before the first specifier and keeps its comments", () => {
    const source = [
      'import { Flex } from "@ledgerhq/native-ui";',
      "import {",
      "  Button, // action",
      `} from "${LUMEN}";`,
      "export const Fixture = () => <Flex mt={3} />;",
      "",
    ].join("\n");
    expect(run(source).code.split("\n").slice(0, 3)).toEqual([
      "import {",
      "  Box, Button, // action",
      `} from "${LUMEN}";`,
    ]);
  });

  it("does not extend a type-only Lumen import", () => {
    const source = [
      'import { Flex } from "@ledgerhq/native-ui";',
      `import type { LxProps } from "${LUMEN}";`,
      "export const Fixture = (props: LxProps) => <Flex mt={3} />;",
      "",
    ].join("\n");
    expect(run(source).code.split("\n").slice(0, 3)).toEqual([
      `import { Box } from "${LUMEN}";`,
      `import type { LxProps } from "${LUMEN}";`,
      'export const Fixture = (props: LxProps) => <Box lx={{ marginTop: "s8" }} />;',
    ]);
  });
});

describe("named imports of the import plan", () => {
  const source = 'import { Box } from "@ledgerhq/native-ui";\nexport const Fixture = Box;\n';
  const sourceFile = ts.createSourceFile(
    "input.tsx",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const imports = collectNativeUiImports(sourceFile);
  const references = collectReferences(sourceFile, new Set(["Box"]));
  const request = { module: LUMEN, imported: "Box", locals: ["Box", "LumenBox"] };

  it("answers the next free local name without recording the import", () => {
    const plan = createImportPlan(sourceFile, references);
    expect(plan.resolveNamed(request)).toBe("LumenBox");
    expect(plan.edits()).toEqual([]);
  });

  it("frees a local name the recipe is about to drop", () => {
    const plan = createImportPlan(sourceFile, references);
    plan.markConverted(imports.components[0]);
    expect(plan.bindNamed({ ...request, releasing: new Set(["Box"]) })).toBe("Box");
    expect(applyEdits(source, plan.edits())).toContain(`import { Box } from "${LUMEN}";`);
  });

  it("answers undefined when no candidate is free", () => {
    const plan = createImportPlan(sourceFile, references);
    expect(plan.bindNamed({ ...request, locals: ["Box"] })).toBeUndefined();
    expect(plan.edits()).toEqual([]);
  });
});
