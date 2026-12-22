import { applyEdits } from "./edits.ts";
import { isScannedFile } from "./files.ts";
import {
  collectNativeUiImports,
  collectReferences,
  createImportPlan,
  excludeShadowedElements,
} from "./imports.ts";
import { hasSyntaxErrors, parse } from "./parse.ts";
import { leftInPlaceEntry } from "./reasons.ts";
import { RECIPES, type RecipeContext } from "./recipes.ts";
import type { FileReport, TransformOptions } from "./types.ts";

function reportPropsTypeImports(context: RecipeContext): void {
  for (const typeImport of context.imports.typeImports) {
    context.leftInPlace.push(
      leftInPlaceEntry(
        context.sourceFile,
        typeImport.node,
        typeImport.name,
        "*",
        "props-type-import",
      ),
    );
  }
}

/** Applies the named recipes to one file's source, without touching the file system. */
export function transform(
  source: string,
  options: TransformOptions,
): { readonly code: string; readonly report: FileReport } {
  const unchanged = { code: source, report: { converted: [], leftInPlace: [] } };
  if (!isScannedFile(options.fileName) || !source.includes("@ledgerhq/native-ui")) return unchanged;
  if (hasSyntaxErrors(source, options.fileName)) return unchanged;

  const sourceFile = parse(options.fileName, source);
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
  reportPropsTypeImports(context);

  const code = applyEdits(source, [...context.edits, ...context.plan.edits()]);
  const report: FileReport = {
    converted: [...context.converted].sort((a, b) => a.line - b.line),
    leftInPlace: [...context.leftInPlace].sort((a, b) => a.line - b.line),
  };
  return { code, report };
}
