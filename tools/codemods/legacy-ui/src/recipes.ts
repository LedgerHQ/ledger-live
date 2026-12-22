import type * as ts from "typescript/ast";
import type { Edit } from "./edits.ts";
import type { ImportPlan, NativeUiImports, Reference } from "./imports.ts";
import { boxFlexRecipe } from "./recipes/boxFlex.ts";
import { scrollContainerRecipe } from "./recipes/scrollContainer.ts";
import type { FileReport, LeftInPlaceEntry, RecipeId } from "./types.ts";

export type RecipeContext = {
  readonly sourceFile: ts.SourceFile;
  readonly imports: NativeUiImports;
  readonly references: ReadonlyMap<string, readonly Reference[]>;
  readonly plan: ImportPlan;
  readonly edits: Edit[];
  readonly converted: FileReport["converted"][number][];
  readonly leftInPlace: LeftInPlaceEntry[];
};

export type Recipe = {
  readonly components: readonly string[];
  readonly run: (context: RecipeContext) => void;
};

export const RECIPES: Readonly<Record<RecipeId, Recipe>> = {
  "scroll-container": scrollContainerRecipe,
  "box-flex": boxFlexRecipe,
};
