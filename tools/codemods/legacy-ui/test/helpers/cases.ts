import fs from "node:fs";
import path from "node:path";
import type { RecipeId } from "../../src/types.ts";

export const FIXTURES = path.join(import.meta.dirname, "..", "fixtures");

const DEFAULT_RECIPES: readonly RecipeId[] = ["scroll-container"];

export type FixtureCase = {
  readonly label: string;
  readonly dir: string;
  readonly recipes: readonly RecipeId[];
};

function recipesOf(dir: string): readonly RecipeId[] {
  const marker = path.join(dir, "recipes.json");
  return fs.existsSync(marker) ? JSON.parse(fs.readFileSync(marker, "utf8")) : DEFAULT_RECIPES;
}

export const cases: readonly FixtureCase[] = fs.readdirSync(FIXTURES).flatMap(group =>
  fs.readdirSync(path.join(FIXTURES, group)).map(name => {
    const dir = path.join(FIXTURES, group, name);
    return { label: `${group}/${name}`, dir, recipes: recipesOf(dir) };
  }),
);

export function casesOf(recipe: RecipeId): readonly FixtureCase[] {
  return cases.filter(({ recipes }) => recipes.includes(recipe));
}
