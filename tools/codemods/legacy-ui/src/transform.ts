import ts from "typescript";
import { applyEdits } from "./edits.ts";
import {
  collectNativeUiImports,
  collectReferences,
  createImportPlan,
  excludeShadowedElements,
} from "./imports.ts";
import { lineOf } from "./jsx.ts";
import { RECIPES, type Recipe, type RecipeContext } from "./recipes.ts";
import type { FileReport, TransformOptions } from "./types.ts";

const SOURCE_FILE = /\.(?:[jt]sx|[mc]?ts)$/;
const DECLARATION_FILE = /\.d\.[mc]?ts$/;

/** Whether the engine scans a file: `.tsx`, `.jsx`, `.ts`, `.mts` and `.cts`, but no declaration file. */
export function isScannedFile(fileName: string): boolean {
  return SOURCE_FILE.test(fileName) && !DECLARATION_FILE.test(fileName);
}

function scriptKindOf(fileName: string): ts.ScriptKind {
  if (fileName.endsWith(".tsx")) return ts.ScriptKind.TSX;
  if (fileName.endsWith(".jsx")) return ts.ScriptKind.JSX;
  return ts.ScriptKind.TS;
}

function hasSyntaxErrors(source: string, fileName: string): boolean {
  const { diagnostics } = ts.transpileModule(source, {
    fileName,
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve },
  });
  return (diagnostics?.length ?? 0) > 0;
}

// A props type import is reported once per file, and only where a recipe handles a component.
function reportPropsTypeImports(context: RecipeContext, recipes: readonly Recipe[]): void {
  const handled = new Set(recipes.flatMap(recipe => recipe.components));
  if (!context.imports.components.some(binding => handled.has(binding.component))) return;
  for (const typeImport of context.imports.typeImports) {
    context.leftInPlace.push({
      component: typeImport.name,
      prop: "*",
      line: lineOf(context.sourceFile, typeImport.node),
      reason: "props-type-import",
      action: "kept",
    });
  }
}

/**
 * Applies the named recipes to one file's source. Pure: no file access. A file that is not a scanned
 * source file (see `isScannedFile`), does not import native-ui or does not parse comes back unchanged with an empty report.
 */
export function transform(
  source: string,
  options: TransformOptions,
): { readonly code: string; readonly report: FileReport } {
  const unchanged = { code: source, report: { converted: [], leftInPlace: [] } };
  if (!isScannedFile(options.fileName) || !source.includes("@ledgerhq/native-ui")) return unchanged;
  if (hasSyntaxErrors(source, options.fileName)) return unchanged;

  const sourceFile = ts.createSourceFile(
    options.fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    scriptKindOf(options.fileName),
  );
  const imports = collectNativeUiImports(sourceFile);
  const recipes = [...new Set(options.recipes)].map(id => RECIPES[id]);
  const { references, conflicts } = excludeShadowedElements(
    sourceFile,
    imports,
    collectReferences(sourceFile, new Set(imports.components.map(binding => binding.local))),
    new Set(recipes.flatMap(recipe => recipe.components)),
  );
  const context: RecipeContext = {
    sourceFile,
    imports,
    references,
    plan: createImportPlan(sourceFile, references),
    edits: [],
    converted: [],
    leftInPlace: [...conflicts],
  };

  for (const recipe of recipes) recipe.run(context);
  reportPropsTypeImports(context, recipes);

  const code = applyEdits(source, [...context.edits, ...context.plan.edits()]);
  const report: FileReport = {
    converted: [...context.converted].sort((a, b) => a.line - b.line),
    leftInPlace: [...context.leftInPlace].sort((a, b) => a.line - b.line),
  };
  return { code, report };
}
