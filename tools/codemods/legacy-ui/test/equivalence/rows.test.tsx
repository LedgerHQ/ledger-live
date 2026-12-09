import { describe, expect, it } from "@jest/globals";
import { createElement } from "react";
import { compareTrees } from "../../harness/compare.ts";
import { casesConverting, loadFixture } from "../../harness/fixtures.ts";
import { renderHostNodes } from "../../harness/render.tsx";
import type { RowId } from "../../src/types.ts";

const ROW_SUITES = {
  "scroll-container": true,
  "rn-passthrough": true,
  "layout-passthrough": true,
  "spacing-scale": true,
  "offset-scale": true,
  "radius-scale": true,
} satisfies Record<RowId, true>;

describe.each(Object.keys(ROW_SUITES) as RowId[])("row %s", row => {
  const cases = casesConverting(row);

  it("has at least one fixture", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  it.each(cases.map(fixture => [fixture.label, fixture] as const))(
    "%s renders identically before and after",
    (_label, fixture) => {
      const before = renderHostNodes(createElement(loadFixture(fixture, "input")));
      const after = renderHostNodes(createElement(loadFixture(fixture, "expected")));
      expect(compareTrees(before, after)).toEqual([]);
    },
  );
});
