import path from "node:path";
import { readFixtureCases, type FixtureLocation } from "../../harness/readFixtureCases.ts";
import type { RecipeId } from "../../src/types.ts";

export const FIXTURES = path.join(import.meta.dirname, "..", "fixtures");

export type FixtureCase = FixtureLocation;

export const cases: readonly FixtureCase[] = readFixtureCases(FIXTURES);

export function casesOf(recipe: RecipeId): readonly FixtureCase[] {
  return cases.filter(({ recipes }) => recipes.includes(recipe));
}
