import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");
const FIXTURES = path.join(import.meta.dirname, "fixtures");

function listFiles(dir: string, name: string): string[] {
  return fs
    .readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter(file => path.basename(file) === name)
    .sort();
}

function codemod(args: string[]) {
  return spawnSync("pnpm", ["--filter", "@tools/legacy-ui-codemod", "codemod", "--", ...args], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  });
}

describe("codemod CLI", () => {
  let workDir: string;

  beforeEach(() => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "legacy-ui-codemod-"));
    fs.cpSync(FIXTURES, workDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  function snapshot(): Record<string, string> {
    return Object.fromEntries(
      listFiles(workDir, "input.tsx").map(file => [
        file,
        fs.readFileSync(path.join(workDir, file), "utf8"),
      ]),
    );
  }

  it("prints the report and writes nothing in a dry run", () => {
    const before = snapshot();
    const result = codemod(["--recipe", "scroll-container", workDir]);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain(
      `${path.relative(REPO_ROOT, path.join(workDir, "spread/spread-props/input.tsx"))}\n  7  ScrollContainer  ...  spread  kept`,
    );
    expect(result.stdout).toContain("  5  converted  scroll-container");
    expect(result.stdout).toContain("  5  ScrollContainer  ml  auto  moved-to-style");
    expect(result.stdout).toContain("Dry run:");
    expect(snapshot()).toEqual(before);
  });

  it("applies the expected output with --write", () => {
    const result = codemod(["--recipe", "scroll-container", "--write", workDir]);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Written:");
    for (const file of listFiles(workDir, "input.tsx")) {
      const expected = fs.readFileSync(
        path.join(FIXTURES, path.dirname(file), "expected.tsx"),
        "utf8",
      );
      expect(fs.readFileSync(path.join(workDir, file), "utf8")).toBe(expected);
    }
  });

  it("refuses to run without a recipe", () => {
    const result = codemod([workDir]);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("At least one --recipe is required.");
  });

  it("refuses an unknown recipe", () => {
    const result = codemod(["--recipe", "nope", workDir]);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Unknown recipe: nope");
  });
});
