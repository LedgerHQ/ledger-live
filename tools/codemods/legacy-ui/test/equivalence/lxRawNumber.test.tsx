import { describe, expect, it } from "@jest/globals";
import { spawnSync } from "node:child_process";
import path from "node:path";

const PACKAGE_ROOT = path.join(__dirname, "..", "..");

const DIAGNOSTIC = /^(.+)\((\d+),\d+\): error (TS\d+):/gm;

function compileFixtures() {
  const result = spawnSync(
    path.join(PACKAGE_ROOT, "node_modules", ".bin", "tsc"),
    ["--noEmit", "--pretty", "false", "-p", "harness/compileFixtures/tsconfig.json"],
    { cwd: PACKAGE_ROOT, encoding: "utf8" },
  );
  const diagnostics = [...result.stdout.matchAll(DIAGNOSTIC)].map(([, file, line, code]) => ({
    file,
    line: Number(line),
    code,
  }));
  return { status: result.status, diagnostics };
}

describe("lx of Lumen RN", () => {
  const { status, diagnostics } = compileFixtures();

  it("rejects a raw number", () => {
    expect(status).not.toBe(0);
    expect(diagnostics).toEqual([
      { file: "harness/compileFixtures/rawNumberInLx.tsx", line: 3, code: "TS2322" },
    ]);
  });

  it("accepts a token", () => {
    expect(diagnostics.map(({ file }) => file)).not.toContain(
      "harness/compileFixtures/tokenInLx.tsx",
    );
  });
});
