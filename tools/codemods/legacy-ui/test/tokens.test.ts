import { describe, expect, it } from "@jest/globals";
import fs from "node:fs";
import path from "node:path";
import { radii, SCALE_TABLES, SCALES_SOURCE, space } from "../src/scales.ts";
import {
  LUMEN_TOKENS_SOURCE,
  negatedToken,
  OFFSET_TOKENS,
  RADIUS_TOKENS,
  SPACING_TOKENS,
} from "../src/tokens.ts";
import { readLumenTokens } from "./helpers/lumen.ts";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");
const lumen = readLumenTokens();

const TOKEN_TABLES = [
  { name: "SPACING_TOKENS", table: SPACING_TOKENS, scale: space, group: "spacings" },
  { name: "RADIUS_TOKENS", table: RADIUS_TOKENS, scale: radii, group: "borderRadius" },
] as const;

describe("scale tables", () => {
  it.each(Object.entries(SCALE_TABLES))("%s records its source", (name, table) => {
    expect(table.source).toBe(SCALES_SOURCE);
    const text = fs.readFileSync(path.join(REPO_ROOT, table.source), "utf8");
    expect(text).toContain(`export const ${name} =`);
  });
});

describe.each(TOKEN_TABLES)("$name", ({ table, scale, group }) => {
  it.each(table.map(entry => [entry.index, entry] as const))("index %i", (_index, entry) => {
    expect(entry.sources.nativeUi).toBe(SCALES_SOURCE);
    expect(entry.sources.lumen).toBe(`${LUMEN_TOKENS_SOURCE}.${group}.${entry.token}`);
    expect(entry.px).toBe(scale[entry.index]);
    expect(lumen[group][entry.token]).toBe(entry.px);
  });

  it("has no duplicate index or token", () => {
    expect(new Set(table.map(entry => entry.index)).size).toBe(table.length);
    expect(new Set(table.map(entry => entry.token)).size).toBe(table.length);
  });
});

describe("table coverage", () => {
  it("spacing covers every index of the space scale but the last, which Lumen has no token for", () => {
    expect(SPACING_TOKENS.map(entry => entry.index)).toEqual(
      space.slice(0, -1).map((_px, index) => index),
    );
    expect(Object.values(lumen.spacings)).not.toContain(space.at(-1));
  });

  it("offsets are the spacing table", () => {
    expect(OFFSET_TOKENS).toBe(SPACING_TOKENS);
  });

  it("radius covers every index of the radii scale", () => {
    expect(RADIUS_TOKENS.map(entry => entry.index)).toEqual(radii.map((_px, index) => index));
  });

  it.each(SPACING_TOKENS.map(entry => [entry.token, entry.px] as const))(
    "lumen resolves the negated token of %s to minus its px",
    (token, px) => {
      expect(lumen.negativeSpacings[negatedToken(token)] + 0).toBe(-px + 0);
    },
  );
});
