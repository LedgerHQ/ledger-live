import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inheritedEnvironment, loadDotenv } from "./inherited-env";

const cwd = process.cwd();
let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "wallet-cli-dotenv-"));
  process.chdir(dir);
});
afterEach(() => {
  process.chdir(cwd);
  rmSync(dir, { recursive: true, force: true });
  delete process.env.DOTENV_TEST_CALLER;
  delete process.env.DOTENV_TEST_FILE;
});

describe("loadDotenv", () => {
  it("reads .env for wallet-cli without passing it on", () => {
    process.env.DOTENV_TEST_CALLER = "caller";
    writeFileSync(join(dir, ".env"), "DOTENV_TEST_CALLER=file\nDOTENV_TEST_FILE=file\n");

    loadDotenv();

    expect(process.env).toMatchObject({ DOTENV_TEST_CALLER: "caller", DOTENV_TEST_FILE: "file" });
    expect(inheritedEnvironment().DOTENV_TEST_CALLER).toBe("caller");
    expect(inheritedEnvironment()).not.toHaveProperty("DOTENV_TEST_FILE");
  });

  it.each([".env.local", ".env.development"])("does not read %s", name => {
    writeFileSync(join(dir, name), "DOTENV_TEST_FILE=file\n");

    loadDotenv();

    expect(process.env.DOTENV_TEST_FILE).toBeUndefined();
  });
});
