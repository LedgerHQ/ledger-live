import { describe, expect, it } from "@jest/globals";
import { createElement } from "react";
import { compareTrees } from "../../harness/compare.ts";
import { casesConverting, loadFixture } from "../../harness/fixtures.ts";
import { renderHostNodes } from "../../harness/render.tsx";
import type { RecipeId, RowId } from "../../src/types.ts";

const ROW_SUITES = {
  "scroll-container": true,
  "rn-passthrough": true,
  "layout-passthrough": true,
  "spacing-scale": true,
  "offset-scale": true,
  "radius-scale": true,
} satisfies Record<RowId, true>;

const OWNING_RECIPES = {
  "scroll-container": ["scroll-container"],
  "rn-passthrough": ["scroll-container", "box-flex"],
  "layout-passthrough": ["box-flex"],
  "spacing-scale": ["box-flex"],
  "offset-scale": ["box-flex"],
  "radius-scale": ["box-flex"],
} as const satisfies Record<RowId, readonly RecipeId[]>;

describe.each(Object.keys(ROW_SUITES) as RowId[])("row %s", row => {
  const cases = casesConverting(row);

  it("has at least one fixture", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  it.each(cases.map(fixture => [fixture.label, fixture] as const))(
    "%s lists a recipe that owns the row",
    (label, { recipes }) => {
      const owners: readonly RecipeId[] = OWNING_RECIPES[row];
      if (!recipes.some(recipe => owners.includes(recipe))) {
        throw new Error(
          `${label} converts ${row} but its recipes [${recipes.join(", ")}] has none of [${owners.join(", ")}]: fix its recipes.json`,
        );
      }
    },
  );

  it.each(cases.map(fixture => [fixture.label, fixture] as const))(
    "%s renders identically before and after",
    (_label, fixture) => {
      const before = renderHostNodes(createElement(loadFixture(fixture, "input")));
      const after = renderHostNodes(createElement(loadFixture(fixture, "expected")));
      expect(compareTrees(before, after)).toEqual([]);
    },
  );
});
