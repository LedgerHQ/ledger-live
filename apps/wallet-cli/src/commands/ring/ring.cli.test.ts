import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from "bun:test";
import { TrustchainEjected } from "@ledgerhq/ledger-key-ring-protocol/errors";
import type { TrustchainSDK } from "@ledgerhq/ledger-key-ring-protocol/types";
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { PassThrough, Readable } from "node:stream";
import { YAML } from "bun";
import { deriveWrappingKey } from "../../key-ring/crypto";
import { loadMemberCredentials, savePrivateKey } from "../../key-ring/keychain";
import { _setTestKeychain } from "../../key-ring/keychain-entry";
import { _setTestLkrpSdk } from "../../key-ring/lkrp-sdk";
import { loadDomainKey, loadKeyRing } from "../../key-ring/load-key-ring";
import { runCli, storedApiAuthPubkey, type RunResult } from "../../testing/cli-runner";
import { makeSessionDir, writeSessionIn } from "../../testing/session-fixture";
import { pointStateHomeAt } from "../../testing/state-home";
import { ETH_DESCRIPTOR } from "../../testing/constants";
import { makeAuthenticatedQuoteServer } from "../../testing/authenticated-quote-server";
import { InMemoryKeychain } from "../../testing/in-memory-keychain";
import { CLEAR_AGENTS } from "../../testing/agent-env";
import { resetTestSeams } from "../../shared/test-seam";

function runCliWithStdin(
  args: string[],
  env: Record<string, string>,
  stdinLines: string[],
): Promise<RunResult> {
  return runCliWithStdinText(args, env, stdinLines.map(line => `${line}\n`).join(""));
}

function runCliWithStdinText(
  args: string[],
  env: Record<string, string>,
  text: string,
): Promise<RunResult> {
  const origDesc = Object.getOwnPropertyDescriptor(process, "stdin");
  const fakeStdin = new Readable({ read() {} });
  if (text) fakeStdin.push(text);
  fakeStdin.push(null);
  Object.defineProperty(process, "stdin", { get: () => fakeStdin, configurable: true });
  return runCli(args, env).finally(() => {
    if (origDesc) Object.defineProperty(process, "stdin", origDesc);
  });
}

/**
 * Runs the CLI for a person at a terminal (stdin and stderr are terminals, no AI agent) unless the
 * options or `env` say otherwise. `transcript` holds stdout and what reached the terminal.
 */
async function runCliAtTerminal(
  args: string[],
  env: Record<string, string>,
  type: (stdin: PassThrough) => void,
  { stdinIsTTY = true, stderrIsTTY = true } = {},
): Promise<RunResult & { transcript: string }> {
  const stdinDesc = Object.getOwnPropertyDescriptor(process, "stdin");
  const stderrIsTTYDesc = Object.getOwnPropertyDescriptor(process.stderr, "isTTY");
  const stderrWrite = process.stderr.write;
  const terminalOutput: string[] = [];
  const terminalStdin = Object.assign(new PassThrough(), {
    isTTY: stdinIsTTY,
    setRawMode: () => terminalStdin,
  });
  Object.defineProperty(process, "stdin", { get: () => terminalStdin, configurable: true });
  // readline only parses key presses when its output is a terminal.
  Object.defineProperty(process.stderr, "isTTY", { value: stderrIsTTY, configurable: true });
  process.stderr.write = ((chunk: string | Uint8Array) => {
    terminalOutput.push(Buffer.from(chunk).toString());
    return true;
  }) as typeof process.stderr.write;
  try {
    const pending = runCli(args, { ...CLEAR_AGENTS, ...env });
    type(terminalStdin);
    const result = await pending;
    return {
      ...result,
      transcript: `stdout: ${result.stdout}\nterminal: ${terminalOutput.join("")}`,
    };
  } finally {
    if (!terminalStdin.writableEnded) terminalStdin.end();
    process.stderr.write = stderrWrite;
    if (stderrIsTTYDesc) Object.defineProperty(process.stderr, "isTTY", stderrIsTTYDesc);
    else delete (process.stderr as { isTTY?: boolean }).isTTY;
    if (stdinDesc) Object.defineProperty(process, "stdin", stdinDesc);
  }
}

// Fake OS keychain so tests never touch macOS Keychain / libsecret.
const keychain = new InMemoryKeychain();
const _store = keychain.entries;
beforeAll(() => _setTestKeychain(keychain.open));
afterAll(resetTestSeams);
// A test that fakes LKRP SDK methods hands the next one back the real (WALLET_CLI_MOCK) SDK.
afterEach(() => _setTestLkrpSdk(null));

/** Makes the commands' LKRP SDK one with only `methods`, for the rest of the test. */
function useLkrpSdk(methods: Partial<TrustchainSDK>): void {
  _setTestLkrpSdk(() => methods as TrustchainSDK);
}

const MOCK_ENV = { WALLET_CLI_MOCK: "1" };
const MOCK_ENV_DMK = { ...MOCK_ENV, WALLET_CLI_MOCK_DMK: "1" };

function makeTmpDir(): { env: Record<string, string>; dir: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "wallet-cli-ring-test-"));
  return {
    dir,
    env: { XDG_STATE_HOME: dir, ...MOCK_ENV },
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

describe("ring — not initialized", () => {
  const { env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("keys exits 1", async () => {
    expect((await runCli(["ring", "keys"], env)).exitCode).toBe(1);
  });

  it("encrypt exits 1", async () => {
    expect((await runCli(["ring", "encrypt", "--key", "x"], env)).exitCode).toBe(1);
  });

  it("decrypt exits 1", async () => {
    expect((await runCli(["ring", "decrypt", "--key", "x"], env)).exitCode).toBe(1);
  });

  it("destroy exits 1", async () => {
    expect((await runCli(["ring", "destroy"], env)).exitCode).toBe(1);
  });
});

describe("ring — happy path", () => {
  let dir: string;
  let env: Record<string, string>;
  let initResult: RunResult;
  let plainFile: string;
  let encFile: string;
  let decFile: string;

  // Every test starts from a freshly initialized ring, so none depends on another having run first.
  beforeEach(async () => {
    _store.clear();
    ({ dir, env } = makeTmpDir());
    plainFile = join(dir, "plain.txt");
    encFile = join(dir, "test.enc");
    decFile = join(dir, "test.dec");
    await Bun.write(plainFile, "hello key ring");

    initResult = await runCli(["ring", "init", "--name", "test-member", "--unsecure-no-password"], {
      ...env,
      ...MOCK_ENV_DMK,
    });
    expect(initResult.exitCode, `init failed: ${initResult.stderr}`).toBe(0);
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  async function encryptPlainFile(): Promise<void> {
    const r = await runCli(
      ["ring", "encrypt", "--key", "prod", "--input", plainFile, "--out", encFile],
      env,
    );
    expect(r.exitCode, r.stderr).toBe(0);
  }

  it("init outputs member name and root id", () => {
    expect(initResult.stdout).toContain("test-member");
    expect(initResult.stdout).toContain("mock-root-id");
  });

  it("init fails when already initialized", async () => {
    const r = await runCli(["ring", "init"], { ...env, ...MOCK_ENV_DMK });
    expect(r.exitCode).toBe(1);
  });

  it("keys shows no keys after init", async () => {
    const r = await runCli(["ring", "keys"], env);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout).toMatch(/no keys/i);
  });

  it("keys --output json returns empty keys array", async () => {
    const r = await runCli(["ring", "keys", "--output", "json"], env);
    expect(r.exitCode, r.stderr).toBe(0);
    const data = JSON.parse(r.stdout);
    expect(data.command).toBe("ring keys");
    expect(data.keys).toHaveLength(0);
  });

  it("encrypt writes ciphertext to file", async () => {
    await encryptPlainFile();
    const ct = await Bun.file(encFile).arrayBuffer();
    expect(ct.byteLength).toBeGreaterThan("hello key ring".length);
  });

  it.skipIf(process.platform === "win32")(
    "encrypt writes the output file with 0600 permissions",
    async () => {
      await encryptPlainFile();
      expect(statSync(encFile).mode & 0o777).toBe(0o600);
    },
  );

  it("keys shows key after encrypt", async () => {
    await encryptPlainFile();
    const r = await runCli(["ring", "keys"], env);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout).toContain("prod");
  });

  it("encrypt --output json reports dest and bytes", async () => {
    const r = await runCli(
      [
        "ring",
        "encrypt",
        "--key",
        "prod",
        "--input",
        plainFile,
        "--out",
        encFile,
        "--output",
        "json",
      ],
      env,
    );
    expect(r.exitCode, r.stderr).toBe(0);
    const data = JSON.parse(r.stdout);
    expect(data.output).toBe(encFile);
    expect(data.bytes).toBeGreaterThan(0);
  });

  it("decrypt round-trips plaintext from file", async () => {
    await encryptPlainFile();
    const r = await runCli(
      ["ring", "decrypt", "--key", "prod", "--input", encFile, "--out", decFile],
      env,
    );
    expect(r.exitCode, r.stderr).toBe(0);
    expect(await Bun.file(decFile).text()).toBe("hello key ring");
  });

  it("decrypt --output json reports dest", async () => {
    await encryptPlainFile();
    const r = await runCli(
      [
        "ring",
        "decrypt",
        "--key",
        "prod",
        "--input",
        encFile,
        "--out",
        decFile,
        "--output",
        "json",
      ],
      env,
    );
    expect(r.exitCode, r.stderr).toBe(0);
    const data = JSON.parse(r.stdout);
    expect(data.output).toBe(decFile);
  });

  it("decrypt with wrong key name fails", async () => {
    await encryptPlainFile();
    const r = await runCli(
      ["ring", "decrypt", "--key", "wrong", "--input", encFile, "--out", decFile],
      env,
    );
    expect(r.exitCode).toBe(1);
  });

  it("destroy wipes the ring after confirmation", async () => {
    const r = await runCliWithStdin(["ring", "destroy"], env, ["destroy"]);
    expect(r.exitCode, r.stderr).toBe(0);
    expect([..._store.values()]).toHaveLength(0);
    const keys = await runCli(["ring", "keys"], env);
    expect(keys.exitCode).toBe(1);
  });
});

describe("ring init — password", () => {
  const { env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("rejects an empty password", async () => {
    const r = await runCli(["ring", "init", "--name", "pw-member", "--output", "json"], {
      ...env,
      ...MOCK_ENV_DMK,
      WALLET_PASS: "",
    });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/must not be empty/i);
  });
});

describe("ring — with password", () => {
  let dir: string;
  let env: Record<string, string>;
  let initResult: RunResult;
  let plainFile: string;
  let encFile: string;

  // Every test starts from a freshly initialized ring, so none depends on another having run first.
  beforeEach(async () => {
    _store.clear();
    ({ dir, env } = makeTmpDir());
    plainFile = join(dir, "plain.txt");
    encFile = join(dir, "test.enc");
    await Bun.write(plainFile, "hello password");

    initResult = await runCli(["ring", "init", "--name", "pw-member"], {
      ...env,
      ...MOCK_ENV_DMK,
      WALLET_PASS: "testpw",
    });
    expect(initResult.exitCode, `init failed: ${initResult.stderr}`).toBe(0);
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  async function destroyWith(password: string): Promise<RunResult> {
    return runCliWithStdin(["ring", "destroy"], { ...env, WALLET_PASS: password }, ["destroy"]);
  }

  it("destroy exits 130 without changing anything on Ctrl-C at the password prompt", async () => {
    const keysBefore = [..._store.values()];

    const r = await runCliAtTerminal(["ring", "destroy", "--output", "json"], env, stdin => {
      stdin.once("pause", () => stdin.write("\x03"));
      stdin.write("destroy\n");
    });

    expect(r.transcript).toContain("Password (Enter to skip remote destroy)");
    expect(r.exitCode, r.transcript).toBe(130);
    expect(r.stdout).toBe("");
    expect([..._store.values()]).toEqual(keysBefore);
  });

  it("init stores the member's private key password-wrapped", () => {
    expect(initResult.stdout).toContain("pw-member");
    expect([..._store.values()].some(v => v.startsWith("ENC:"))).toBe(true);
  });

  it("encrypt with correct password decrypts member credentials", async () => {
    const r = await runCli(
      [
        "ring",
        "encrypt",
        "--key",
        "prod",
        "--input",
        plainFile,
        "--out",
        encFile,
        "--output",
        "json",
      ],
      { ...env, WALLET_PASS: "testpw" },
    );
    expect(r.exitCode, r.stderr).toBe(0);
    expect(r.stdout).not.toMatch(/[Ww]rong password/);
    expect(r.stdout).not.toMatch(/[Mm]ember credentials not found/);
  });

  it("encrypt with wrong password fails at decryption", async () => {
    const r = await runCli(
      [
        "ring",
        "encrypt",
        "--key",
        "prod",
        "--input",
        plainFile,
        "--out",
        encFile,
        "--output",
        "json",
      ],
      { ...env, WALLET_PASS: "wrongpw" },
    );
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/[Ww]rong password/);
  });

  it("destroy with wrong password aborts without wiping the ring", async () => {
    const r = await destroyWith("wrongpw");
    expect(r.exitCode).toBe(1);
    // `ring keys` still succeeds → the ring was not wiped.
    const keys = await runCli(["ring", "keys"], env);
    expect(keys.exitCode, keys.stderr).toBe(0);
  });

  it("destroy with an empty WALLET_PASS aborts without wiping the ring", async () => {
    // Empty WALLET_PASS is a mistake (failed substitution), not a skip.
    const r = await destroyWith("");
    expect(r.exitCode).toBe(1);
    const keys = await runCli(["ring", "keys"], env);
    expect(keys.exitCode, keys.stderr).toBe(0);
  });

  it("destroy with the correct password wipes the ring", async () => {
    const r = await destroyWith("testpw");
    expect(r.exitCode, r.stderr).toBe(0);
    expect([..._store.values()]).toHaveLength(0);
    const keys = await runCli(["ring", "keys"], env);
    expect(keys.exitCode).toBe(1);
  });
});

describe("ring — the API auth key stays separate from a password-protected ring", () => {
  const { server, runQuoteAndGetAuthSignature } = makeAuthenticatedQuoteServer();
  const accounts = [{ label: "ethereum-1", descriptor: ETH_DESCRIPTOR }];
  let fixture: ReturnType<typeof makeSessionDir>;

  beforeAll(() => server.start());
  afterAll(() => server.stop());

  // Every test starts from a freshly initialized ring, so none depends on another having run first.
  // The API auth key lives in this file's fake keychain next to the ring key, so a teardown that
  // deleted it would show.
  beforeEach(async () => {
    _store.clear();
    fixture = makeSessionDir(accounts);
    const init = await runCli(["ring", "init", "--name", "auth-member"], {
      ...fixture.env,
      ...MOCK_ENV_DMK,
      WALLET_PASS: "testpw",
    });
    expect(init.exitCode, init.stderr).toBe(0);
  });

  afterEach(() => fixture.cleanup());

  it("authenticates swap requests without the ring password or its trustchain", async () => {
    const signature = await runQuoteAndGetAuthSignature(fixture.env);

    expect(signature.attestation).toBeUndefined();
    expect(await storedApiAuthPubkey(fixture.env)).toBe(signature.credential.publicKey);
  });

  it("keeps the same API auth key after ring destroy", async () => {
    const before = (await runQuoteAndGetAuthSignature(fixture.env)).credential.publicKey;

    const destroy = await runCliWithStdin(
      ["ring", "destroy"],
      { ...fixture.env, ...MOCK_ENV, WALLET_PASS: "testpw" },
      ["destroy"],
    );
    expect(destroy.exitCode, destroy.stderr).toBe(0);

    expect(await storedApiAuthPubkey(fixture.env)).toBe(before);
    expect((await runQuoteAndGetAuthSignature(fixture.env)).credential.publicKey).toBe(before);
  });

  it("keeps the same API auth key after session reset", async () => {
    const before = (await runQuoteAndGetAuthSignature(fixture.env)).credential.publicKey;

    const reset = await runCli(["session", "reset"], fixture.env);
    expect(reset.exitCode, reset.stderr).toBe(0);
    expect(await storedApiAuthPubkey(fixture.env)).toBe(before);

    // Reset empties the accounts but keeps the ring, so re-add the one the quote needs on top of it.
    const sessionPath = fixture.sessionPath;
    const session = YAML.parse(await Bun.file(sessionPath).text()) as Record<string, unknown>;
    writeFileSync(sessionPath, YAML.stringify({ ...session, accounts }));
    expect((await runQuoteAndGetAuthSignature(fixture.env)).credential.publicKey).toBe(before);
  });
});

describe("ring — uninitialized with a stray password-protected key", () => {
  const { dir, cleanup } = makeTmpDir();
  afterAll(cleanup);

  // Asserted at unit level because Bunli prints a plain Error to the real stderr, which runCli's
  // output capture does not observe.
  it("throws 'not initialized' rather than a password error", async () => {
    const restoreStateHome = pointStateHomeAt(dir); // pin the session dir + keychain account to this temp dir
    try {
      _store.clear();
      const wrappingKey = await deriveWrappingKey("pw", "0".repeat(32));
      await savePrivateKey("aa".repeat(32), "bb".repeat(33), wrappingKey);

      // No `ring init` ran, so there is no trustchain on disk.
      await expect(loadKeyRing()).rejects.toThrow(/not initialized/i);
      await expect(loadKeyRing()).rejects.not.toThrow(/password/i);
    } finally {
      restoreStateHome();
    }
  });
});

describe("ring init — orphan guard", () => {
  const { dir, env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("refuses to init over a stray keychain key when the session has no trustchain", async () => {
    const restoreStateHome = pointStateHomeAt(dir); // pin the keychain account to this temp dir
    try {
      _store.clear();
      await savePrivateKey("aa".repeat(32), "bb".repeat(33)); // stray key, no trustchain on disk
    } finally {
      restoreStateHome();
    }

    const before = [..._store.values()];
    const r = await runCli(["ring", "init", "--unsecure-no-password", "--output", "json"], {
      ...env,
      ...MOCK_ENV_DMK,
    });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/already exists in the OS keychain/i);
    expect([..._store.values()]).toEqual(before); // stray key untouched
  });
});

describe("ring — CRLF-stored keychain entry", () => {
  const { dir, cleanup } = makeTmpDir();
  afterAll(cleanup);

  // Regression guard for a bare split("\n"), which left a trailing \r on the private-key line.
  it("loadMemberCredentials strips \\r from a CRLF-joined entry", async () => {
    const restoreStateHome = pointStateHomeAt(dir);
    try {
      _store.clear();
      const priv = "aa".repeat(32);
      const pub = "bb".repeat(33);
      await savePrivateKey(priv, pub); // stores "priv\npub" under this state dir's account
      // Rewrite the stored value with CRLF to simulate a Windows-written entry.
      for (const [k, v] of _store) _store.set(k, v.replaceAll("\n", "\r\n"));

      const creds = await loadMemberCredentials();
      expect(creds?.privatekey).toBe(priv);
      expect(creds?.pubkey).toBe(pub);
    } finally {
      restoreStateHome();
    }
  });
});

describe("ring — password-protected keychain entry decode errors", () => {
  const { dir, cleanup } = makeTmpDir();
  afterAll(cleanup);

  async function withStateDir<T>(fn: () => Promise<T>): Promise<T> {
    const restoreStateHome = pointStateHomeAt(dir); // pin the keychain account to this temp dir
    try {
      return await fn();
    } finally {
      restoreStateHome();
    }
  }

  it("reports corruption (not a wrong password) for a non-hex ENC payload", async () => {
    await withStateDir(async () => {
      _store.clear();
      const wrappingKey = await deriveWrappingKey("pw", "0".repeat(32));
      await savePrivateKey("aa".repeat(32), "bb".repeat(33), wrappingKey);
      for (const [k, v] of _store) _store.set(k, v.replace(/^ENC:[0-9a-f]+/, "ENC:zzzz"));

      await expect(loadMemberCredentials(wrappingKey)).rejects.toThrow(/not valid hex/i);
      await expect(loadMemberCredentials(wrappingKey)).rejects.not.toThrow(/wrong password/i);
    });
  });

  it("reports a wrong password when the ENC payload is valid hex but does not decrypt", async () => {
    await withStateDir(async () => {
      _store.clear();
      const stored = await deriveWrappingKey("right", "0".repeat(32));
      await savePrivateKey("aa".repeat(32), "bb".repeat(33), stored);

      const wrong = await deriveWrappingKey("wrong", "0".repeat(32));
      await expect(loadMemberCredentials(wrong)).rejects.toThrow(/wrong password/i);
    });
  });
});

describe("ring destroy — stray key with no trustchain (local-only recovery)", () => {
  const { dir, env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("wipes the stray local key and unblocks a fresh init", async () => {
    _store.clear();
    await saveMemberKeyIn(dir); // stray key, no trustchain on disk
    expect([..._store.values()]).toHaveLength(1);

    const r = await runCliWithStdin(["ring", "destroy"], env, ["destroy"]);
    expect(r.exitCode, r.stderr).toBe(0);
    expect([..._store.values()]).toHaveLength(0); // stray key wiped locally

    // init now succeeds — the recovery path `init` advertised actually works.
    const init = await runCli(["ring", "init", "--name", "recovered", "--unsecure-no-password"], {
      ...env,
      ...MOCK_ENV_DMK,
    });
    expect(init.exitCode, init.stderr).toBe(0);
  });
});

describe("ring encrypt — salt without trustchain must not prompt", () => {
  const { dir, env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("throws 'not initialized' without asking for a password", async () => {
    writeSessionIn(dir, { accounts: [], passwordSalt: "0".repeat(32) });

    // Pass --input to skip the TTY-dependent "No input" guard, so the trustchain check is reached
    // regardless of TTY state. The file is never read — the throw precedes the input read.
    const inputFile = join(dir, "plain.txt");
    writeFileSync(inputFile, "payload");

    const r = await runCli(
      [
        "ring",
        "encrypt",
        "--key",
        "x",
        "--input",
        inputFile,
        "--out",
        join(dir, "o.enc"),
        "--output",
        "json",
      ],
      env,
    );
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/not initialized/i);
    // No password prompt: the trustchain check short-circuits before resolveWrappingKey.
    expect(`${r.stdout}${r.stderr}`).not.toMatch(/password/i);
  });
});

describe("ring destroy — corrupt keychain entry with a trustchain (local-wipe recovery)", () => {
  const { env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("local-wipes a corrupt entry instead of aborting, so init can recover", async () => {
    _store.clear();
    const init = await runCli(["ring", "init", "--name", "corrupt-me"], {
      ...env,
      ...MOCK_ENV_DMK,
      WALLET_PASS: "testpw",
    });
    expect(init.exitCode, init.stderr).toBe(0);

    // Corrupt the stored ENC payload to non-hex: the right password still derives a valid wrapping
    // key, but the payload can't decode — so the key can never authenticate the remote teardown.
    for (const [k, v] of _store) _store.set(k, v.replace(/^ENC:[0-9a-f]+/, "ENC:zzzz"));

    // Pre-fix this aborted (exit 1) and stranded the user behind the init guard; now it local-wipes.
    const r = await runCliWithStdin(["ring", "destroy"], { ...env, WALLET_PASS: "testpw" }, [
      "destroy",
    ]);
    expect(r.exitCode, r.stderr).toBe(0);
    expect([..._store.values()]).toHaveLength(0); // corrupt key wiped locally

    const recover = await runCli(
      ["ring", "init", "--name", "recovered", "--unsecure-no-password"],
      {
        ...env,
        ...MOCK_ENV_DMK,
      },
    );
    expect(recover.exitCode, recover.stderr).toBe(0);
  });
});

describe("ring destroy — transient remote failure keeps the local key", () => {
  const { env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("aborts with exit 1 and leaves the keychain key intact", async () => {
    _store.clear();
    const init = await runCli(["ring", "init", "--name", "net", "--unsecure-no-password"], {
      ...env,
      ...MOCK_ENV_DMK,
    });
    expect(init.exitCode, init.stderr).toBe(0);
    const before = [..._store.values()];
    expect(before).toHaveLength(1);

    // Simulate a transient remote failure: destroyApplication throws a non-ejected error.
    useLkrpSdk({
      destroyApplication: async () => {
        throw new Error("network down");
      },
    });

    const r = await runCliWithStdin(["ring", "destroy"], env, ["destroy"]);
    expect(r.exitCode).toBe(1);
    expect([..._store.values()]).toEqual(before); // key kept — no orphaning on a transient failure
  });
});

// Seeds the initialized ring state (session + keychain) without `ring init`, so a test fakes only
// the LKRP SDK method under test.
async function seedInitializedRing(dir: string): Promise<string> {
  const sessionPath = writeSessionIn(dir, {
    accounts: [],
    trustchain: { rootId: "seed-root", applicationPath: "m/0'/17'/0'" },
  });
  await saveMemberKeyIn(dir);
  return sessionPath;
}

async function saveMemberKeyIn(dir: string): Promise<void> {
  // savePrivateKey hashes the account name from the state dir, so pin it to this temp dir (matching
  // the env passed to runCli) before saving.
  const restoreStateHome = pointStateHomeAt(dir);
  try {
    await savePrivateKey("aa".repeat(32), "bb".repeat(33));
  } finally {
    restoreStateHome();
  }
}

describe("ring destroy — ejected member wipes locally", () => {
  const { dir, env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("treats TrustchainEjected as remote-already-gone and wipes the key (exit 0)", async () => {
    _store.clear();
    await seedInitializedRing(dir);
    expect([..._store.values()]).toHaveLength(1);

    // destroyApplication is idempotent on an already-closed stream (returns without throwing), so
    // TrustchainEjected means this member is no longer on the ring (removed by another owner, or the
    // trustchain was destroyed remotely): the remote is gone for us, so destroy should proceed to the
    // local wipe rather than abort.
    useLkrpSdk({
      destroyApplication: async () => {
        throw new TrustchainEjected("not a member of trustchain");
      },
    });

    const r = await runCliWithStdin(["ring", "destroy"], env, ["destroy"]);
    expect(r.exitCode, r.stderr).toBe(0);
    expect([..._store.values()]).toHaveLength(0); // key wiped despite the remote being already gone
    expect(r.stdout).toMatch(/no longer a member/i);
  });
});

describe("ring encrypt/decrypt — closed application stream gives reactivation guidance", () => {
  const { dir, env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  // Asserted at unit level (like the "stray password-protected key" block above): Bunli prints the
  // command Error to the real stderr, which runCli's output capture does not observe.
  it("loadDomainKey rethrows an ejected stream as actionable guidance", async () => {
    _store.clear();
    await seedInitializedRing(dir);

    // The application was deactivated on the ring elsewhere: restoreTrustchain rejects a closed stream.
    useLkrpSdk({
      restoreTrustchain: async () => {
        throw new TrustchainEjected("application stream is closed");
      },
    });

    const restoreStateHome = pointStateHomeAt(dir); // pin the session dir + keychain account to this temp dir
    try {
      await expect(loadDomainKey("mykey")).rejects.toThrow(/deactivated/i);
      await expect(loadDomainKey("mykey")).rejects.toThrow(/ring init/i);
    } finally {
      restoreStateHome();
    }
  });

  it("the encrypt command fails on an ejected stream (but succeeds on an open one)", async () => {
    // Self-contained: seed the ring state here too so the test passes when run in isolation (filtered).
    _store.clear();
    await seedInitializedRing(dir);
    const inputFile = join(dir, "plain.txt");
    writeFileSync(inputFile, "payload");
    const outFile = join(dir, "o.enc");
    const encryptArgs = [
      "ring",
      "encrypt",
      "--key",
      "mykey",
      "--input",
      inputFile,
      "--out",
      outFile,
    ];

    // Positive control: with an open stream, the exact same command succeeds and writes ciphertext.
    // This pins the failure below to the ejection — Bunli prints the command Error to the real stderr
    // (not captured by runCli), so exit code + file side effect are all we can observe at CLI level.
    useLkrpSdk({
      restoreTrustchain: async () => ({
        rootId: "seed-root",
        applicationPath: "m/0'/17'/0'", // matches the seed → no rotation warning
        walletSyncEncryptionKey: "00".repeat(32),
      }),
    });
    const ok = await runCli(encryptArgs, env);
    expect(ok.exitCode, ok.stderr).toBe(0);
    expect(existsSync(outFile)).toBe(true);

    // Now the stream is ejected: the same command must fail and must NOT leave ciphertext behind.
    rmSync(outFile, { force: true });
    useLkrpSdk({
      restoreTrustchain: async () => {
        throw new TrustchainEjected("application stream is closed");
      },
    });
    const r = await runCli(encryptArgs, env);
    expect(r.exitCode).toBe(1);
    expect(existsSync(outFile)).toBe(false); // aborted before writing ciphertext
  });
});

describe("ring destroy — non-destructive deactivation keeps the ring but wipes locally", () => {
  const { dir, env, cleanup } = makeTmpDir();
  afterAll(cleanup);

  it("reports the app was deactivated (kept for other apps), wipes locally, and unblocks re-init", async () => {
    _store.clear();
    await seedInitializedRing(dir);

    // Non-destructive close: destroyApplication closes only the wallet-cli stream (the trustchain is
    // kept for other applications), so trustchainDestroyed is false.
    useLkrpSdk({
      destroyApplication: async () => ({ trustchainDestroyed: false }),
    });
    const r = await runCliWithStdin(["ring", "destroy"], env, ["destroy"]);
    expect(r.exitCode, r.stderr).toBe(0);
    expect([..._store.values()]).toHaveLength(0); // local credentials still wiped
    expect(r.stdout).toMatch(/kept for other apps/i);

    // Reactivation is unblocked: destroy cleared the local trustchain pointer, so the ring is no
    // longer "initialized" and `ring init` (which reopens a closed stream on the next index — covered
    // at the lib level) would run instead of hitting the "already initialized" guard.
    const keys = await runCli(["ring", "keys"], env);
    expect(keys.exitCode).toBe(1); // not initialized → init guard is clear
  });
});

describe("ring destroy — confirmation prompt", () => {
  let dir: string;
  let env: Record<string, string>;

  beforeEach(() => {
    _store.clear();
    ({ dir, env } = makeTmpDir());
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("fails without touching the ring or the remote when stdin is empty", async () => {
    const sessionPath = await seedInitializedRing(dir);
    const sessionBefore = await Bun.file(sessionPath).text();
    const keysBefore = [..._store.values()];
    let remoteCalled = false;
    useLkrpSdk({
      destroyApplication: async () => {
        remoteCalled = true;
        return { trustchainDestroyed: true };
      },
    });

    const r = await runCliWithStdin(["ring", "destroy", "--output", "json"], env, []);
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/no confirmation received/i);
    expect(remoteCalled).toBe(false);
    expect([..._store.values()]).toEqual(keysBefore);
    expect(await Bun.file(sessionPath).text()).toBe(sessionBefore);
  });

  it("warns that agents lose their secrets before asking to confirm", async () => {
    await seedInitializedRing(dir);

    const r = await runCliAtTerminal(["ring", "destroy", "--output", "json"], env, stdin =>
      stdin.write("nope\n"),
    );
    expect(r.transcript).toMatch(/secret granted to your agents[^]*Type "destroy" to confirm/);
    expect(JSON.parse(r.stdout)).toMatchObject({ cancelled: true });
  });

  it("does not mention agent secrets when only a stray local key is left", async () => {
    await saveMemberKeyIn(dir);

    const r = await runCliAtTerminal(["ring", "destroy", "--output", "json"], env, stdin =>
      stdin.write("nope\n"),
    );
    expect(r.transcript).toContain('Type "destroy" to confirm');
    expect(r.transcript).not.toContain("granted to your agents");
  });

  it("fails without wiping a stray local key when stdin is empty", async () => {
    await saveMemberKeyIn(dir);

    const r = await runCliWithStdin(["ring", "destroy", "--output", "json"], env, []);
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/no confirmation received/i);
    expect([..._store.values()]).toHaveLength(1);
  });

  it('accepts "destroy" without a trailing newline', async () => {
    await seedInitializedRing(dir);
    useLkrpSdk({ destroyApplication: async () => ({ trustchainDestroyed: true }) });

    const r = await runCliWithStdinText(["ring", "destroy", "--output", "json"], env, "destroy");
    expect(r.exitCode, r.stdout).toBe(0);
    expect([..._store.values()]).toHaveLength(0);
  });

  it("exits 130 without changing anything on Ctrl-C at a terminal", async () => {
    await seedInitializedRing(dir);

    const r = await runCliAtTerminal(["ring", "destroy", "--output", "json"], env, stdin =>
      stdin.write("\x03"),
    );
    expect(r.exitCode, r.transcript).toBe(130);
    expect(r.stdout).toBe("");
    expect([..._store.values()]).toHaveLength(1);
  });

  it("cancels on Ctrl-D at a terminal", async () => {
    await seedInitializedRing(dir);

    const r = await runCliAtTerminal(["ring", "destroy", "--output", "json"], env, stdin =>
      stdin.write("\x04"),
    );
    expect(r.exitCode, r.transcript).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ cancelled: true });
    expect([..._store.values()]).toHaveLength(1);
  });

  it.each([
    ["stderr is redirected", {}, { stderrIsTTY: false }],
    ["stdin is piped", {}, { stdinIsTTY: false }],
    ["an AI agent runs it", { CLAUDECODE: "1" }, {}],
  ])("fails when stdin ends and %s", async (situation, agentEnv, terminal) => {
    await seedInitializedRing(dir);

    const r = await runCliAtTerminal(
      ["ring", "destroy", "--output", "json"],
      { ...env, ...agentEnv },
      stdin => stdin.end(),
      terminal,
    );
    expect(r.exitCode, `${situation}: ${r.transcript}`).toBe(1);
    expect(r.stdout).toMatch(/no confirmation received/i);
    expect([..._store.values()]).toHaveLength(1);
  });

  it("cancels on a wrong answer", async () => {
    await seedInitializedRing(dir);

    const r = await runCliWithStdin(["ring", "destroy", "--output", "json"], env, ["nope"]);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ cancelled: true });
    expect([..._store.values()]).toHaveLength(1);
  });
});
