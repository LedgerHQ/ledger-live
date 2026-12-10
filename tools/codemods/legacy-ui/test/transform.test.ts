import { describe, expect, it } from "@jest/globals";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { applyEdits } from "../src/edits.ts";
import { OverlappingEditsError } from "../src/errors.ts";
import {
  collectNativeUiImports,
  collectReferences,
  createImportPlan,
  excludeShadowedElements,
} from "../src/imports.ts";
import { resolveSpace } from "../src/rows.ts";
import { transform } from "../src/index.ts";
import type { FileReport, RecipeId } from "../src/index.ts";

import { cases, casesOf } from "./helpers/cases.ts";

function run(source: string, recipes: readonly RecipeId[] = ["scroll-container"]) {
  return transform(source, { recipes, fileName: "input.tsx" });
}

function convert(attributes: string) {
  return run(
    [
      `import { ScrollContainer } from "@ledgerhq/native-ui";`,
      `export const Fixture = () => <ScrollContainer ${attributes}><Box /></ScrollContainer>;`,
      "",
    ].join("\n"),
  ).code;
}

function rewrite(specifiers: string) {
  return run(
    [
      `import ${specifiers} from "@ledgerhq/native-ui";`,
      "export const Fixture = () => <ScrollContainer mt={2}><Box /></ScrollContainer>;",
      "",
    ].join("\n"),
  ).code.split("\n")[0];
}

describe("fixtures", () => {
  it.each(cases)("$label", ({ dir, recipes }) => {
    const input = fs.readFileSync(path.join(dir, "input.tsx"), "utf8");
    const expected = fs.readFileSync(path.join(dir, "expected.tsx"), "utf8");
    const report: FileReport = JSON.parse(fs.readFileSync(path.join(dir, "report.json"), "utf8"));

    const result = run(input, recipes);
    expect(result.code).toBe(expected);
    expect(result.report).toEqual(report);

    const again = run(result.code, recipes);
    expect(again.code).toBe(result.code);
    expect(again.report.converted).toEqual([]);
  });

  it.each(cases)("$label exports Fixture from both modules", ({ dir }) => {
    for (const file of ["input.tsx", "expected.tsx"]) {
      const sourceFile = ts.createSourceFile(
        file,
        fs.readFileSync(path.join(dir, file), "utf8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const exportsFixture = sourceFile.statements.some(
        statement =>
          ts.isVariableStatement(statement) &&
          statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword) &&
          statement.declarationList.declarations.some(
            declaration => ts.isIdentifier(declaration.name) && declaration.name.text === "Fixture",
          ),
      );
      expect(exportsFixture).toBe(true);
    }
  });

  it.each(cases)("$label: expected.tsx has no syntax error", ({ dir }) => {
    const expected = fs.readFileSync(path.join(dir, "expected.tsx"), "utf8");
    const { diagnostics } = ts.transpileModule(expected, {
      fileName: "expected.tsx",
      reportDiagnostics: true,
      compilerOptions: { jsx: ts.JsxEmit.Preserve },
    });
    expect(diagnostics ?? []).toEqual([]);
  });

  function reportsOf(recipe: RecipeId): FileReport[] {
    return casesOf(recipe).map(
      ({ dir }) => JSON.parse(fs.readFileSync(path.join(dir, "report.json"), "utf8")) as FileReport,
    );
  }

  function reasonsOf(recipe: RecipeId): string[] {
    const reasons = reportsOf(recipe).flatMap(report =>
      report.leftInPlace.map(entry => entry.reason),
    );
    return [...new Set(reasons)].sort();
  }

  it("covers every reason of scroll-container", () => {
    expect(reasonsOf("scroll-container")).toEqual(
      [
        "auto",
        "children-as-items",
        "color",
        "name-conflict",
        "non-jsx-reference",
        "off-scale",
        "percent",
        "props-type-import",
        "spread",
        "style-and-system-prop",
        "styled-wrapper",
        "unlisted-prop",
      ].sort(),
    );
  });

  it("covers every reason of box-flex", () => {
    expect(reasonsOf("box-flex")).toEqual(
      [
        "auto",
        "color",
        "gap-unverified",
        "name-conflict",
        "non-jsx-reference",
        "off-scale",
        "percent",
        "props-type-import",
        "spread",
        "style-and-system-prop",
        "styled-wrapper",
        "unlisted-prop",
      ].sort(),
    );
  });

  it("converts at least one element for every row of box-flex", () => {
    const rows = reportsOf("box-flex").flatMap(report => report.converted.map(entry => entry.row));
    expect([...new Set(rows)].sort()).toEqual(
      [
        "layout-passthrough",
        "offset-scale",
        "radius-scale",
        "rn-passthrough",
        "spacing-scale",
      ].sort(),
    );
  });
});

describe("transform", () => {
  it("leaves a file that does not import native-ui untouched", () => {
    const source = "export const Fixture = () => <ScrollContainer mt={3} />;\n";
    expect(run(source)).toEqual({ code: source, report: { converted: [], leftInPlace: [] } });
  });

  it("leaves a file with a syntax error untouched", () => {
    const source =
      'import { ScrollContainer } from "@ledgerhq/native-ui";\nconst x = <ScrollContainer mt={3}>;\n';
    expect(run(source).code).toBe(source);
  });

  it("reports a styled wrapper in a plain .ts file and leaves the file unchanged", () => {
    const source = [
      'import styled from "styled-components/native";',
      'import { ScrollContainer } from "@ledgerhq/native-ui";',
      "",
      "export const Screen = styled(ScrollContainer)`",
      "  flex: 1;",
      "`;",
      "export const cast = <string>JSON.parse('\"x\"');",
      "",
    ].join("\n");
    const result = transform(source, { recipes: ["scroll-container"], fileName: "styles.ts" });
    expect(result.code).toBe(source);
    expect(result.report).toEqual({
      converted: [],
      leftInPlace: [
        {
          component: "ScrollContainer",
          prop: "*",
          line: 4,
          reason: "styled-wrapper",
          action: "kept",
        },
      ],
    });
  });

  it("scans .ts, .mts and .cts files but not declaration files", () => {
    const source =
      'import { ScrollContainer } from "@ledgerhq/native-ui";\nstyled(ScrollContainer);\n';
    const reported = (fileName: string) =>
      transform(source, { recipes: ["scroll-container"], fileName }).report.leftInPlace.length;
    expect(["a.ts", "a.mts", "a.cts"].map(reported)).toEqual([1, 1, 1]);
    expect(["a.d.ts", "a.d.mts", "a.d.cts", "a.js"].map(reported)).toEqual([0, 0, 0, 0]);
  });

  it("still leaves onTouchEnd on a ScrollContainer in place", () => {
    const source =
      'import { ScrollContainer } from "@ledgerhq/native-ui";\nexport const Fixture = () => <ScrollContainer onTouchEnd={() => undefined} />;\n';
    const result = run(source);
    expect(result.code).toBe(source);
    expect(result.report.leftInPlace.map(entry => [entry.prop, entry.reason])).toEqual([
      ["onTouchEnd", "unlisted-prop"],
    ]);
  });

  it("converts nothing when no recipe is named", () => {
    const source =
      'import { ScrollContainer } from "@ledgerhq/native-ui";\nexport const Fixture = () => <ScrollContainer mt={3} />;\n';
    const result = transform(source, { recipes: [], fileName: "input.tsx" });
    expect(result.code).toBe(source);
  });

  it("keeps the comments and the formatting around an untouched element", () => {
    const source = [
      'import { ScrollContainer } from "@ledgerhq/native-ui";',
      "",
      "// keep me",
      "export const Fixture = () => (",
      "  <ScrollContainer   mt={3} /* inline */ >",
      "    {/* child */}",
      "  </ScrollContainer>",
      ");",
      "",
    ].join("\n");
    const { code } = run(source);
    expect(code).toContain("// keep me");
    expect(code).toContain("/* inline */");
    expect(code).toContain("{/* child */}");
  });
});

describe("space props removal next to comments", () => {
  it.each([
    [
      `mt={3} // top\n  mb={2} testID="x"`,
      `style={{ marginTop: 8, marginBottom: 4 }} // top\n testID="x"`,
    ],
    [`mt={3} // top\n  mb={2}`, `style={{ marginTop: 8, marginBottom: 4 }} // top\n`],
    [
      `mt={3} /* top */ mb={2} testID="x"`,
      `style={{ marginTop: 8, marginBottom: 4 }} /* top */ testID="x"`,
    ],
    [`mt={3} mb={2} ml={1}`, `style={{ marginTop: 8, marginBottom: 4, marginLeft: 2 }}`],
  ])("%s", (attributes, converted) => {
    const code = convert(attributes);
    expect(code).toContain(`<Animated.ScrollView ${converted}`);
    const { diagnostics } = ts.transpileModule(code, {
      fileName: "input.tsx",
      reportDiagnostics: true,
      compilerOptions: { jsx: ts.JsxEmit.Preserve },
    });
    expect(diagnostics ?? []).toEqual([]);
  });
});

describe("import clause rewrite", () => {
  it.each([
    ["{ Box, ScrollContainer }", 'import { Box } from "@ledgerhq/native-ui";'],
    ["{ ScrollContainer, Box }", 'import { Box } from "@ledgerhq/native-ui";'],
    ["{ Box, ScrollContainer, }", 'import { Box, } from "@ledgerhq/native-ui";'],
    ["{ Box, /* a */ ScrollContainer }", 'import { Box, /* a */  } from "@ledgerhq/native-ui";'],
    ["{ Box /* b */, ScrollContainer }", 'import { Box /* b */ } from "@ledgerhq/native-ui";'],
  ])("%s", (specifiers, expected) => {
    expect(rewrite(specifiers)).toBe(expected);
  });

  it("keeps the comment of a kept specifier when the last specifier has no trailing comma", () => {
    const source = [
      "import {",
      "  Box, // layout wrapper",
      "  ScrollContainer // scroller",
      `} from "@ledgerhq/native-ui";`,
      "export const Fixture = () => <ScrollContainer mt={2}><Box /></ScrollContainer>;",
      "",
    ].join("\n");
    expect(run(source).code.split("\n").slice(0, 4)).toEqual([
      "import {",
      "  Box, // layout wrapper",
      `} from "@ledgerhq/native-ui";`,
      `import Animated from "react-native-reanimated";`,
    ]);
  });
});

describe("import clause rewrite with a default import", () => {
  const deep = "@ledgerhq/native-ui/components/Layout/ScrollContainer/index";

  it("drops the default and keeps the props type", () => {
    const source = [
      `import ScrollContainer, { type FlexBoxProps } from "${deep}";`,
      "export const Fixture = () => <ScrollContainer mt={2} />;",
      "",
    ].join("\n");
    expect(run(source).code.split("\n")[0]).toBe(`import { type FlexBoxProps } from "${deep}";`);
  });
});

describe("deep path imports", () => {
  const source = [
    'import { ScrollContainer } from "@ledgerhq/native-ui";',
    'import { Slides } from "@ledgerhq/native-ui/components/Layout/Slides/index";',
    'import type { FlexBoxProps } from "@ledgerhq/native-ui/components/Layout/Flex/index";',
    "export const Fixture = () => <ScrollContainer mt={2}><Slides /></ScrollContainer>;",
    "",
  ].join("\n");

  it("reads a named value import as a component and a Props name as a props type", () => {
    const sourceFile = ts.createSourceFile(
      "input.tsx",
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const { components, typeImports } = collectNativeUiImports(sourceFile);
    expect(components.map(binding => binding.component)).toEqual(["ScrollContainer", "Slides"]);
    expect(typeImports.map(typeImport => typeImport.name)).toEqual(["FlexBoxProps"]);
  });

  it("reports only the props type", () => {
    const { leftInPlace } = run(source).report;
    expect(leftInPlace.map(entry => [entry.component, entry.reason])).toEqual([
      ["FlexBoxProps", "props-type-import"],
    ]);
  });
});

describe("import plan", () => {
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

  it("adds only the imports that were requested", () => {
    const plan = createImportPlan(sourceFile, references);
    plan.markConverted(imports.components[0]);
    expect(plan.bindDefault("@lumen/ui", "Lumen")).toBe("Lumen");
    const code = applyEdits(source, plan.edits());
    expect(code).toContain('import Lumen from "@lumen/ui";');
    expect(code).not.toContain("react-native-reanimated");
  });

  it("answers undefined when the preferred name is taken, without recording the import", () => {
    const plan = createImportPlan(sourceFile, references);
    expect(plan.bindDefault("react-native", "Box")).toBeUndefined();
    expect(plan.edits()).toEqual([]);
  });
});

function exclude(source: string, handled: string[]) {
  const sourceFile = ts.createSourceFile(
    "input.tsx",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const imports = collectNativeUiImports(sourceFile);
  const references = collectReferences(
    sourceFile,
    new Set(imports.components.map(binding => binding.local)),
  );
  return excludeShadowedElements(sourceFile, imports, references, new Set(handled));
}

describe("excludeShadowedElements", () => {
  const shadowed = [
    'import { Box as Local } from "@ledgerhq/native-ui";',
    "export const Outer = () => <Local />;",
    "export const Inner = () => {",
    "  const Local = () => null;",
    "  return <Local />;",
    "};",
    "",
  ].join("\n");

  it("reports each element of a shadowed binding and drops it from the references", () => {
    const { references, conflicts } = exclude(shadowed, ["Box"]);
    expect(conflicts).toEqual([
      { component: "Box", prop: "*", line: 2, reason: "name-conflict", action: "kept" },
      { component: "Box", prop: "*", line: 5, reason: "name-conflict", action: "kept" },
    ]);
    expect(references.get("Local")?.some(reference => reference.kind === "element")).toBe(false);
  });

  it("does not count the name of the shadowing declaration as a reference", () => {
    const { references } = exclude(shadowed, ["Box"]);
    expect(references.get("Local") ?? []).toEqual([]);
  });

  it("leaves a binding without a second declaration alone", () => {
    const source = 'import { Box } from "@ledgerhq/native-ui";\nexport const A = () => <Box />;\n';
    const { references, conflicts } = exclude(source, ["Box"]);
    expect(conflicts).toEqual([]);
    expect(references.get("Box")).toHaveLength(1);
  });

  it("ignores a component no recipe handles", () => {
    const { references, conflicts } = exclude(shadowed, ["ScrollContainer"]);
    expect(conflicts).toEqual([]);
    expect(references.get("Local")?.filter(reference => reference.kind === "element")).toHaveLength(
      2,
    );
  });
});

describe("resolveSpace", () => {
  it("resolves an index of the space scale", () => {
    expect(resolveSpace("mt", 3)).toEqual({ styles: [["marginTop", 8]] });
    expect(resolveSpace("mx", 14)).toEqual({
      styles: [
        ["marginLeft", 120],
        ["marginRight", 120],
      ],
    });
  });

  it("reads a negative margin index as the negated entry, and not a negative padding index", () => {
    expect(resolveSpace("mt", -3)).toEqual({ styles: [["marginTop", -8]] });
    expect(resolveSpace("pt", -3)).toEqual({ styles: [["paddingTop", -3]], reason: "off-scale" });
  });

  it("keeps a number outside the scale", () => {
    expect(resolveSpace("mt", 15)).toEqual({ styles: [["marginTop", 15]], reason: "off-scale" });
    expect(resolveSpace("mt", 1.5)).toEqual({ styles: [["marginTop", 1.5]], reason: "off-scale" });
  });

  it("flags percentages and auto, and refuses other strings", () => {
    expect(resolveSpace("mt", "50%")?.reason).toBe("percent");
    expect(resolveSpace("mt", "auto")?.reason).toBe("auto");
    expect(resolveSpace("mt", "10px")).toBeUndefined();
  });
});

describe("applyEdits", () => {
  it("applies edits in any order", () => {
    const edits = [
      { start: 6, end: 11, text: "there" },
      { start: 0, end: 5, text: "bye" },
    ];
    expect(applyEdits("hello world", edits)).toBe("bye there");
  });

  it("throws on overlapping edits", () => {
    const edits = [
      { start: 0, end: 5, text: "a" },
      { start: 3, end: 8, text: "b" },
    ];
    const apply = () => applyEdits("hello world", edits);
    expect(apply).toThrow(OverlappingEditsError);
    expect(apply).toThrow(expect.objectContaining({ name: "OverlappingEditsError", offset: 3 }));
  });
});
