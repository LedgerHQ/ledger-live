import fs from "node:fs";
import path from "node:path";
import type { RecipeId } from "../../src/types.ts";

export const DEFAULT_RECIPES: readonly RecipeId[] = ["scroll-container"];

export type FixtureLocation = {
  readonly label: string;
  readonly dir: string;
  readonly recipes: readonly RecipeId[];
};

export function recipesOf(dir: string): readonly RecipeId[] {
  const marker = path.join(dir, "recipes.json");
  return fs.existsSync(marker) ? JSON.parse(fs.readFileSync(marker, "utf8")) : DEFAULT_RECIPES;
}

export function readFixtureCases(root: string): readonly FixtureLocation[] {
  return fs.readdirSync(root).flatMap(group =>
    fs.readdirSync(path.join(root, group)).map(name => {
      const dir = path.join(root, group, name);
      return { label: `${group}/${name}`, dir, recipes: recipesOf(dir) };
    }),
  );
}
