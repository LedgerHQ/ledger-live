import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  spyOn,
  type Mock,
} from "bun:test";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import * as analytics from "@shared/analytics";
import { withCommandLifecycleAnalytics } from "../../analytics/lifecycle-analytics";
import { _setTestKeychain } from "../../key-ring/keychain-entry";
import { resetTestSeams } from "../../shared/test-seam";
import {
  AgentSecretsFixture,
  apiKeyPayload,
  loginPayload,
  PROFILE_ID,
  SECRET_VALUE,
} from "../../testing/agent-secrets-fixture";
import { runCli } from "../../testing/cli-runner";
import { InMemoryKeychain } from "../../testing/in-memory-keychain";
import { stateHomeEnv } from "../../testing/state-home";

const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
const isWindows = process.platform === "win32";
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

function filesUnder(root: string): string[] {
  return readdirSync(root, { recursive: true, encoding: "utf8" })
    .map(name => join(root, name))
    .filter(path => statSync(path).isFile());
}

const REPORT_SCRIPT = `
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
const [report, exitCode, ...args] = process.argv.slice(2);
const hashes = Object.fromEntries(
  ["TOKEN", "OTHER", "WALLET_PASS"].map(name => [
    name,
    process.env[name] === undefined
      ? null
      : createHash("sha256").update(process.env[name]).digest("hex"),
  ]),
);
writeFileSync(report, JSON.stringify({ args, hashes }));
process.exit(Number(exitCode));
`;

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "wallet-cli-ring-exec-"));
  writeFileSync(join(dir, "report.mjs"), REPORT_SCRIPT);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("ring exec", () => {
  let fixture: AgentSecretsFixture;
  let trackSpy: Mock<typeof analytics.track>;

  beforeAll(() => _setTestKeychain(new InMemoryKeychain().open));
  afterAll(resetTestSeams);
  beforeEach(async () => {
    trackSpy = spyOn(analytics, "track").mockImplementation(() => Promise.resolve());
    fixture = await AgentSecretsFixture.create();
    await fixture.grant("1", loginPayload("1", "TOKEN"));
    await fixture.grant(
      "2",
      apiKeyPayload("2", "My key", { data: { keyName: "k", value: "second" } }),
    );
  });
  afterEach(() => {
    trackSpy.mockRestore();
    fixture.cleanup();
  });

  const child = (exitCode = 0) => [
    process.execPath,
    join(dir, "report.mjs"),
    join(dir, "report.json"),
    String(exitCode),
  ];
  const report = () => JSON.parse(readFileSync(join(dir, "report.json"), "utf8"));
  const childRan = () => readdirSync(dir).includes("report.json");

  /** Runs with the entry point's analytics, and captures what bunli writes to the streams. */
  async function ringExec(args: string[], env: Record<string, string> = {}) {
    let output = "";
    const capture = ((chunk: string | Uint8Array) => {
      output += Buffer.from(chunk as Uint8Array).toString("utf8");
      return true;
    }) as typeof process.stdout.write;
    const stdoutWrite = process.stdout.write;
    const stderrWrite = process.stderr.write;
    const argv = ["ring", "exec", ...args];
    process.stdout.write = capture;
    process.stderr.write = capture;
    try {
      const exitCode = await withCommandLifecycleAnalytics(argv, async () => {
        const result = await runCli(argv, { ...fixture.env, ...env });
        output += result.stdout + result.stderr;
        return result.exitCode;
      });
      return { exitCode, output: output.replaceAll('\\"', '"') };
    } finally {
      process.stdout.write = stdoutWrite;
      process.stderr.write = stderrWrite;
      expect(output).not.toContain(SECRET_VALUE);
      expect(JSON.stringify(trackSpy.mock.calls)).not.toContain(SECRET_VALUE);
    }
  }

  const PROFILE = ["--profile", PROFILE_ID];

  it("gives the child each secret in its variable", async () => {
    const { exitCode, output } = await ringExec([
      ...PROFILE,
      "--secret",
      "TOKEN",
      "--secret",
      "OTHER=My key",
      "--",
      ...child(),
    ]);

    expect(output).toBe("");
    expect(exitCode).toBe(0);
    expect(report().hashes).toEqual({
      TOKEN: sha256(SECRET_VALUE),
      OTHER: sha256("second"),
      WALLET_PASS: null,
    });
  });

  it("picks a secret by id when two share a name, and takes names and ids together", async () => {
    await fixture.grant(
      "3",
      loginPayload("3", "TOKEN", { data: { username: "bob", password: "third" } }),
    );
    const { exitCode, output } = await ringExec([
      ...PROFILE,
      "--secret",
      "OTHER=My key",
      "--id",
      "TOKEN=3",
      "--",
      ...child(),
    ]);

    expect(output).toBe("");
    expect(exitCode).toBe(0);
    expect(report().hashes).toMatchObject({ TOKEN: sha256("third"), OTHER: sha256("second") });
  });

  it("starts nothing for an ambiguous name and points to --id", async () => {
    await fixture.grant("3", loginPayload("3", "TOKEN"));

    const { exitCode, output } = await ringExec([
      ...PROFILE,
      "--secret",
      "TOKEN",
      "--",
      ...child(),
    ]);

    expect(exitCode).toBe(1);
    expect(output).toContain("(ids: 1, 3). Pass --id instead of --secret to choose one.");
    expect(childRan()).toBe(false);
  });

  it("starts nothing for an unknown id", async () => {
    const { exitCode, output } = await ringExec([...PROFILE, "--id", "TOKEN=9", "--", ...child()]);

    expect(exitCode).toBe(1);
    expect(output).toContain('No granted secret has the id "9".');
    expect(childRan()).toBe(false);
  });

  it("hands over every argument after -- and reads none of them", async () => {
    const childArgs = "-h --version --output json --no-color --secret Z --profile other -- x".split(
      " ",
    );

    const { exitCode } = await ringExec([
      ...PROFILE,
      "--secret",
      "TOKEN",
      "--",
      ...child(),
      ...childArgs,
      "",
    ]);

    expect(exitCode).toBe(0);
    expect(report().args).toEqual([...childArgs, ""]);
    expect(report().hashes.TOKEN).toBe(sha256(SECRET_VALUE));
  });

  it("keeps the child's options apart when a global flag precedes exec", async () => {
    const argv = ["--format", "json", "exec", ...PROFILE, "--secret", "TOKEN", "--", ...child()];

    const { exitCode } = await runCli(["ring", ...argv, "--profile", "other"], fixture.env);

    expect(exitCode).toBe(0);
    expect(report().args).toEqual(["--profile", "other"]);
  });

  it("tracks the number of secrets and nothing from the command", async () => {
    await ringExec([...PROFILE, "--secret", "TOKEN", "--", ...child(), "--dry-run", "-h", "--foo"]);

    expect(trackSpy.mock.calls).toEqual([
      [
        "command_invoked",
        {
          page: "ring exec",
          command: "ring exec",
          dryRun: false,
          flagsUsed: ["profile", "secret"],
        },
      ],
      ["ring_exec_started", { page: "Ring - Exec", secretsCount: 1 }],
      ["command_completed", { page: "ring exec", durationMs: expect.any(Number) }],
    ]);
  });

  it("hides WALLET_PASS from the child unless a secret is mapped to it", async () => {
    const walletPass = { WALLET_PASS: "pw" };
    const envBefore = { ...process.env };

    await ringExec([...PROFILE, "--secret", "TOKEN", "--", ...child()], walletPass);
    expect(report().hashes.WALLET_PASS).toBeNull();

    await ringExec([...PROFILE, "--secret", "WALLET_PASS=TOKEN", "--", ...child()], walletPass);
    expect(report().hashes.WALLET_PASS).toBe(sha256(SECRET_VALUE));
    expect({ ...process.env }).toEqual(envBefore);
  });

  it("exits with the child's code and restores the signal listeners", async () => {
    const listeners = () => SIGNALS.map(signal => process.rawListeners(signal));
    await ringExec(["--help"]);
    const before = listeners();

    const failing = await ringExec([...PROFILE, "--secret", "TOKEN", "--", ...child(7)]);
    expect(failing).toEqual({ exitCode: 7, output: "" });
    expect(listeners()).toEqual(before);

    const missing = await ringExec([...PROFILE, "--secret", "TOKEN", "--", "no-such-command"]);
    expect(missing).toEqual({ exitCode: 127, output: "Command not found: no-such-command" });
    expect(listeners()).toEqual(before);
    expect(trackSpy.mock.calls.filter(([event]) => event === "ring_exec_started")).toHaveLength(1);
  });

  it.skipIf(isWindows)("exits with 126 for a file that is not executable", async () => {
    const file = join(dir, "report.mjs");

    const { exitCode, output } = await ringExec([...PROFILE, "--secret", "TOKEN", "--", file]);

    expect(exitCode).toBe(126);
    expect(output).toContain(`Could not run ${file}`);
  });

  it("starts nothing when one of the secrets cannot be resolved", async () => {
    const { exitCode, output } = await ringExec([
      ...PROFILE,
      "--secret",
      "TOKEN",
      "--secret",
      "OTHER=nope",
      "--",
      ...child(),
    ]);

    expect(exitCode).toBe(1);
    expect(output).toContain('No granted secret is named "nope".');
    expect(childRan()).toBe(false);
  });

  it.each<[string, string[], string]>([
    ["no --", [...PROFILE, "--secret", "TOKEN"], "after `--`"],
    ["nothing after --", [...PROFILE, "--secret", "TOKEN", "--"], "after `--`"],
    ["an empty command", [...PROFILE, "--secret", "TOKEN", "--", ""], "after `--`"],
    [
      "a stray argument",
      [...PROFILE, "--secret", "TOKEN", "stray", "--", "cmd"],
      'Unexpected argument "stray"',
    ],
    ["no --profile", ["--secret", "TOKEN", "--", "cmd", "--profile", "x"], "option 'profile'"],
    ["no --secret", [...PROFILE, "--", "cmd", "--secret", "TOKEN"], "at least one --secret"],
    ["--secret without a value", [...PROFILE, "--secret", "--", "cmd"], "at least one --secret"],
    ["--id without a value", [...PROFILE, "--id", "--", "cmd"], "at least one --secret"],
    ["--id without a variable", [...PROFILE, "--id", "3", "--", "cmd"], "--id ENV_VAR=ID"],
    ["a bad variable name", [...PROFILE, "--secret", "My key", "--", "cmd"], "ENV_VAR=NAME"],
  ])("refuses %s before any request", async (_name, args, message) => {
    const { exitCode, output } = await ringExec(args);

    expect(exitCode).toBe(1);
    expect(output).toContain(message);
    expect(fixture.requests).toEqual([]);
  });
});

describe("ring exec in its own process", () => {
  const RUNNER = resolve(import.meta.dir, "../../testing/ring-exec-run.ts");

  const runnerEnv = () => ({
    ...process.env,
    ...stateHomeEnv(dir),
    TMPDIR: dir,
    TMP: dir,
    TEMP: dir,
    FORCE_COLOR: undefined,
    NO_COLOR: "1",
    CLAUDECODE: "1",
    WALLET_CLI_NO_NUDGE: "1",
  });

  function start(args: string[], env: NodeJS.ProcessEnv = {}) {
    const proc = spawn(process.execPath, [RUNNER, ...args], {
      detached: !isWindows,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...runnerEnv(), ...env },
    });
    const output = { stdout: "", stderr: "" };
    proc.stdout.on("data", chunk => (output.stdout += chunk));
    proc.stderr.on("data", chunk => (output.stderr += chunk));
    const closed = new Promise<number | null>(done => proc.on("close", code => done(code)));
    return { proc, output, closed };
  }

  it.skipIf(isWindows).each([
    ["SIGINT", "the process group", 130],
    ["SIGINT", "wallet-cli alone", 130],
    ["SIGTERM", "wallet-cli alone", 143],
  ] as const)(
    "ends with the child on %s to %s",
    async (signal, target, exitCode) => {
      const command = ["sh", "-c", "echo ready; exec sleep 30"];
      const { proc, output, closed } = start(["--secret", "TOKEN", "--", ...command]);
      const pid = proc.pid as number;
      try {
        await new Promise<void>((ready, fail) => {
          proc.stdout.on("data", () => output.stdout.includes("ready") && ready());
          void closed.then(() => fail(new Error(`ended early: ${output.stderr}`)));
        });
        const signalledAt = Date.now();
        process.kill(target === "the process group" ? -pid : pid, signal);

        expect(await closed).toBe(exitCode);
        expect(Date.now() - signalledAt).toBeLessThan(2_000);
        expect(output).toEqual({ stdout: "ready\n", stderr: "" });
      } finally {
        if (proc.exitCode === null && proc.signalCode === null) process.kill(-pid, "SIGKILL");
      }
    },
    20_000,
  );

  it.skipIf(isWindows)(
    "delivers Ctrl-C typed in a terminal to the child once",
    async () => {
      const script = join(dir, "count-interrupts.mjs");
      writeFileSync(
        script,
        "let count = 0;" +
          'process.on("SIGINT", () => { if (++count === 1) setTimeout(() => process.exit(count), 500); });' +
          'setInterval(() => {}, 1000); console.log("ready");',
      );
      const ctrlC = "\x03";
      let output = "";
      const proc = Bun.spawn(
        [process.execPath, RUNNER, "--secret", "TOKEN", "--", process.execPath, script],
        {
          env: runnerEnv(),
          terminal: {
            data: (terminal, chunk) => {
              const wasReady = output.includes("ready");
              output += Buffer.from(chunk).toString("utf8");
              if (!wasReady && output.includes("ready")) terminal.write(ctrlC);
            },
          },
        },
      );
      try {
        const interruptsReceived = await proc.exited;
        expect(interruptsReceived, output).toBe(1);
      } finally {
        proc.kill("SIGKILL");
        proc.terminal?.close();
      }
    },
    20_000,
  );

  it.each([
    ["absent", undefined, undefined],
    ["the caller's", "me", "1.2.3"],
  ])(
    "leaves the variables wallet-cli sets for itself %s",
    async (_name, USER_ID, LEDGER_CLIENT_VERSION) => {
      const script = join(dir, "env.mjs");
      writeFileSync(
        script,
        "const { USER_ID, LEDGER_CLIENT_VERSION } = process.env;" +
          "console.log(JSON.stringify({ USER_ID, LEDGER_CLIENT_VERSION }));",
      );

      const { output, closed } = start(["--secret", "TOKEN", "--", process.execPath, script], {
        USER_ID,
        LEDGER_CLIENT_VERSION,
      });

      expect(await closed, output.stderr).toBe(0);
      expect(JSON.parse(output.stdout)).toEqual(
        JSON.parse(JSON.stringify({ USER_ID, LEDGER_CLIENT_VERSION })),
      );
    },
    20_000,
  );

  it.each([
    ["a success", "TOKEN", 0, "child\n", /^$/],
    ["a failing child", "TOKEN", 7, "child\n", /^$/],
    ["a failed secret", "nope", 1, "", /No granted secret/],
  ])(
    "leaves no value in the streams or files after %s",
    async (_name, secret, exitCode, stdout, stderr) => {
      const script = join(dir, "child.mjs");
      writeFileSync(script, `console.log("child"); process.exit(${exitCode});`);

      const { output, closed } = start(["--secret", secret, "--", process.execPath, script]);

      expect(await closed).toBe(exitCode);
      expect(output.stdout).toBe(stdout);
      expect(output.stderr).toMatch(stderr);
      expect(output.stderr).not.toContain(SECRET_VALUE);
      for (const file of filesUnder(dir)) {
        expect(readFileSync(file, "utf8"), file).not.toContain(SECRET_VALUE);
      }
    },
    20_000,
  );
});
