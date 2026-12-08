import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OXLINT = fileURLToPath(new URL("../node_modules/.bin/oxlint", import.meta.url));

/**
 * Lints `source` as `view.tsx` in a temporary project with the given oxlint config.
 *
 * @returns the diagnostics as `line: message`, sorted
 */
export function lintSource(source: string, config: Record<string, unknown>): string[] {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "oxlint-fixture-"));
  try {
    fs.writeFileSync(path.join(root, ".oxlintrc.json"), JSON.stringify(config));
    fs.writeFileSync(path.join(root, "view.tsx"), source);

    const { status, stdout, stderr } = spawnSync(OXLINT, ["--format", "unix", "."], {
      cwd: root,
      encoding: "utf8",
    });
    assert.ok(status === 0 || status === 1, `oxlint exited ${status}: ${stderr}${stdout}`);
    return stdout
      .split("\n")
      .filter(line => /^[^:\s][^:]*:\d+:\d+:/.test(line))
      .map(line =>
        line
          .split(":")
          .slice(1)
          .join(":")
          .replace(/^(\d+):\d+:/, "$1:"),
      )
      .sort();
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
