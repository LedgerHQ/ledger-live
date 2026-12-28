import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { stateHomeEnv } from "../src/testing/state-home";

const LAUNCHER = resolve(import.meta.dir, "../bin/wallet-cli");
const RING_EXEC = resolve(import.meta.dir, "../src/testing/ring-exec-run.ts");
const canReplaceProcess =
  process.platform !== "win32" &&
  spawnSync("node", ["-p", "typeof process.execve"], { encoding: "utf8" }).stdout?.trim() ===
    "function";

let dir: string;
let launcher: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "wallet-cli-launcher-"));
  launcher = join(dir, "wallet-cli");
  copyFileSync(LAUNCHER, launcher);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function installPlatformPackage({ mode = 0o755 } = {}) {
  const bin = join(
    dir,
    `node_modules/@ledgerhq/wallet-cli-${process.platform}-${process.arch}/bin`,
  );
  mkdirSync(bin, { recursive: true });
  const script = `#!/bin/sh\nexec "${process.execPath}" "${RING_EXEC}" --secret TOKEN -- "$@"\n`;
  writeFileSync(join(bin, "wallet-cli"), script, { mode });
}

function start(command: string[]) {
  const proc = spawn("node", [launcher, ...command], {
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ...stateHomeEnv(dir), WALLET_CLI_NO_NUDGE: "1" },
  });
  const output = { stdout: "", stderr: "" };
  const ready = new Promise<void>(done =>
    proc.stdout.on("data", chunk => {
      output.stdout += chunk;
      if (output.stdout.includes("ready")) done();
    }),
  );
  proc.stderr.on("data", chunk => (output.stderr += chunk));
  const exited = new Promise<number | NodeJS.Signals | null>(done =>
    proc.on("exit", (code, signal) => done(code ?? signal)),
  );
  return { pid: proc.pid as number, output, ready, exited };
}

function isGroupAlive(pid: number): boolean {
  try {
    process.kill(-pid, 0);
    return true;
  } catch {
    return false;
  }
}

function killGroup(pid: number) {
  if (isGroupAlive(pid)) process.kill(-pid, "SIGKILL");
}

describe.skipIf(!canReplaceProcess)("npm launcher", () => {
  it.each([
    ["SIGINT", 130],
    ["SIGTERM", 143],
  ] as const)(
    "ends with the binary's child on %s to the launcher alone",
    async (signal, exitCode) => {
      installPlatformPackage();
      const { pid, output, ready, exited } = start(["sh", "-c", "echo ready; exec sleep 30"]);
      try {
        await Promise.race([ready, exited]);
        const signalledAt = Date.now();
        process.kill(pid, signal);

        expect(await exited, output.stderr).toBe(exitCode);
        expect(Date.now() - signalledAt).toBeLessThan(2_000);
        expect(isGroupAlive(pid)).toBe(false);
      } finally {
        killGroup(pid);
      }
    },
    20_000,
  );

  it("waits for a child that cleans up after Ctrl-C", async () => {
    installPlatformPackage();
    const script = "trap 'sleep 1; exit 9' INT; echo ready; while :; do sleep 0.1; done";
    const { pid, output, ready, exited } = start(["sh", "-c", script]);
    try {
      await Promise.race([ready, exited]);
      process.kill(-pid, "SIGINT");

      expect(await exited, output.stderr).toBe(9);
    } finally {
      killGroup(pid);
    }
  }, 20_000);

  it("passes arguments and the exit code through", async () => {
    installPlatformPackage();
    const script = `for arg do echo "[$arg]"; done; exit 7`;
    const { output, exited } = start(["sh", "-c", script, "sh", "a b", "--no-color", "--", ""]);

    expect(await exited, output.stderr).toBe(7);
    expect(output.stdout).toBe("[a b]\n[--no-color]\n[--]\n[]\n");
  }, 20_000);

  it("reports a binary it may not execute in one line", async () => {
    installPlatformPackage({ mode: 0o644 });
    const { output, exited } = start(["--version"]);

    expect(await exited).toBe(1);
    expect(output.stderr).toMatch(/^spawnSync .* EACCES\n$/);
  });

  it("explains a missing platform package", async () => {
    const { output, exited } = start(["--version"]);

    expect(await exited).toBe(1);
    expect(output.stderr).toContain("is not installed");
  });
});
