import type ts from "typescript";
import type { Edit } from "./edits.ts";
import type { ImportPlan, NativeUiImports, Reference } from "./imports.ts";
import { scrollContainerRecipe } from "./recipes/scrollContainer.ts";
import type { FileReport, LeftInPlaceEntry, RecipeId } from "./types.ts";

/** What a recipe reads about the file, and where it records its edits and its report. */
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
  /** The native-ui components the recipe handles or reports on. */
  readonly components: readonly string[];
  readonly run: (context: RecipeContext) => void;
};

export const RECIPES: Readonly<Record<RecipeId, Recipe>> = {
  "scroll-container": scrollContainerRecipe,
};
