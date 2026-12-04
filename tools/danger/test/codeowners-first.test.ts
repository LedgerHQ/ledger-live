import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addedRules,
  codeownersFirstMessage,
  findNewPackageDirs,
  findOwnershipViolations,
  findUnownedPackages,
  ownersOf,
  parseRules,
  patternMatches,
  unownedMessage,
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
        "shared/x/test/fixtures/a/package.json",
        "domain/api/x/__fixtures__/b/package.json",
        "features/flow/x/node_modules/c/package.json",
      ]),
      [],
    );
  });

  it("only looks at the shared, domain and features layers", () => {
    assert.deepEqual(
      findNewPackageDirs([
        "libs/x/package.json",
        "devtools/y/package.json",
        "domain/entity/z/package.json",
      ]),
      ["domain/entity/z"],
    );
  });
});

describe("ownersOf", () => {
  const rules = parseRules(
    [
      "# comment",
      "/features/ @ledgerhq/platform",
      "/features/swap/ @ledgerhq/swap",
      "/features/swap/legacy/",
      "",
    ].join("\n"),
  );

  it("parses rules with their line numbers", () => {
    assert.deepEqual(rules[1], { line: 3, rule: "/features/swap/ @ledgerhq/swap" });
  });

  it("uses the last matching rule", () => {
    assert.deepEqual(ownersOf(rules, `${PKG}/package.json`), ["@ledgerhq/swap"]);
  });

  it("treats a rule without owners as unowned", () => {
    assert.deepEqual(ownersOf(rules, "features/swap/legacy/package.json"), []);
  });

  it("returns no owners when nothing matches", () => {
    assert.deepEqual(ownersOf(rules, "shared/foo/package.json"), []);
  });
});

describe("findUnownedPackages", () => {
  const pkg = { dir: PKG, name: "@features/swap-quote" };

  it("reports a package no base rule owns", () => {
    const base = parseRules("/shared/ @ledgerhq/platform");
    assert.deepEqual(findUnownedPackages([pkg], CREATED, base), [pkg]);
  });

  it("reports a package with one unowned file", () => {
    const base = parseRules(`/${PKG}/src/ @ledgerhq/swap`);
    assert.deepEqual(findUnownedPackages([pkg], CREATED, base), [pkg]);
  });

  it("accepts a package a base rule owns", () => {
    const base = parseRules("/features/swap/ @ledgerhq/swap");
    assert.deepEqual(findUnownedPackages([pkg], CREATED, base), []);
  });

  it("lists the package in the message", () => {
    const message = unownedMessage([pkg]);
    assert.match(message, /^❌ This PR creates a package that no `CODEOWNERS` rule owns/);
    assert.match(message, /`@features\/swap-quote` \(`features\/swap\/quote\/`\)/);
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

  it("skips an added rule without owners", () => {
    assert.deepEqual(addedRules(diffOf(add(13, `/${PKG}/`))), []);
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

  it("reports a rule covering the README modified from the ownership PR", () => {
    const rules = [{ line: 4, rule: `/${PKG}/README.md @ledgerhq/swap` }];
    const files = [`${PKG}/package.json`, `${PKG}/README.md`];
    assert.equal(findOwnershipViolations([pkg], files, rules).length, 1);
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
        rules: [{ line: 4, rule: `/${PKG}/     @ledgerhq/swap` }],
      },
    ]);
    assert.match(message, /^❌/);
    assert.match(message, /`@features\/swap-quote` \(`features\/swap\/quote\/`\)/);
    assert.match(message, /`CODEOWNERS:4` `\/features\/swap\/quote\/ @ledgerhq\/swap`/);
    assert.match(message, /in its own PR first, with the package `README.md`/);
  });
});
