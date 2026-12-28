import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { EventEmitter } from "node:events";
import { _setTestResolveAgentSecrets } from "../../key-ring/agent-secrets";
import { installOutputCapture } from "../../shared/ui";
import { resetTestSeams } from "../../shared/test-seam";
import { childEnvironment, execWithSecrets, parseSecretSpecs, type SpawnChild } from "./exec";

const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
const VALUE = "\uFEFFs3cr3t-value";
const TODAY = new Date().toLocaleDateString("sv-SE");
const EXPIRY_DATES: Record<string, string> = { expired: "2020-01-31", today: TODAY };
const listeners = () => SIGNALS.map(signal => process.rawListeners(signal));

class FakeChild extends EventEmitter {
  readonly killed: unknown[] = [];
  constructor(readonly pid: number | undefined) {
    super();
  }
  kill(signal?: unknown): boolean {
    this.killed.push(signal);
    return true;
  }
}

const startError = (code: string) => Object.assign(new Error(`received ${VALUE}`), { code });

let resolved: Uint8Array[];
let spawned: Parameters<SpawnChild>[];
let started: number;
let stderr: string;
let restoreOutput: () => void;

beforeEach(() => {
  resolved = [];
  spawned = [];
  started = 0;
  stderr = "";
  _setTestResolveAgentSecrets(async (_profileId, selectors) => {
    const names = selectors.map(selector => ("name" in selector ? selector.name : selector.id));
    if (names.includes("missing")) throw new Error("No granted secret");
    resolved = names.map(name => new TextEncoder().encode(name === "nul" ? `${VALUE}\0` : VALUE));
    return resolved.map((value, i) => ({ value, expiresOn: EXPIRY_DATES[names[i]] }));
  });
  restoreOutput = installOutputCapture({
    stderr: chunk => {
      stderr += chunk;
    },
  });
});
afterEach(() => {
  restoreOutput();
  resetTestSeams();
});

function run(
  start: () => FakeChild,
  specs = ["TOKEN", "OTHER=other"],
  inTerminal = false,
): Promise<number> {
  return execWithSecrets(
    {
      profile: "bot",
      secrets: parseSecretSpecs({ names: specs }),
      command: "tool",
      args: ["-h", "x"],
    },
    () => {
      started++;
    },
    (...call) => {
      spawned.push(call);
      return start();
    },
    inTerminal,
  );
}

/** Resolves once the fake spawn ran and everything synchronous after it did too. */
async function spawnHappened(): Promise<void> {
  while (spawned.length === 0) await Promise.resolve();
}

function expectWiped(count: number): void {
  expect(resolved).toHaveLength(count);
  for (const bytes of resolved) expect(bytes.every(byte => byte === 0)).toBe(true);
}

describe("parseSecretSpecs", () => {
  it("maps a name to itself and splits ENV_VAR=NAME at the first =", () => {
    expect(parseSecretSpecs({ names: ["_Name1", "X=My key", "Y=A=B"] })).toEqual([
      { variable: "_Name1", selector: { name: "_Name1" } },
      { variable: "X", selector: { name: "My key" } },
      { variable: "Y", selector: { name: "A=B" } },
    ]);
  });

  it("maps an id to the variable before it, next to the names", () => {
    expect(parseSecretSpecs({ names: ["X"], ids: ["Y=3"] })).toEqual([
      { variable: "X", selector: { name: "X" } },
      { variable: "Y", selector: { id: "3" } },
    ]);
  });

  it.each([["3"], ["Y="], ["=3"], ["1Y=3"], [""]])("refuses the id %j", spec => {
    expect(() => parseSecretSpecs({ ids: [spec] })).toThrow("--id ENV_VAR=ID");
  });

  it("refuses an empty list", () => {
    expect(() => parseSecretSpecs({ names: [], ids: [] })).toThrow("at least one --secret");
  });

  it.each([["My key"], ["1X=NAME"], ["=NAME"], [""], ["X\n"]])(
    "refuses the variable of %j",
    spec => {
      expect(() => parseSecretSpecs({ names: [spec] })).toThrow("ENV_VAR=NAME");
    },
  );

  it("refuses an empty secret name", () => {
    expect(() => parseSecretSpecs({ names: ["X="] })).toThrow("names no secret");
  });

  it("refuses two specs for one variable, ignoring case only on Windows", () => {
    expect(() => parseSecretSpecs({ names: ["X", "X=other"] }, "linux")).toThrow('"X"');
    expect(() => parseSecretSpecs({ names: ["X"], ids: ["X=3"] }, "linux")).toThrow('"X"');
    expect(() => parseSecretSpecs({ names: ["X", "x"] }, "win32")).toThrow('"x"');
    expect(parseSecretSpecs({ names: ["X", "x"] }, "linux")).toHaveLength(2);
  });
});

describe("childEnvironment", () => {
  it("drops WALLET_PASS, adds the secrets and leaves the parent alone", () => {
    const parent = { PATH: "/bin", WALLET_PASS: "pw", X: "old" };

    expect(childEnvironment(parent, [["X", "new"]], "linux")).toEqual({ PATH: "/bin", X: "new" });
    expect(parent).toEqual({ PATH: "/bin", WALLET_PASS: "pw", X: "old" });
  });

  it("keeps a secret mapped to WALLET_PASS", () => {
    const env = childEnvironment({ WALLET_PASS: "pw" }, [["WALLET_PASS", "mapped"]], "linux");

    expect(env).toEqual({ WALLET_PASS: "mapped" });
  });

  it("replaces variables whatever their case on Windows", () => {
    const parent = { Token: "old", wallet_pass: "pw" };

    expect(childEnvironment(parent, [["TOKEN", "new"]], "win32")).toEqual({ TOKEN: "new" });
    expect(childEnvironment(parent, [["TOKEN", "new"]], "linux")).toEqual({
      ...parent,
      TOKEN: "new",
    });
  });
});

describe("execWithSecrets", () => {
  it("passes values in the environment only, without a shell, and wipes them once started", async () => {
    const child = new FakeChild(1);
    const result = run(() => child);
    await spawnHappened();

    expectWiped(2);
    expect(started).toBe(1);
    const [command, args, options] = spawned[0];
    expect([command, ...args]).toEqual(["tool", "-h", "x"]);
    expect(options).toEqual({ stdio: "inherit", env: expect.anything() });
    expect(options.env).toMatchObject({ TOKEN: VALUE, OTHER: VALUE });
    child.emit("close", 7, null);
    expect(await result).toBe(7);
    expect(stderr).toBe("");
  });

  it.each([
    ["SIGINT", 130],
    ["SIGTERM", 143],
    ["SIGHUP", 129],
  ])("reports a child killed by %s as %i", async (signal, code) => {
    const child = new FakeChild(1);
    const result = run(() => child);
    await spawnHappened();
    child.emit("close", null, signal);

    expect(await result).toBe(code);
  });

  it("forwards signals while the child runs, then puts the original listeners back", async () => {
    const before = listeners();
    const child = new FakeChild(1);
    const result = run(() => child);
    await spawnHappened();

    const during = listeners();
    expect(during.map(list => list.length)).toEqual([1, 1, 1]);
    during.forEach(([forward], i) => {
      expect(before[i]).not.toContain(forward);
      // Called directly: emitting the signal would reach every listener of the test process.
      forward.call(process, SIGNALS[i]);
    });
    expect(child.killed).toEqual([...SIGNALS]);

    child.emit("close", 0, null);
    await result;
    expect(listeners()).toEqual(before);
  });

  it("leaves Ctrl-C to the terminal, which sends it to the child itself", async () => {
    const child = new FakeChild(1);
    const result = run(() => child, ["TOKEN"], true);
    await spawnHappened();

    listeners().forEach(([forward], i) => forward.call(process, SIGNALS[i]));
    expect(child.killed).toEqual(["SIGTERM", "SIGHUP"]);

    child.emit("close", 0, null);
    expect(await result).toBe(0);
  });

  it("still catches a Ctrl-C handled just after the child has ended from it", async () => {
    const before = listeners();
    const child = new FakeChild(1);
    const result = run(() => child);
    await spawnHappened();
    const during = listeners();

    child.emit("close", null, "SIGINT");
    const nextTurn = new Promise(done => setImmediate(() => done(listeners())));

    expect(await nextTurn).toEqual(during);
    expect(await result).toBe(130);
    expect(listeners()).toEqual(before);
  });

  it("keeps waiting when a signal cannot be delivered to the running child", async () => {
    const child = new FakeChild(1);
    const result = run(() => child);
    await spawnHappened();
    child.emit("error", startError("EPERM"));
    child.emit("close", 3, null);

    expect(await result).toBe(3);
  });

  it.each([
    ["ENOENT", 127, "Command not found: tool"],
    ["EACCES", 126, "Could not run tool (EACCES)"],
  ])("settles once on %s followed by close, as %i", async (code, exitCode, message) => {
    const before = listeners();
    const child = new FakeChild(undefined);
    const result = run(() => child);
    await spawnHappened();
    expectWiped(2);
    child.emit("error", startError(code));
    child.emit("close", -2, null);

    expect(await result).toBe(exitCode);
    expect(stderr).toBe(`${message}\n`);
    expect(started).toBe(0);
    expect(listeners()).toEqual(before);
  });

  it("handles a spawn that throws, without quoting its error", async () => {
    const before = listeners();
    const result = run(() => {
      throw startError("ENOEXEC");
    });

    expect(await result).toBe(126);
    expect(stderr).toBe("Could not run tool (ENOEXEC)\n");
    expectWiped(2);
    expect(listeners()).toEqual(before);
  });

  it("says which secret has expired and still runs the command", async () => {
    const child = new FakeChild(1);
    const result = run(() => child, ["TOKEN", "OLD=expired", "LAST_DAY=today"]);
    await spawnHappened();
    child.emit("close", 0, null);

    expect(await result).toBe(0);
    expect(stderr).toBe("The secret for OLD expired on 2020-01-31.\n");
  });

  it("starts nothing when a later secret fails", async () => {
    await expect(run(() => new FakeChild(1), ["TOKEN", "X=missing"])).rejects.toThrow(
      "No granted secret",
    );

    expect(spawned).toEqual([]);
  });

  it("refuses a value with a NUL byte without showing it", async () => {
    const error = await run(() => new FakeChild(1), ["TOKEN", "X=nul"]).catch((e: Error) => e);

    expect(String(error)).toContain("The secret for X contains a NUL byte");
    expect(String(error)).not.toContain("s3cr3t");
    expect(spawned).toEqual([]);
    expectWiped(2);
  });
});
