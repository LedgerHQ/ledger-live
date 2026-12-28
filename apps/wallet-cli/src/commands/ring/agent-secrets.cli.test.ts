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
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { crypto } from "@ledgerhq/hw-ledger-key-ring-protocol";
import * as analytics from "@shared/analytics";
import { _setTestKeychain } from "../../key-ring/keychain-entry";
import { resetTestSeams } from "../../shared/test-seam";
import {
  AgentSecretsFixture,
  apiKeyPayload,
  cloudSyncDocument,
  ENROLLED_APP16_PATH,
  loginPayload,
  PROFILE_ID,
  SECRET_VALUE,
  sectionPath,
} from "../../testing/agent-secrets-fixture";
import { runCli } from "../../testing/cli-runner";
import { InMemoryKeychain } from "../../testing/in-memory-keychain";

const COLLOCATED = { WALLET_CLI_AGENT_SECRETS_STORAGE: "app16-collocated" };

let fixture: AgentSecretsFixture;
let sessionBefore: string;
let trackSpy: Mock<typeof analytics.track>;

type RingResult = { exitCode: number; stdout: string; stderr: string; rawStdout: string };

/** Also captures what `ring get` and bunli's errors write past `runCli`, to the process streams. */
async function ring(args: string[], env: Record<string, string> = {}): Promise<RingResult> {
  const rawStdout: Buffer[] = [];
  const rawStderr: Buffer[] = [];
  const capture = (chunks: Buffer[]) =>
    ((chunk: string | Uint8Array) => {
      chunks.push(Buffer.from(chunk as Uint8Array));
      return true;
    }) as typeof process.stdout.write;
  const stdoutWrite = process.stdout.write;
  const stderrWrite = process.stderr.write;
  process.stdout.write = capture(rawStdout);
  process.stderr.write = capture(rawStderr);
  let result;
  try {
    result = await runCli(["ring", ...args], { ...fixture.env, ...env });
  } finally {
    process.stdout.write = stdoutWrite;
    process.stderr.write = stderrWrite;
  }
  result.stderr += Buffer.concat(rawStderr).toString("utf8").replaceAll('\\"', '"');
  const tracked = JSON.stringify(trackSpy.mock.calls);
  const visible = [result.stdout, result.stderr, tracked].join("\n");
  expect(visible).not.toContain(SECRET_VALUE);
  expect(visible).not.toContain(fixture.credentials.privatekey);
  expect(fixture.session).toBe(sessionBefore);
  return { ...result, rawStdout: Buffer.concat(rawStdout).toString("utf8") };
}

const list = (env?: Record<string, string>) => ring(["secrets", "--profile", PROFILE_ID], env);
const get = (...args: string[]) => ring(["get", "--profile", PROFILE_ID, ...args]);
const getToStdout = (...args: string[]) => get(...args, "--stdout");

async function listJson(env?: Record<string, string>) {
  const result = await ring(["secrets", "--profile", PROFILE_ID, "--output", "json"], env);
  expect(result.exitCode, result.stdout).toBe(0);
  return JSON.parse(result.stdout).secrets;
}

function writeProfile(patch: object): void {
  fixture.writeProfile(patch);
  sessionBefore = fixture.session;
}

const answerSecretsWith = (response: () => Response) => {
  fixture.intercept = url => (url.pathname.endsWith("/agent-secrets") ? response() : undefined);
};

const expiringKey = (id: string, expiresOn: string) =>
  apiKeyPayload(id, "Expiring", { data: { value: SECRET_VALUE, expiresOn } });

beforeAll(() => _setTestKeychain(new InMemoryKeychain().open));
afterAll(resetTestSeams);
beforeEach(async () => {
  trackSpy = spyOn(analytics, "track").mockImplementation(() => Promise.resolve());
  fixture = await AgentSecretsFixture.create();
  sessionBefore = fixture.session;
});
afterEach(() => {
  trackSpy.mockRestore();
  fixture.cleanup();
});

describe("ring secrets", () => {
  it("lists id, name, type and username or key name", async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    await fixture.grant("2", apiKeyPayload("2", "Stripe"));

    const { stdout, exitCode } = await list();

    expect(exitCode).toBe(0);
    expect(stdout).toMatch(/^1 +GitHub +login +alice$/m);
    expect(stdout).toMatch(/^2 +Stripe +api_key +ci-key$/m);
    expect(await listJson()).toEqual([
      { id: "1", status: "available", type: "login", name: "GitHub", username: "alice" },
      { id: "2", status: "available", type: "api_key", name: "Stripe", key_name: "ci-key" },
    ]);
  });

  it("lists and reads an api key saved without a key name", async () => {
    await fixture.grant("1", apiKeyPayload("1", "Stripe", { data: { value: SECRET_VALUE } }));

    expect((await list()).stdout).toMatch(/^1 +Stripe +api_key$/m);
    expect(await listJson()).toEqual([
      { id: "1", status: "available", type: "api_key", name: "Stripe" },
    ]);
    expect((await getToStdout("--secret", "Stripe")).rawStdout).toBe(SECRET_VALUE);
  });

  it("shows when an api key expires", async () => {
    await fixture.grant("1", expiringKey("1", "2027-03-31"));

    expect((await list()).stdout).toMatch(/^1 +Expiring +api_key +2027-03-31$/m);
    expect(await listJson()).toEqual([
      { id: "1", status: "available", type: "api_key", name: "Expiring", expires_on: "2027-03-31" },
    ]);
  });

  it.each(["2027-02-30", "tomorrow"])(
    "keeps an api key readable without its invalid expiry date %s",
    async expiresOn => {
      await fixture.grant("1", expiringKey("1", expiresOn));

      expect(await listJson()).toEqual([
        { id: "1", status: "available", type: "api_key", name: "Expiring" },
      ]);
      expect((await getToStdout("--secret", "Expiring")).rawStdout).toBe(SECRET_VALUE);
    },
  );

  it("accepts an empty username", async () => {
    await fixture.grant(
      "1",
      loginPayload("1", "GitHub", { data: { username: "", password: SECRET_VALUE } }),
    );

    expect(await listJson()).toMatchObject([{ status: "available", username: "" }]);
  });

  it("strips control characters from a name in human output", async () => {
    await fixture.grant("1", loginPayload("1", "Git\u001b[2JHub"));

    expect((await list()).stdout).toContain("Git[2JHub");
  });

  it("prints an empty list when nothing is granted", async () => {
    const { stdout, exitCode } = await list();

    expect(exitCode).toBe(0);
    expect(stdout).toBe("No secrets granted to this agent.");
    expect(await listJson()).toEqual([]);
  });

  it("asks the Cloud Sync backend for each section by path and Trustchain id", async () => {
    await fixture.grant("7", loginPayload("7", "GitHub"));

    await list();

    const reads = fixture.requests.filter(url => url.pathname === "/atomic/v1/agent-secrets");
    expect(reads.map(url => Object.fromEntries(url.searchParams))).toEqual([
      { path: "m/0'/17'/0'/7'/0'", id: "agent-root" },
    ]);
  });

  it("tracks only counts", async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    await fixture.grant("2");

    await list();

    expect(trackSpy.mock.calls.filter(([event]) => event === "ring_secrets_listed")).toEqual([
      ["ring_secrets_listed", { page: "Ring - Secrets", secretsCount: 2, unavailableCount: 1 }],
    ]);
  });
});

describe("ring get", () => {
  beforeEach(async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    await fixture.grant("2", apiKeyPayload("2", "Stripe"));
  });

  it.each([
    ["a login's password by name", ["--secret", "GitHub"]],
    ["an api key's value by name", ["--secret", "Stripe"]],
    ["a value by id", ["--id", "2"]],
  ])("writes exactly %s to stdout", async (_name, args) => {
    const { rawStdout, stdout, exitCode } = await getToStdout(...args);

    expect(exitCode).toBe(0);
    expect(rawStdout).toBe(SECRET_VALUE);
    expect(stdout).toBe("");
  });

  it("writes to a file and keeps the value out of the output", async () => {
    const dest = join(fixture.env.XDG_STATE_HOME, "secret.txt");

    const human = await get("--secret", "GitHub", "--out", dest);
    const json = await get("--secret", "GitHub", "--out", dest, "--output", "json");

    expect(readFileSync(dest, "utf8")).toBe(SECRET_VALUE);
    expect(human.stdout).toContain(dest);
    expect(JSON.parse(json.stdout)).toMatchObject({ command: "ring get", output: dest });
    expect(human.rawStdout + json.rawStdout).toBe("");
  });

  it("says when an api key expires, outside the value", async () => {
    await fixture.grant("3", expiringKey("3", "2027-03-31"));
    const dest = join(fixture.env.XDG_STATE_HOME, "secret.txt");

    const raw = await getToStdout("--id", "3");
    const file = await get("--id", "3", "--out", dest);
    const json = await get("--id", "3", "--out", dest, "--output", "json");

    expect(raw.rawStdout).toBe(SECRET_VALUE);
    expect(raw.stderr).toContain("Expires on 2027-03-31");
    expect(file.stdout).toContain("(expires on 2027-03-31)");
    expect(JSON.parse(json.stdout)).toMatchObject({ output: dest, expires_on: "2027-03-31" });
  });

  it.skipIf(process.platform === "win32")("creates the file with 0600 permissions", async () => {
    const dest = join(fixture.env.XDG_STATE_HOME, "secret.txt");

    await get("--secret", "GitHub", "--out", dest);

    expect(statSync(dest).mode & 0o777).toBe(0o600);
  });

  it.each([
    ["neither --secret nor --id", [], /exactly one of --secret/],
    ["both --secret and --id", ["--secret", "GitHub", "--id", "1"], /exactly one of --secret/],
    ["json without --out", ["--id", "1", "--stdout", "--output", "json"], /requires --out/],
    ["neither --out nor --stdout", ["--id", "1"], /exactly one of --out/],
    ["both --out and --stdout", ["--id", "1", "--out", "x", "--stdout"], /exactly one of --out/],
    ["--out without a file", ["--id", "1", "--out"], /exactly one of --out/],
    ["-o without a file", ["--id", "1", "-o"], /exactly one of --out/],
    ["a misspelled --out", ["--id", "1", "--file", "x"], /exactly one of --out/],
  ])("refuses %s before any request", async (_name, args, message) => {
    const { exitCode, stdout, stderr, rawStdout } = await get(...args);

    expect(exitCode).toBe(1);
    expect(stdout + stderr).toMatch(message);
    expect(rawStdout).toBe("");
    expect(fixture.requests).toEqual([]);
  });

  it("refuses an ambiguous name, lists the ids and reads the right one by id", async () => {
    await fixture.grant(
      "3",
      loginPayload("3", "GitHub", { data: { username: "bob", password: "other" } }),
    );

    const ambiguous = await getToStdout("--secret", "GitHub");

    expect(ambiguous.exitCode).toBe(1);
    expect(ambiguous.stderr).toContain("ids: 1, 3");
    expect((await getToStdout("--id", "3")).rawStdout).toBe("other");
  });

  it("matches the name exactly", async () => {
    const { exitCode, stderr } = await getToStdout("--secret", "github");

    expect(exitCode).toBe(1);
    expect(stderr).toContain('No granted secret is named "github".');
    expect(stderr).not.toContain("unreadable");
  });

  it("says when an unknown name could belong to an unavailable secret", async () => {
    await fixture.grant("3");
    await fixture.grant("4", loginPayload("4", ""));

    expect((await getToStdout("--secret", "GitLab")).stderr).toMatch(
      /missing or unreadable \(ids: 3, 4\)/,
    );
  });

  it("reads a secret by id without fetching the others", async () => {
    fixture.intercept = url =>
      url.searchParams.get("path") === sectionPath("2")
        ? new Response("broken", { status: 500 })
        : undefined;

    expect((await getToStdout("--id", "1")).rawStdout).toBe(SECRET_VALUE);
    expect((await getToStdout("--secret", "GitHub")).stderr).toContain("broken");
  });

  it("fails for an unknown id", async () => {
    const { exitCode, stderr } = await getToStdout("--id", "9");

    expect(exitCode).toBe(1);
    expect(stderr).toContain('No granted secret has the id "9".');
  });

  it("tracks only how the secret was selected and where it went", async () => {
    await getToStdout("--id", "1");

    expect(trackSpy.mock.calls.filter(([event]) => event === "ring_secret_read")).toEqual([
      ["ring_secret_read", { page: "Ring - Get", selectedBy: "id", outputDest: "stdout" }],
    ]);
  });
});

describe("unavailable secrets", () => {
  const unreadable: [string, (id: string) => Promise<void> | void][] = [
    ["a blob that is not encrypted", id => fixture.storeRaw(id, "AAAA")],
    ["an empty blob", id => fixture.storeRaw(id, "")],
    ["plaintext that is not JSON", id => fixture.storeText(id, SECRET_VALUE)],
    ["the id of another secret", id => store(id, loginPayload("99", "x"))],
    ["an empty password", id => store(id, withData({ username: "a", password: "" }))],
    ["no password", id => store(id, withData({ username: SECRET_VALUE }))],
    ["an empty name", id => store(id, loginPayload(id, ""))],
    ["another schema version", id => store(id, loginPayload(id, "x", { schemaVersion: 2 }))],
    ["an empty api key value", id => store(id, emptyApiKey(id))],
  ];
  const store = (id: string, payload: object) => fixture.storeText(id, JSON.stringify(payload));
  const withData = (data: object) => loginPayload("2", "x", { data });
  const emptyApiKey = (id: string) => apiKeyPayload(id, "x", { data: { keyName: "k", value: "" } });

  it.each(unreadable)("marks %s as unreadable and still lists the rest", async (_name, corrupt) => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    await fixture.grant("2");
    await corrupt("2");

    expect(await listJson()).toMatchObject([
      { id: "1", status: "available" },
      { id: "2", status: "unreadable" },
    ]);
    const { exitCode, stderr } = await getToStdout("--id", "2");
    expect(exitCode).toBe(1);
    expect(stderr).toContain("Secret 2 is unreadable");
  });

  it("marks a section without a blob as missing and still lists the rest", async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    await fixture.grant("2");

    const { stdout, exitCode } = await list();

    expect(exitCode).toBe(0);
    expect(stdout).toMatch(/^1 +GitHub/m);
    expect(stdout).toMatch(/^2 +\(missing\)$/m);
    expect((await getToStdout("--id", "2")).stderr).toContain("Secret 2 is missing");
  });

  it.each<[string, () => Promise<void> | void]>([
    ["without a key for the agent", () => fixture.grantWithoutKey("2")],
    [
      "with a bad signature",
      async () => {
        await fixture.grant("2");
        fixture.corruptSignature(sectionPath("2"));
      },
    ],
  ])("marks a section %s as unreadable and still reads the rest", async (_name, breakSection) => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    await breakSection();

    expect(await listJson()).toMatchObject([
      { id: "1", status: "available" },
      { id: "2", status: "unreadable" },
    ]);
    expect((await getToStdout("--id", "1")).rawStdout).toBe(SECRET_VALUE);
    expect((await getToStdout("--id", "2")).stderr).toContain("Secret 2 is unreadable");
  });

  it("does not list a corrupt section that was granted to another agent", async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    await fixture.addMember(sectionPath("2"), crypto.randomKeypair().publicKey);
    fixture.corruptSignature(sectionPath("2"));

    expect(await listJson()).toMatchObject([{ id: "1", status: "available" }]);
    expect((await getToStdout("--id", "2")).stderr).toContain('No granted secret has the id "2"');
  });

  it("is not affected by a broken stream outside the secrets", async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    fixture.corruptSignature(ENROLLED_APP16_PATH);

    expect(await listJson()).toMatchObject([{ id: "1", status: "available" }]);
  });

  it("lists an unknown type but refuses to read it", async () => {
    await fixture.grant("1", loginPayload("1", "Card", { type: "card", data: SECRET_VALUE }));

    expect(await listJson()).toEqual([
      { id: "1", status: "available", type: "card", name: "Card" },
    ]);
    const { exitCode, stderr } = await getToStdout("--secret", "Card");
    expect(exitCode).toBe(1);
    expect(stderr).toContain('unsupported type "card"');
  });
});

describe("storage selection", () => {
  beforeEach(() => fixture.grant("1", loginPayload("1", "GitHub")));

  const readDatatypes = () =>
    fixture.requests.flatMap(({ pathname }) => pathname.match(/^\/atomic\/v1\/(.*)$/)?.[1] ?? []);

  it("reads the section's own document by default", async () => {
    expect(await listJson()).toMatchObject([{ name: "GitHub" }]);
    expect(readDatatypes()).toEqual(["agent-secrets"]);
  });

  it("reads the Ledger Sync document with app16-collocated", async () => {
    await fixture.grant("2");

    expect(await listJson(COLLOCATED)).toMatchObject([
      { id: "1", name: "GitHub" },
      { id: "2", status: "missing" },
    ]);
    expect(readDatatypes()).toEqual(["live"]);
  });

  it("follows a Ledger Sync key rotated since enrollment", async () => {
    await fixture.rotateLedgerSyncKey();

    expect(await listJson(COLLOCATED)).toMatchObject([{ id: "1", name: "GitHub" }]);
    expect(await listJson()).toMatchObject([{ id: "1", name: "GitHub" }]);
  });

  it.each(["", "app18"])("refuses the storage %j before any request", async storage => {
    const { exitCode, stderr } = await list({ WALLET_CLI_AGENT_SECRETS_STORAGE: storage });

    expect(exitCode).toBe(1);
    expect(stderr).toContain("expected app17 or app16-collocated");
    expect(fixture.requests).toEqual([]);
  });

  it("needs Ledger Sync account access only for app16-collocated", async () => {
    writeProfile({ accountAccess: undefined });

    const { exitCode, stderr } = await list(COLLOCATED);

    expect(exitCode).toBe(1);
    expect(stderr).toContain("enrolled without Ledger Sync account access");
    expect(await listJson()).toMatchObject([{ name: "GitHub" }]);
  });

  it("says when only the Ledger Sync access was lost", async () => {
    await fixture.close(ENROLLED_APP16_PATH);

    const { exitCode, stderr } = await list(COLLOCATED);

    expect(exitCode).toBe(1);
    expect(stderr).toContain("no longer has Ledger Sync access");
    expect(stderr).not.toContain("it was removed");
    expect(await listJson()).toMatchObject([{ name: "GitHub" }]);
  });

  it("fails for an empty Ledger Sync document", async () => {
    fixture.intercept = url => (url.pathname.endsWith("/live") ? cloudSyncDocument("") : undefined);

    const { exitCode, stderr } = await list(COLLOCATED);

    expect(exitCode).toBe(1);
    expect(stderr).toContain("could not be read");
  });

  it("reports every secret as missing when the Ledger Sync document has none", async () => {
    const empty = await fixture.ledgerSyncDocument(JSON.stringify({ accounts: [] }));
    for (const payload of [empty, undefined]) {
      fixture.intercept = url =>
        url.pathname.endsWith("/live") ? cloudSyncDocument(payload) : undefined;

      expect(await listJson(COLLOCATED)).toEqual([{ id: "1", status: "missing" }]);
    }
  });

  it("marks a malformed entry of the Ledger Sync document as unreadable", async () => {
    const blobs = { [sectionPath("1")]: { version: 1 } };
    const payload = await fixture.ledgerSyncDocument(
      JSON.stringify({ agentSecretsDev: { schemaVersion: 1, blobs } }),
    );
    fixture.intercept = url =>
      url.pathname.endsWith("/live") ? cloudSyncDocument(payload) : undefined;

    expect(await listJson(COLLOCATED)).toEqual([{ id: "1", status: "unreadable" }]);
  });

  it("fails without quoting a Ledger Sync document it cannot read", async () => {
    const payload = await fixture.ledgerSyncDocument(SECRET_VALUE);
    fixture.intercept = url =>
      url.pathname.endsWith("/live") ? cloudSyncDocument(payload) : undefined;

    const { exitCode, stderr } = await list(COLLOCATED);

    expect(exitCode).toBe(1);
    expect(stderr).toContain("could not be read");
  });
});

describe("failures", () => {
  beforeEach(() => fixture.grant("1", loginPayload("1", "GitHub")));

  it("says agent secrets are not available when the backend has no such datatype", async () => {
    const message =
      "Invalid value for: path parameter datatype (expected value to be one of (live), but got: " +
      '"agent-secrets")';
    answerSecretsWith(() =>
      Response.json({ message, status: 400, type: "BAD_REQUEST" }, { status: 400 }),
    );

    for (const { exitCode, stderr } of [await list(), await getToStdout("--secret", "GitHub")]) {
      expect(exitCode).toBe(1);
      expect(stderr).toContain("Agent secrets are not available yet.");
    }
  });

  it.each([
    ["another 400", 400],
    ["a 404", 404],
    ["a 503", 503],
  ])("reports %s as a backend failure", async (_name, status) => {
    answerSecretsWith(() => new Response("backend says no", { status }));

    const { exitCode, stdout, stderr } = await list();

    expect(exitCode).toBe(1);
    expect(stderr).toContain("backend says no");
    expect(stdout + stderr).not.toMatch(/not available yet|missing/);
  });

  it.each(["JWT contains no permission", "path does not match"])(
    "explains the refusal %j",
    async message => {
      answerSecretsWith(() => Response.json({ message }, { status: 403 }));

      const { exitCode, stderr } = await list();

      expect(exitCode).toBe(1);
      expect(stderr).toContain('The backend refused agent "bot" access to its secrets');
    },
  );

  it("fails when Cloud Sync answers without a document", async () => {
    answerSecretsWith(() => Response.json({ status: "up-to-date" }));

    const { exitCode, stderr } = await list();

    expect(exitCode).toBe(1);
    expect(stderr).toContain("answered without the requested document");
  });

  it("fails for an unknown profile", async () => {
    const { exitCode, stderr } = await ring(["secrets", "--profile", "nobody"]);

    expect(exitCode).toBe(1);
    expect(stderr).toContain('No Agent Intent profile named "nobody"');
  });

  it("fails for a profile that is not enrolled", async () => {
    writeProfile({ trustchainId: undefined });

    const { exitCode, stderr } = await list();

    expect(exitCode).toBe(1);
    expect(stderr).toContain("is not enrolled yet");
  });

  it("fails for an agent removed from the Ledger Key Ring", async () => {
    fixture.intercept = url =>
      url.pathname === "/v1/authenticate"
        ? Response.json({ message: "Not a member of trustchain" }, { status: 403 })
        : undefined;

    const { exitCode, stderr } = await list();

    expect(exitCode).toBe(1);
    expect(stderr).toContain("it was removed");
  });

  it.each([
    ["Trustchain", "/v1/challenge"],
    ["Cloud Sync", "/atomic/v1/agent-secrets"],
  ])("fails when the %s backend is unreachable, and writes no file", async (_name, pathname) => {
    const closedPort = "http://localhost:1/";
    fixture.intercept = url =>
      url.pathname === pathname ? Response.redirect(closedPort) : undefined;
    const dest = join(fixture.env.XDG_STATE_HOME, "secret.txt");

    const { exitCode, stderr } = await get("--secret", "GitHub", "--out", dest);

    expect(exitCode).toBe(1);
    expect(stderr).toMatch(/connect|ECONNREFUSED|network/i);
    expect(stderr).not.toMatch(/missing|was removed|not available yet/);
    expect(existsSync(dest)).toBe(false);
  });
});
