import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import type { Restriction } from "./restricted-syntax.mts";

const OXLINT = fileURLToPath(new URL("../node_modules/.bin/oxlint", import.meta.url));

/** `line: message` of each report on `source`, the content of `a.ts`, sorted. */
function lint(source: string, options: Restriction[]): string[] {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "restricted-syntax-test-"));
  fs.writeFileSync(
    path.join(root, ".oxlintrc.json"),
    JSON.stringify({
      categories: { correctness: "off" },
      jsPlugins: [fileURLToPath(new URL("./restricted-syntax.mts", import.meta.url))],
      rules: { "restricted-syntax/no-restricted-syntax": ["error", ...options] },
    }),
  );
  fs.writeFileSync(path.join(root, "a.ts"), source);

  const { status, stdout, stderr } = spawnSync(OXLINT, ["--format", "unix", "."], {
    cwd: root,
    encoding: "utf8",
  });
  assert.ok(status === 0 || status === 1, `oxlint exited ${status}: ${stderr}${stdout}`);
  return stdout
    .split("\n")
    .filter(line => /^a\.ts:\d+:\d+:/.test(line))
    .map(line => {
      const [, lineNumber, , ...message] = line.split(":");
      return `${lineNumber}:${message.join(":").replace(/ \[Error\/.*\]$/, "")}`;
    })
    .sort();
}

const OPEN_EXTERNAL = {
  selector: "CallExpression[callee.object.name='shell'][callee.property.name='openExternal']",
  message: "use openURL",
};

test("reports each node a selector matches, with its message", () => {
  assert.deepEqual(lint('shell.openExternal("x");\nshell.other();\n', [OPEN_EXTERNAL]), [
    "1: use openURL",
  ]);
});

test("reports a node once per selector that matches it", () => {
  const member = {
    selector: "MemberExpression[object.name='shell'][property.name='openExternal']",
    message: "no member",
  };
  assert.deepEqual(lint('shell.openExternal("x");\n', [OPEN_EXTERNAL, member]), [
    "1: no member",
    "1: use openURL",
  ]);
});

test("matches descendant and regex attribute selectors", () => {
  const familyBranch = {
    selector: "BinaryExpression[operator=/^[=!]==?$/] MemberExpression[property.name='family']",
    message: "no family branch",
  };
  assert.deepEqual(
    lint('if (account.family === "evm") {}\nconst f = account.family;\n', [familyBranch]),
    ["1: no family branch"],
  );
});

test("keeps both reports of a selector listed twice", () => {
  assert.deepEqual(lint('shell.openExternal("x");\n', [OPEN_EXTERNAL, OPEN_EXTERNAL]), [
    "1: use openURL",
    "1: use openURL",
  ]);
});

test("falls back to ESLint's message when none is given", () => {
  assert.deepEqual(lint("debugger;\n", [{ selector: "DebuggerStatement" }]), [
    "1: Using 'DebuggerStatement' is not allowed.",
  ]);
});
