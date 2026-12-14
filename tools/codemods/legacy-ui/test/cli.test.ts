import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { casesOf } from "./helpers/cases.ts";
import type { RecipeId } from "../src/types.ts";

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

  function copyCases(...cases: string[]): string {
    const target = path.join(workDir, "selected-cases");
    for (const name of cases) {
      fs.mkdirSync(path.join(target, name), { recursive: true });
      fs.copyFileSync(path.join(FIXTURES, name, "input.tsx"), path.join(target, name, "input.tsx"));
    }
    return target;
  }

  function summaryOf(stdout: string): string {
    return stdout.slice(stdout.indexOf("Dry run:"));
  }

  function contentsOf(dir: string): Record<string, string> {
    return Object.fromEntries(
      fs
        .readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile())
        .map(entry => path.join(entry.parentPath, entry.name))
        .sort()
        .map(file => [file, fs.readFileSync(file, "utf8")]),
    );
  }

  it("counts the elements it would leave in place by reason", () => {
    const target = copyCases("off-scale/number-outside-scale");
    const before = contentsOf(target);
    const result = codemod(["--recipe", "scroll-container", target]);

    expect(result.status).toBe(0);
    expect(summaryOf(result.stdout)).toBe(
      "Dry run: 1 files scanned, 1 would change, 1 elements converted\n" +
        "Left in place: 2\n" +
        "  off-scale: 2\n",
    );
    expect(contentsOf(target)).toEqual(before);
  });

  it("counts kept and moved-to-style entries together", () => {
    const target = copyCases("off-scale/number-outside-scale", "spread/spread-props");
    const before = contentsOf(target);
    const result = codemod(["--recipe", "scroll-container", target]);

    expect(result.status).toBe(0);
    expect(summaryOf(result.stdout)).toBe(
      "Dry run: 2 files scanned, 1 would change, 1 elements converted\n" +
        "Left in place: 3\n" +
        "  off-scale: 2\n" +
        "  spread: 1\n",
    );
    expect(contentsOf(target)).toEqual(before);
  });

  it("scans a file once when its directory and the file are both given", () => {
    const target = copyCases("spread/spread-props");
    const file = path.join(target, "spread/spread-props/input.tsx");
    const once = codemod(["--recipe", "scroll-container", target]);
    const overlapping = codemod(["--recipe", "scroll-container", target, file, file]);

    expect(overlapping.status).toBe(0);
    expect(summaryOf(overlapping.stdout)).toBe(summaryOf(once.stdout));
  });

  it("does not follow directory symlinks", () => {
    const target = copyCases("spread/spread-props");
    fs.symlinkSync(target, path.join(target, "loop"), "dir");
    const result = codemod(["--recipe", "scroll-container", target]);

    expect(result.status).toBe(0);
    expect(summaryOf(result.stdout)).toContain("1 files scanned");
  });

  it.each<RecipeId>(["scroll-container", "box-flex"])(
    "applies the expected output of %s with --write",
    recipe => {
      const cases = casesOf(recipe);
      const target = path.join(workDir, `write-${recipe}`);
      for (const { label } of cases) {
        fs.mkdirSync(path.join(target, label), { recursive: true });
        fs.copyFileSync(
          path.join(FIXTURES, label, "input.tsx"),
          path.join(target, label, "input.tsx"),
        );
      }
      const result = codemod(["--recipe", recipe, "--write", target]);

      expect(result.status).toBe(0);
      expect(result.stdout).toContain("Written:");
      for (const { label } of cases) {
        const expected = fs.readFileSync(path.join(FIXTURES, label, "expected.tsx"), "utf8");
        expect(fs.readFileSync(path.join(target, label, "input.tsx"), "utf8")).toBe(expected);
      }
    },
  );

  it("counts the box-flex elements it would leave in place by reason", () => {
    const target = copyCases(
      "off-scale/margin-padding-offset-radius",
      "color/flex-color-prop",
      "gap-unverified/row-and-column-gap",
      "spacing-scale/negative-margin",
    );
    const before = contentsOf(target);
    const result = codemod(["--recipe", "box-flex", target]);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("  5  Flex  bg  color  kept");
    expect(summaryOf(result.stdout)).toBe(
      "Dry run: 4 files scanned, 2 would change, 4 elements converted\n" +
        "Left in place: 7\n" +
        "  color: 1\n" +
        "  gap-unverified: 2\n" +
        "  off-scale: 4\n",
    );
    expect(contentsOf(target)).toEqual(before);
  });

  it("runs both recipes in one dry run", () => {
    const target = copyCases("off-scale/number-outside-scale", "spacing-scale/negative-margin");
    const result = codemod(["--recipe", "scroll-container", "--recipe", "box-flex", target]);

    expect(result.status).toBe(0);
    expect(summaryOf(result.stdout)).toBe(
      "Dry run: 2 files scanned, 2 would change, 2 elements converted\n" +
        "Left in place: 2\n" +
        "  off-scale: 2\n",
    );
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
