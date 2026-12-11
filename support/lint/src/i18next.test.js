import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const OXLINT = fileURLToPath(new URL("../node_modules/.bin/oxlint", import.meta.url));

/**
 * @param {string} source the content of `a.tsx`
 * @param {object} [options] the rule's options
 * @returns {string[]} `line:column` of each report, sorted
 */
function lint(source, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "i18next-test-"));
  fs.writeFileSync(
    path.join(root, ".oxlintrc.json"),
    JSON.stringify({
      categories: { correctness: "off" },
      jsPlugins: [fileURLToPath(new URL("./i18next.js", import.meta.url))],
      rules: { "i18next/no-literal-string": ["error", options] },
    }),
  );
  fs.writeFileSync(path.join(root, "a.tsx"), source);

  const { status, stdout, stderr } = spawnSync(OXLINT, ["--format", "unix", "."], {
    cwd: root,
    encoding: "utf8",
  });
  assert.ok(status === 0 || status === 1, `oxlint exited ${status}: ${stderr}${stdout}`);
  assert.ok(!stdout.includes("Error running JS plugin"), stdout);
  return stdout
    .split("\n")
    .filter(line => /^a\.tsx:\d+:\d+:/.test(line))
    .map(line => line.split(":").slice(1, 3).join(":"))
    .sort();
}

test("reports a literal JSX text", () => {
  assert.deepEqual(lint("export function A() {\n  return <Text>hello world</Text>;\n}\n"), [
    "2:16",
  ]);
});

test("leaves a translated text and an excluded word alone", () => {
  assert.deepEqual(lint('export function A() {\n  return <Text>{t("hello")} OK</Text>;\n}\n'), []);
});

test("reads ancestors in jsx-text-only mode, so a literal outside JSX is not reported", () => {
  assert.deepEqual(lint('import x from "hello world";\nconst y = "hello world";\n'), []);
});

test("reports a literal string in all mode", () => {
  assert.deepEqual(lint('const y = "hello world";\n', { mode: "all" }), ["1:11"]);
});
