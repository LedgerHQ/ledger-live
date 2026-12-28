import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { crypto } from "@ledgerhq/hw-ledger-key-ring-protocol";
import { resetTestSeams } from "../shared/test-seam";
import {
  AgentSecretsFixture,
  apiKeyPayload,
  cloudSyncDocument,
  loginPayload,
  PROFILE_ID,
  SECRET_VALUE,
  sectionPath,
} from "../testing/agent-secrets-fixture";
import { redirectHttpTo } from "../testing/cli-runner";
import { InMemoryKeychain } from "../testing/in-memory-keychain";
import { pointStateHomeAt } from "../testing/state-home";
import {
  _setTestResolveAgentSecrets,
  discoverSections,
  listAgentSecrets,
  readSectionKey,
  resolveAgentSecrets,
  type AgentSecretSelector,
} from "./agent-secrets";
import { _setTestKeychain } from "./keychain-entry";

let fixture: AgentSecretsFixture;

beforeAll(() => _setTestKeychain(new InMemoryKeychain().open));
afterAll(resetTestSeams);
beforeEach(async () => {
  fixture = await AgentSecretsFixture.create();
});
afterEach(() => fixture.cleanup());

describe("discoverSections", () => {
  it("keeps only the open sections the agent is a direct member of", async () => {
    await fixture.grant("1");
    await fixture.addMember(sectionPath("2"), crypto.randomKeypair().publicKey);
    await fixture.grant("3");
    await fixture.close(sectionPath("3"));

    const { granted } = await discoverSections(fixture.tree, "root", fixture.credentials);

    expect(granted.map(({ id, key }) => [id, key.rootId, key.path])).toEqual([
      ["1", "root", sectionPath("1")],
    ]);
  });

  it("matches the agent's public key ignoring case", async () => {
    await fixture.grant("1");
    const credentials = {
      ...fixture.credentials,
      pubkey: fixture.credentials.pubkey.toUpperCase(),
    };

    const { granted } = await discoverSections(fixture.tree, "root", credentials);

    expect(granted).toHaveLength(1);
  });

  it("gives each section a key that round-trips data", async () => {
    await fixture.grant("1");
    const { granted } = await discoverSections(fixture.tree, "root", fixture.credentials);
    const [section] = granted;
    const data = new TextEncoder().encode("data");

    expect(await section.key.decrypt(await section.key.encrypt(data))).toEqual(data);
  });

  it("keeps only the newest generation of a secret", async () => {
    await fixture.addMember("m/0'/17'/0'/1'/9'");
    await fixture.addMember("m/0'/17'/0'/1'/10'");

    const { granted } = await discoverSections(fixture.tree, "root", fixture.credentials);

    expect(granted.map(({ key }) => key.path)).toEqual(["m/0'/17'/0'/1'/10'"]);
  });

  it("finds nothing once the Key Ring above the secrets is closed", async () => {
    await fixture.grant("1");
    await fixture.grantWithoutKey("2");
    await fixture.close("m/0'/17'/0'");

    expect(await discoverSections(fixture.tree, "root", fixture.credentials)).toEqual({
      granted: [],
      brokenIds: [],
    });
  });

  it("finds only the secrets of the newest Key Ring", async () => {
    await fixture.grant("1");
    await fixture.close("m/0'/17'/0'");
    await fixture.addMember("m/0'/17'/1'", crypto.randomKeypair().publicKey);
    await fixture.addMember("m/0'/17'/1'/2'/0'");

    const { granted } = await discoverSections(fixture.tree, "root", fixture.credentials);

    expect(granted.map(({ key }) => key.path)).toEqual(["m/0'/17'/1'/2'/0'"]);
  });

  it("ignores an old generation when the agent is not in the newest one", async () => {
    await fixture.grant("1");
    await fixture.addMember("m/0'/17'/0'/1'/1'", crypto.randomKeypair().publicKey);

    expect(await discoverSections(fixture.tree, "root", fixture.credentials)).toEqual({
      granted: [],
      brokenIds: [],
    });
  });
});

describe("readSectionKey", () => {
  it("reads the key of a granted section", async () => {
    await fixture.grant("1");

    const key = await readSectionKey(fixture.tree, sectionPath("1"), fixture.credentials);

    expect(key).toHaveLength(32);
  });

  it.each([
    ["another agent's section", sectionPath("2")],
    ["the stream above the sections", "m/0'/17'/0'"],
  ])("fails for %s", async (_name, path) => {
    await fixture.grant("1");
    await fixture.addMember(sectionPath("2"), crypto.randomKeypair().publicKey);

    await expect(readSectionKey(fixture.tree, path, fixture.credentials)).rejects.toThrow(
      /Cannot find key/,
    );
  });
});

describe("reading secrets", () => {
  let restoreStateHome: () => void;

  beforeEach(async () => {
    restoreStateHome = pointStateHomeAt(fixture.env.XDG_STATE_HOME);
    await redirectHttpTo(fixture.port);
  });
  afterEach(async () => {
    await redirectHttpTo(null);
    restoreStateHome();
  });

  it("keeps an unreadable Ledger Sync document out of the whole error chain", async () => {
    await fixture.grant("1");
    const payload = await fixture.ledgerSyncDocument(SECRET_VALUE);
    fixture.intercept = url =>
      url.pathname.endsWith("/live") ? cloudSyncDocument(payload) : undefined;
    process.env.WALLET_CLI_AGENT_SECRETS_STORAGE = "app16-collocated";
    let error: unknown;
    try {
      error = await listAgentSecrets(PROFILE_ID).catch((e: unknown) => e);
    } finally {
      delete process.env.WALLET_CLI_AGENT_SECRETS_STORAGE;
    }

    expect(error).toBeInstanceOf(Error);
    expect(Bun.inspect(error)).toContain("could not be read");
    expect(Bun.inspect(error)).not.toContain(SECRET_VALUE);
    expect((error as Error).cause).toBeUndefined();
  });

  const failure = (selector: AgentSecretSelector, profileId = PROFILE_ID) =>
    expect(resolveAgentSecrets(profileId, [selector])).rejects;

  it("explains why a secret cannot be used", async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    await fixture.grant("2", loginPayload("2", "GitHub"));
    await fixture.grant("3", loginPayload("3", "Note", { type: "note" }));
    await failure({ name: "github" }).toThrow(/named "github"\.$/);

    await fixture.grant("4");
    await fixture.grant("5", loginPayload("5", ""));

    await failure({ name: "GitHub" }).toThrow(/ids: 1, 2/);
    await failure({ name: "Note" }).toThrow(/type "note"/);
    await failure({ name: "github" }).toThrow(/named "github".*ids: 4, 5/);
    await failure({ id: "4" }).toThrow("Secret 4 is missing");
    await failure({ id: "5" }).toThrow("Secret 5 is unreadable");
    await failure({ name: "GitHub" }, "nobody").toThrow(/named "nobody"/);
  });

  it("strips control characters from an unsupported type", async () => {
    await fixture.grant("1", loginPayload("1", "Card", { type: "ca\u001b[2Jrd" }));

    await failure({ name: "Card" }).toThrow('type "ca[2Jrd"');
  });

  it("resolves the password or value bytes of each selected secret, in order, from one load", async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    const expiringKey = { value: "v2", expiresOn: "2027-03-31" };
    await fixture.grant("2", apiKeyPayload("2", "Stripe", { data: expiringKey }));

    const values = await resolveAgentSecrets(PROFILE_ID, [{ name: "Stripe" }, { id: "1" }]);

    expect(values).toEqual([
      { value: new TextEncoder().encode("v2"), expiresOn: "2027-03-31" },
      { value: new TextEncoder().encode(SECRET_VALUE) },
    ]);
    expect(fixture.requests.map(url => url.pathname)).toEqual([
      "/v1/challenge",
      "/v1/authenticate",
      "/v1/trustchain/agent-root",
      "/atomic/v1/agent-secrets",
      "/atomic/v1/agent-secrets",
    ]);
  });

  it("fetches only the secrets selected by id", async () => {
    for (const id of ["1", "2", "3"]) await fixture.grant(id, loginPayload(id, `Login ${id}`));

    await resolveAgentSecrets(PROFILE_ID, [{ id: "3" }, { id: "1" }]);

    const paths = fixture.requests.flatMap(url => url.searchParams.get("path") ?? []);
    expect(paths.toSorted()).toEqual([sectionPath("1"), sectionPath("3")]);
  });

  it("encodes no value when a later selector fails", async () => {
    await fixture.grant("1", loginPayload("1", "GitHub"));
    const encode = spyOn(TextEncoder.prototype, "encode");
    try {
      await expect(
        resolveAgentSecrets(PROFILE_ID, [{ name: "GitHub" }, { name: "missing" }]),
      ).rejects.toThrow(/named "missing"/);
      expect(encode).not.toHaveBeenCalledWith(SECRET_VALUE);
    } finally {
      encode.mockRestore();
    }
  });

  it("lets a test replace the resolver", async () => {
    _setTestResolveAgentSecrets(async (profileId, selectors) =>
      selectors.map(selector => ({
        value: new TextEncoder().encode(`${profileId}/${JSON.stringify(selector)}`),
      })),
    );
    try {
      expect(await resolveAgentSecrets("p", [{ name: "n" }])).toEqual([
        { value: new TextEncoder().encode('p/{"name":"n"}') },
      ]);
    } finally {
      _setTestResolveAgentSecrets(null);
    }
  });
});
