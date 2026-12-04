import ts from "typescript";
import { applyEdits } from "./edits.ts";
import { collectNativeUiImports, collectReferences, createImportPlan } from "./imports.ts";
import { RECIPES, type RecipeContext } from "./recipes.ts";
import type { FileReport, TransformOptions } from "./types.ts";

const JSX_FILE = /\.[jt]sx$/;

function hasSyntaxErrors(source: string, fileName: string): boolean {
  const { diagnostics } = ts.transpileModule(source, {
    fileName,
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve },
  });
  return (diagnostics?.length ?? 0) > 0;
}

/**
 * Applies the named recipes to one file's source. Pure: no file access. A file that is not JSX,
 * does not import native-ui or does not parse comes back unchanged with an empty report.
 */
export function transform(
  source: string,
  options: TransformOptions,
): { readonly code: string; readonly report: FileReport } {
  const unchanged = { code: source, report: { converted: [], leftInPlace: [] } };
  if (!JSX_FILE.test(options.fileName) || !source.includes("@ledgerhq/native-ui")) return unchanged;
  if (hasSyntaxErrors(source, options.fileName)) return unchanged;

  const sourceFile = ts.createSourceFile(
    options.fileName,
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
  const context: RecipeContext = {
    sourceFile,
    imports,
    references,
    plan: createImportPlan(sourceFile, references),
    edits: [],
    converted: [],
    leftInPlace: [],
  };

  for (const id of new Set(options.recipes)) RECIPES[id](context);

  const code = applyEdits(source, [...context.edits, ...context.plan.edits()]);
  const report: FileReport = {
    converted: [...context.converted].sort((a, b) => a.line - b.line),
    leftInPlace: [...context.leftInPlace].sort((a, b) => a.line - b.line),
  };
  return { code, report };
}
