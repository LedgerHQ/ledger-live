import fs from "node:fs";
import path from "node:path";
import type { ComponentType } from "react";
import type { FileReport, RowId } from "../src/types.ts";

const FIXTURES = path.join(__dirname, "..", "test", "fixtures");

export type FixtureCase = {
  readonly label: string;
  readonly dir: string;
  readonly report: FileReport;
};

export type FixtureSide = "input" | "expected";

export const fixtureCases: readonly FixtureCase[] = fs.readdirSync(FIXTURES).flatMap(group =>
  fs.readdirSync(path.join(FIXTURES, group)).map(name => {
    const dir = path.join(FIXTURES, group, name);
    const report: FileReport = JSON.parse(fs.readFileSync(path.join(dir, "report.json"), "utf8"));
    return { label: `${group}/${name}`, dir, report };
  }),
);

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
