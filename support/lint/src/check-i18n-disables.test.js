import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { findDisables, isI18nDisable } from "./check-i18n-disables.js";

const SCRIPT = fileURLToPath(new URL("./check-i18n-disables.js", import.meta.url));

/** @param {Record<string, string>} files */
function fixture(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-disables-test-"));
  for (const [file, content] of Object.entries(files)) {
    const full = path.join(root, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  return root;
}

const relative = (root, found) => found.map(entry => path.relative(root, entry));

test("finds a disable that names an i18n rule, in every form", () => {
  const root = fixture({
    "src/a.tsx": "// oxlint-disable-next-line i18next/no-literal-string\nexport const a = 1;\n",
    "src/b.tsx": "const b = 1;\n/* eslint-disable i18next/no-literal-string */\n",
    "src/deep/c.js": "// eslint-disable-line react/jsx-key, ledger-i18n/no-literal-wording\n",
    "src/d.ts": "// oxlint-disable-next-line i18next\n",
  });

  assert.deepEqual(relative(root, findDisables(root)).sort(), [
    "src/a.tsx:1",
    "src/b.tsx:2",
    "src/d.ts:1",
    "src/deep/c.js:1",
  ]);
});

test("finds a disable that names no rule, since it disables every rule", () => {
  const root = fixture({
    "src/a.ts": "/* eslint-disable */\n",
    "src/b.ts": "// oxlint-disable-next-line\nexport const b = 1;\n",
    "src/c.ts": "// eslint-disable-next-line -- because\nexport const c = 1;\n",
  });

  assert.deepEqual(relative(root, findDisables(root)).sort(), [
    "src/a.ts:1",
    "src/b.ts:1",
    "src/c.ts:1",
  ]);
});

test("ignores a disable of other rules, a rule named only in the explanation, and non-comments", () => {
  const root = fixture({
    "src/a.ts": "// oxlint-disable-next-line eslint/no-console\n",
    "src/b.ts":
      "// eslint-disable-next-line eslint/no-console -- i18next/no-literal-string is on\n",
    "src/c.ts": 'export const c = "// eslint-disable i18next/no-literal-string";\n',
    "src/d.ts": "// i18next/no-literal-string is the rule\n",
    "src/e.tsx": "export const e = () => <p>// eslint-disable i18next/no-literal-string</p>;\n",
    "node_modules/pkg/index.js": "/* eslint-disable */\n",
    "coverage/report.js": "/* eslint-disable */\n",
  });

  assert.deepEqual(findDisables(root), []);
});

test("isI18nDisable decides on the comment text", () => {
  assert.equal(isI18nDisable(" eslint-disable i18next/no-literal-string "), true);
  assert.equal(isI18nDisable(" eslint-disable"), true);
  assert.equal(isI18nDisable(" eslint-disable eslint/no-console"), false);
  assert.equal(isI18nDisable(" note on eslint-disable"), false);
});

test("the script exits 1 and lists the disables, and 0 on a clean tree", () => {
  const dirty = fixture({ "src/a.ts": "// eslint-disable i18next/no-literal-string\n" });
  const failed = spawnSync("node", [SCRIPT, dirty], { encoding: "utf8" });
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /a\.ts:1/);

  const clean = fixture({ "src/a.ts": "export const a = 1;\n" });
  assert.equal(spawnSync("node", [SCRIPT, clean], { encoding: "utf8" }).status, 0);
});
