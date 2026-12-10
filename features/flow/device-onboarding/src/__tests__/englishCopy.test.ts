import { readFileSync } from "node:fs";
import path from "node:path";
import { englishCopy } from "./englishCopy";
import { karaokeCopy } from "./karaokeCopy";

type Tree = { readonly [key: string]: string | Tree };

const catalogue: Tree = JSON.parse(
  readFileSync(
    path.resolve(__dirname, "../../../../../apps/ledger-live-mobile/src/locales/en/common.json"),
    "utf8",
  ),
);

function leaves(tree: Tree, prefix: readonly string[] = []): [string[], string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[[...prefix, key], value]] : leaves(value, [...prefix, key]),
  );
}

function lookup(tree: Tree, keyPath: readonly string[]): string | Tree | undefined {
  return keyPath.reduce<string | Tree | undefined>(
    (node, key) => (typeof node === "object" ? node[key] : undefined),
    tree,
  );
}

describe("test copy fixtures", () => {
  it.each([
    ["englishCopy", englishCopy],
    ["karaokeCopy", karaokeCopy.en.translation],
  ])("should match the mobile English catalogue in %s", (_name, fixture) => {
    const drifted = leaves(fixture as Tree)
      .filter(([keyPath, value]) => lookup(catalogue, keyPath) !== value)
      .map(([keyPath, value]) => ({
        key: keyPath.join("."),
        fixture: value,
        catalogue: lookup(catalogue, keyPath),
      }));

    expect(drifted).toEqual([]);
  });
});
