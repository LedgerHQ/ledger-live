import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const PLUGIN = fileURLToPath(new URL("./branded-strings.js", import.meta.url));
const OXLINT = fileURLToPath(new URL("../node_modules/.bin/oxlint", import.meta.url));

function lint(code) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "branded-strings-test-"));
  fs.writeFileSync(path.join(root, "file.ts"), code);
  fs.writeFileSync(
    path.join(root, ".oxlintrc.json"),
    JSON.stringify({
      categories: { correctness: "off" },
      jsPlugins: [PLUGIN],
      rules: { "branded-strings/no-plain-id": "error" },
    }),
  );
  const { stdout } = spawnSync(OXLINT, ["--format=json", "file.ts"], {
    cwd: root,
    encoding: "utf8",
  });
  fs.rmSync(root, { recursive: true });
  return JSON.parse(stdout).diagnostics.map(({ message }) => message);
}

const REPORTED = {
  "a parameter": "export function f(accountId: string) { return accountId; }",
  "an optional parameter": "export const f = (xpub?: string) => xpub;",
  "a type property": "export type A = { accountId: string };",
  "a nullable property": "export interface A { parentAccountId?: string | null }",
  "an array": "export const f = (accountIds: readonly string[]) => accountIds;",
  "a set": "export type A = { accountIds: ReadonlySet<string> };",
  "a class property": "export class A { xpub: string = ''; }",
};

for (const [name, code] of Object.entries(REPORTED)) {
  test(`reports ${name} typed as a plain string`, () => {
    assert.equal(lint(code).length, 1);
  });
}

test("accepts a branded id, an untyped one, an index key and another name", () => {
  const code = `
    type AccountId = string;
    export type A = { accountId: AccountId; name: string; xpub?: AccountId | null };
    export type Names = { [accountId: string]: string };
    export const f = (accountId: AccountId) => [accountId].map(xpub => xpub);
  `;
  assert.deepEqual(lint(code), []);
});
