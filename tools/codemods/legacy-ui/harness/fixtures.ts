import fs from "node:fs";
import path from "node:path";
import type { ComponentType } from "react";
import type { FileReport, RowId } from "../src/types.ts";
import { readFixtureCases, type FixtureLocation } from "../test/helpers/readFixtureCases.ts";

const FIXTURES = path.join(__dirname, "..", "test", "fixtures");

export type FixtureCase = FixtureLocation & { readonly report: FileReport };

export type FixtureSide = "input" | "expected";

export const fixtureCases: readonly FixtureCase[] = readFixtureCases(FIXTURES).map(location => ({
  ...location,
  report: JSON.parse(fs.readFileSync(path.join(location.dir, "report.json"), "utf8")),
}));

export function casesConverting(row: RowId): readonly FixtureCase[] {
  return fixtureCases.filter(({ report }) => report.converted.some(entry => entry.row === row));
}

export function loadFixture({ label, dir }: FixtureCase, side: FixtureSide): ComponentType {
  const loaded: { readonly Fixture?: unknown } = require(path.join(dir, `${side}.tsx`));
  if (typeof loaded.Fixture !== "function") {
    throw new Error(`PLAN MISMATCH: ${label}/${side}.tsx does not export a Fixture component`);
  }
  return loaded.Fixture as ComponentType;
}
