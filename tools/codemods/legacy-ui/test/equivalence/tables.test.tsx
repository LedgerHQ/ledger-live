import { describe, expect, it } from "@jest/globals";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { Flex } from "@ledgerhq/native-ui";
import { createElement } from "react";
import { compareTrees } from "../../harness/compare.ts";
import { lxOf, styleOf } from "../../harness/lxOf.ts";
import { renderHostNodes } from "../../harness/render.tsx";
import { resolveToken } from "../../src/rows.ts";
import { OFFSET_TOKENS, RADIUS_TOKENS, SPACING_TOKENS, type TokenEntry } from "../../src/tokens.ts";

const TABLES = [
  { name: "spacing", table: SPACING_TOKENS, props: ["m", "mt", "mx", "p", "pb", "py"] },
  { name: "offset", table: OFFSET_TOKENS, props: ["top", "left"] },
  { name: "radius", table: RADIUS_TOKENS, props: ["borderRadius"] },
] as const;

const NEGATIVE_PROPS = ["mt", "mx"];

function differencesOf(prop: string, value: number) {
  const resolution = resolveToken(prop, value);
  const lx = lxOf(resolution);
  expect(lx).toBeDefined();
  const before = renderHostNodes(createElement(Flex, { [prop]: value }));
  const after = renderHostNodes(createElement(Box, { lx }));
  return compareTrees(before, after);
}

describe.each(TABLES)("$name table", ({ table, props }) => {
  it.each(table.map((entry: TokenEntry) => [entry.index, entry.token] as const))(
    "index %i (%s) renders like its token",
    index => {
      for (const prop of props)
        expect({ prop, differences: differencesOf(prop, index) }).toEqual({
          prop,
          differences: [],
        });
    },
  );
});

describe("negative margin", () => {
  it.each(
    SPACING_TOKENS.filter(entry => entry.index > 0).map(
      entry => [entry.index, `-${entry.token}`] as const,
    ),
  )("index -%i renders like %s", index => {
    for (const prop of NEGATIVE_PROPS) {
      expect({ prop, differences: differencesOf(prop, -index) }).toEqual({
        prop,
        differences: [],
      });
    }
  });
});

describe("values moved to style", () => {
  it.each([
    ["mt", 15],
    ["mt", "50%"],
    ["mt", "auto"],
    ["top", 15],
    ["top", "10%"],
    ["borderRadius", 5],
    ["p", 15],
  ] as const)("%s=%s renders like its style entry", (prop, value) => {
    const style = styleOf(resolveToken(prop, value));
    expect(Object.keys(style)).not.toHaveLength(0);
    const before = renderHostNodes(createElement(Flex, { [prop]: value }));
    const after = renderHostNodes(createElement(Box, { style }));
    expect(compareTrees(before, after)).toEqual([]);
  });
});
