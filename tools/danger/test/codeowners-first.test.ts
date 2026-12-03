import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addedRules,
  codeownersFirstMessage,
  findNewPackageDirs,
  findOwnershipViolations,
  patternMatches,
  type DiffChange,
} from "../codeowners-first.ts";

const add = (ln: number, content: string): DiffChange => ({
  type: "add",
  ln,
  content: `+${content}`,
});
const del = (content: string): DiffChange => ({ type: "del", content: `-${content}` });
const same = (ln: number, content: string): DiffChange => ({
  type: "normal",
  ln,
  content: ` ${content}`,
});
const diffOf = (...changes: DiffChange[]) => ({ chunks: [{ changes }] });

const PKG = "features/swap/quote";
const CREATED = [`${PKG}/package.json`, `${PKG}/src/index.ts`, `${PKG}/README.md`];

describe("findNewPackageDirs", () => {
  it("returns the folder of each created package.json", () => {
    assert.deepEqual(findNewPackageDirs([...CREATED, "shared/foo/package.json"]), [
      PKG,
      "shared/foo",
    ]);
  });

  it("ignores fixture and node_modules package.json files", () => {
    assert.deepEqual(
      findNewPackageDirs([
        "tools/danger/test/fixtures/a/package.json",
        "libs/x/__fixtures__/b/package.json",
        "node_modules/c/package.json",
      ]),
      [],
    );
  });
});

describe("addedRules", () => {
  it("keeps added rules and skips comments, blank and unchanged lines", () => {
    const diff = diffOf(
      same(10, "/shared/env/  @ledgerhq/platform"),
      add(11, "# Swap"),
      add(12, ""),
      add(13, `/${PKG}/   @ledgerhq/swap`),
      del("/old/ @ledgerhq/platform"),
    );
    assert.deepEqual(addedRules(diff), [{ line: 13, rule: `/${PKG}/   @ledgerhq/swap` }]);
  });

  it("returns nothing without a diff", () => {
    assert.deepEqual(addedRules(null), []);
  });
});

describe("patternMatches", () => {
  const file = `${PKG}/src/index.ts`;
  const cases: [string, boolean][] = [
    [`/${PKG}/`, true],
    [`${PKG}/`, true],
    [`/${PKG}`, true],
    ["/features/swap/", true],
    ["/features/*/quote/", true],
    ["features/**/index.ts", true],
    ["**/quote/", true],
    ["quote/", true],
    ["*.ts", true],
    ["/swap/", false],
    ["/features/swap/quote-other/", false],
    ["/features/*/", true],
    [`/${PKG}/src/*`, true],
    [`/${PKG}/*`, false],
    ["/features/swap/quote/src/index.ts/", false],
    ["*.md", false],
  ];
  for (const [pattern, expected] of cases) {
    it(`${pattern} ${expected ? "matches" : "does not match"}`, () => {
      assert.equal(patternMatches(pattern, file), expected);
    });
  }
});

describe("findOwnershipViolations", () => {
  const pkg = { dir: PKG, name: "@features/swap-quote" };

  it("reports a new package covered by an added rule", () => {
    const rules = [
      { line: 3, rule: "/shared/other/ @ledgerhq/platform" },
      { line: 4, rule: `/${PKG}/ @ledgerhq/swap` },
    ];
    assert.deepEqual(findOwnershipViolations([pkg], CREATED, rules), [
      { pkg, rules: [{ line: 4, rule: `/${PKG}/ @ledgerhq/swap` }] },
    ]);
  });

  it("reports a broader team folder added with the package", () => {
    const rules = [{ line: 4, rule: "/features/swap/ @ledgerhq/swap" }];
    assert.equal(findOwnershipViolations([pkg], CREATED, rules).length, 1);
  });

  it("ignores rules that cover none of the package files", () => {
    const rules = [{ line: 4, rule: "/features/earn/ @ledgerhq/earn" }];
    assert.deepEqual(findOwnershipViolations([pkg], CREATED, rules), []);
  });
});

describe("codeownersFirstMessage", () => {
  it("lists each package with its rules", () => {
    const message = codeownersFirstMessage([
      {
        pkg: { dir: PKG, name: "@features/swap-quote" },
        rules: [{ line: 4, rule: `/${PKG}/ @ledgerhq/swap` }],
      },
    ]);
    assert.match(message, /^❌/);
    assert.match(message, /`@features\/swap-quote` \(`features\/swap\/quote\/`\)/);
    assert.match(message, /`CODEOWNERS:4` `\/features\/swap\/quote\/ @ledgerhq\/swap`/);
    assert.match(message, /in its own PR first/);
  });
});
