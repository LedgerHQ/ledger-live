import "../live-common-setup";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { Session } from "../session/session-store";
import type {
  MemberCredentials,
  Trustchain,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import type { CloudSyncAuth, JWT } from "@shared/cloud-sync";
import type { EncryptionKey } from "@shared/key-store";
import {
  importSupport,
  ledgerSyncSupport,
  mergeSyncedAccounts,
  pullSyncedAccounts,
  supportFingerprint,
  type CreateCloudSyncSdk,
} from "./cloud-sync-accounts";
import { walletCliLoaders } from "../coin-module-loaders";
import { NetworkIdSchema, parseV1 } from "../shared/accountDescriptor";
import { XPUB, ETH_ADDR, SOL_ADDR } from "../shared/accountDescriptor/test-fixtures";

const BTC_RAW = {
  id: `js:2:bitcoin:${XPUB}:native_segwit`,
  currencyId: "bitcoin",
  freshAddress: "bc1qexample",
  seedIdentifier: XPUB,
  derivationMode: "native_segwit",
  index: 0,
};

const ETH_RAW = {
  id: `js:2:ethereum:${ETH_ADDR}:ethM`,
  currencyId: "ethereum",
  freshAddress: ETH_ADDR,
  seedIdentifier: ETH_ADDR,
  derivationMode: "ethM",
  index: 0,
};

// Not a currencyId known to the crypto-currency registry at all — toV1() throws
// UnknownNetworkError, which mergeSyncedAccounts must classify as "skipped".
const UNSUPPORTED_RAW = {
  id: "js:2:not-a-real-currency:xExample:default",
  currencyId: "not-a-real-currency",
  freshAddress: "xExample",
  seedIdentifier: "xExample",
  derivationMode: "default",
  index: 0,
};

// A real, known currencyId (verified against @domain/entity-currency-crypto: resolves with
// family "polkadot") whose family wallet-cli simply has no transaction-family support for.
// Distinct from UNSUPPORTED_RAW above: this one *would* convert to a valid AccountDescriptorV1
// (toV1 would not throw), so it must be caught by the family allowlist before ever reaching toV1().
const UNSUPPORTED_FAMILY_RAW = {
  id: "js:2:polkadot:5FHneW46xGXgs5mUiveU4sbTyGBzmstUspZC92UhjJM694ty:polkadotbip44",
  currencyId: "polkadot",
  freshAddress: "5FHneW46xGXgs5mUiveU4sbTyGBzmstUspZC92UhjJM694ty",
  seedIdentifier: "5FHneW46xGXgs5mUiveU4sbTyGBzmstUspZC92UhjJM694ty",
  derivationMode: "polkadotbip44",
  index: 0,
};

// A known currency of a supported family (evm) on a network wallet-cli does not support: it
// converts to V1, but toV0() rejects the network, which must be classified as "skipped".
const UNSUPPORTED_NETWORK_RAW = {
  id: `js:2:base:${ETH_ADDR}:`,
  currencyId: "base",
  freshAddress: ETH_ADDR,
  seedIdentifier: ETH_ADDR,
  derivationMode: "",
  index: 0,
};

// Fails accountDescriptorSchema itself (missing required fields) — must be isolated as "invalid"
// without affecting any other entry in the same import.
const MALFORMED_RAW = { id: "not-a-real-descriptor" };

// Passes accountDescriptorSchema (seedIdentifier has no .min(1) there) but produces a structurally
// invalid V1 descriptor (empty `address`) once toV1() copies it verbatim — real data seen from a
// live Ledger Sync pull. Must be isolated as "invalid", never silently written into the session.
const EMPTY_ADDRESS_RAW = {
  id: "js:2:ethereum::ethM",
  currencyId: "ethereum",
  freshAddress: "",
  seedIdentifier: "",
  derivationMode: "ethM",
  index: 0,
};

describe("mergeSyncedAccounts", () => {
  it("imports a new, supported account and adds it to the session", () => {
    const session = Session.from([]);
    const report = mergeSyncedAccounts(session, [ETH_RAW]);

    expect(report.imported).toEqual([
      expect.objectContaining({ status: "imported", network: "ethereum" }),
    ]);
    expect(report.unchanged).toEqual([]);
    expect(report.skipped).toEqual([]);
    expect(report.invalid).toEqual([]);
    expect(session.accounts).toHaveLength(1);
  });

  it("is idempotent on repeat import: no duplicate, no relabel, reported as unchanged", () => {
    const session = Session.from([]);
    const first = mergeSyncedAccounts(session, [ETH_RAW]);
    const firstLabel = first.imported[0]?.label;

    const second = mergeSyncedAccounts(session, [ETH_RAW]);

    expect(session.accounts).toHaveLength(1);
    expect(second.imported).toEqual([]);
    expect(second.unchanged).toEqual([
      expect.objectContaining({ status: "unchanged", label: firstLabel }),
    ]);
  });

  it("is additive: importing a second account never removes the first", () => {
    const session = Session.from([]);
    mergeSyncedAccounts(session, [ETH_RAW]);
    mergeSyncedAccounts(session, [BTC_RAW]);

    expect(session.accounts).toHaveLength(2);
  });

  it("reports an unresolvable currencyId as skipped, not invalid, without dropping other entries", () => {
    const session = Session.from([]);
    const report = mergeSyncedAccounts(session, [UNSUPPORTED_RAW, ETH_RAW]);

    expect(report.skipped).toEqual([
      expect.objectContaining({ status: "skipped", id: UNSUPPORTED_RAW.id }),
    ]);
    expect(report.invalid).toEqual([]);
    expect(report.imported).toEqual([expect.objectContaining({ status: "imported" })]);
    expect(session.accounts).toHaveLength(1);
  });

  it("reports an empty currencyId as skipped, not invalid", () => {
    const session = Session.from([]);
    const empty = {
      ...BTC_RAW,
      id: `js:2::${XPUB}:native_segwit`,
      currencyId: "",
    };
    const report = mergeSyncedAccounts(session, [empty, ETH_RAW]);

    expect(report.skipped).toEqual([
      expect.objectContaining({ status: "skipped", id: empty.id, reason: 'Unknown network ""' }),
    ]);
    expect(report.invalid).toEqual([]);
    expect(session.accounts).toHaveLength(1);
  });

  it("reports a resolvable but wallet-cli-unsupported currency family as skipped, before toV1()", () => {
    const session = Session.from([]);
    const report = mergeSyncedAccounts(session, [UNSUPPORTED_FAMILY_RAW, ETH_RAW]);

    expect(report.skipped).toEqual([
      expect.objectContaining({ status: "skipped", id: UNSUPPORTED_FAMILY_RAW.id }),
    ]);
    expect(report.skipped[0]?.reason).toContain("polkadot");
    expect(report.invalid).toEqual([]);
    expect(report.imported).toEqual([expect.objectContaining({ status: "imported" })]);
    expect(session.accounts).toHaveLength(1);
  });

  it("reports a supported family on an unsupported network as skipped, not invalid", () => {
    const session = Session.from([]);
    const report = mergeSyncedAccounts(session, [UNSUPPORTED_NETWORK_RAW, ETH_RAW]);

    expect(report.skipped).toEqual([
      expect.objectContaining({ status: "skipped", id: UNSUPPORTED_NETWORK_RAW.id }),
    ]);
    expect(report.skipped[0]?.reason).toContain('Network "base" is not supported by wallet-cli');
    expect(report.invalid).toEqual([]);
    expect(report.imported).toEqual([expect.objectContaining({ status: "imported" })]);
    expect(session.accounts).toHaveLength(1);
  });

  it("isolates a schema-invalid entry without discarding valid entries in the same import", () => {
    const session = Session.from([]);
    const report = mergeSyncedAccounts(session, [MALFORMED_RAW, ETH_RAW, BTC_RAW]);

    expect(report.invalid).toEqual([
      expect.objectContaining({ status: "invalid", id: "not-a-real-descriptor" }),
    ]);
    expect(report.imported).toHaveLength(2);
    expect(session.accounts).toHaveLength(2);
  });

  it("isolates a toV1() output that fails the V1 schema (empty address) as invalid, never persisting it", () => {
    const session = Session.from([]);
    const report = mergeSyncedAccounts(session, [EMPTY_ADDRESS_RAW, ETH_RAW]);

    expect(report.invalid).toEqual([
      expect.objectContaining({ status: "invalid", id: EMPTY_ADDRESS_RAW.id }),
    ]);
    expect(report.imported).toEqual([expect.objectContaining({ status: "imported" })]);
    expect(session.accounts).toHaveLength(1);
    // The one persisted entry must round-trip through parseV1() — this is the exact invariant the
    // empty-address bug violated (a descriptor that looked fine in `session view` but threw here).
    expect(() => parseV1(session.accounts[0]!.descriptor)).not.toThrow();
  });

  // Real Ledger Sync entries carry live-common's seedIdentifier: the public key of the seed
  // derivation, not the account's address (which only lives in the id). ETH_RAW hides this because
  // its seedIdentifier happens to equal the address.
  it.each([
    {
      name: "ethereum",
      raw: {
        ...ETH_RAW,
        seedIdentifier:
          "046b1e2f6e7c2a4b8f0d7c9e1a3b5d7f9e1c3a5b7d9f1e3c5a7b9d1f3e5c7a9b1d3f5e7c9a1b3d5f7e9c1a3b5d7f9e1c3a5b7d9f1e3c5a7b9d1f3e5c7a9b1d",
      },
      address: ETH_ADDR,
    },
    {
      name: "solana",
      raw: {
        id: `js:2:solana:${SOL_ADDR}:solanaMain`,
        currencyId: "solana",
        freshAddress: SOL_ADDR,
        seedIdentifier: "So11111111111111111111111111111111111111112",
        derivationMode: "solanaMain",
        index: 0,
      },
      address: SOL_ADDR,
    },
  ])(
    "persists the $name account address from the id, not the seedIdentifier",
    ({ raw, address }) => {
      const session = Session.from([]);
      const report = mergeSyncedAccounts(session, [raw]);

      expect(report.invalid).toEqual([]);
      expect(session.accounts.map(({ descriptor }) => parseV1(descriptor))).toEqual([
        expect.objectContaining({ type: "address", key: address }),
      ]);
    },
  );

  it("keeps the xpub of a bitcoin account", () => {
    const session = Session.from([]);
    mergeSyncedAccounts(session, [{ ...BTC_RAW, seedIdentifier: "02a1b2c3d4e5f6" }]);

    expect(session.accounts.map(({ descriptor }) => parseV1(descriptor))).toEqual([
      expect.objectContaining({ type: "utxo", key: XPUB }),
    ]);
  });

  it.each([
    { name: "currency", id: `js:2:solana:${SOL_ADDR}:solanaMain` },
    { name: "derivation mode", id: `js:2:ethereum:${ETH_ADDR}:` },
  ])("isolates an entry whose id names a different $name than its fields as invalid", ({ id }) => {
    const session = Session.from([]);
    const mismatched = { ...ETH_RAW, id };
    const report = mergeSyncedAccounts(session, [mismatched, BTC_RAW]);

    expect(report.invalid).toEqual([
      expect.objectContaining({
        status: "invalid",
        id,
        reason: expect.stringMatching(/^Invalid account id .*: it names/),
      }),
    ]);
    expect(report.imported).toEqual([expect.objectContaining({ network: "bitcoin" })]);
  });

  // Object.prototype keys guard against a predicate that also accepts inherited properties.
  it.each(["ethFuture", "toString", "__proto__"])(
    "skips a known currency whose id uses the derivation mode %p, which this version doesn't know",
    mode => {
      const session = Session.from([]);
      const newer = {
        ...ETH_RAW,
        id: `js:2:ethereum:${ETH_ADDR}:${mode}`,
        derivationMode: mode,
      };
      const report = mergeSyncedAccounts(session, [newer, BTC_RAW]);

      expect(report.invalid).toEqual([]);
      expect(report.skipped).toEqual([
        expect.objectContaining({
          status: "skipped",
          id: newer.id,
          reason: expect.stringContaining(`Derivation mode "${mode}"`),
        }),
      ]);
      expect(report.imported).toEqual([expect.objectContaining({ network: "bitcoin" })]);
    },
  );

  it("skips an unknown derivation mode even when its id is also malformed", () => {
    const session = Session.from([]);
    const newer = { ...ETH_RAW, id: `js:2:ethereum:${ETH_ADDR}`, derivationMode: "ethFuture" };
    const report = mergeSyncedAccounts(session, [newer]);

    expect(report.invalid).toEqual([]);
    expect(report.skipped).toEqual([expect.objectContaining({ status: "skipped", id: newer.id })]);
  });

  it("isolates an EVM account whose known mode belongs to another family as invalid", () => {
    const session = Session.from([]);
    const foreign = {
      ...ETH_RAW,
      id: `js:2:ethereum:${ETH_ADDR}:segwit`,
      derivationMode: "segwit",
    };
    const report = mergeSyncedAccounts(session, [foreign, BTC_RAW]);

    expect(report.skipped).toEqual([]);
    expect(report.invalid).toEqual([
      expect.objectContaining({
        status: "invalid",
        id: foreign.id,
        reason: expect.stringContaining("No derivation mode for ethereum matches path"),
      }),
    ]);
    expect(report.imported).toEqual([expect.objectContaining({ network: "bitcoin" })]);
    expect(session.accounts.map(({ descriptor }) => parseV1(descriptor).network)).toEqual([
      NetworkIdSchema.parse("bitcoin"),
    ]);
  });

  it("imports on a full re-pull the entry a previous merge didn't have, leaving the rest unchanged", () => {
    const session = Session.from([]);
    mergeSyncedAccounts(session, [BTC_RAW]);

    const report = mergeSyncedAccounts(session, [BTC_RAW, ETH_RAW]);

    expect(report.imported).toEqual([expect.objectContaining({ network: "ethereum" })]);
    expect(report.unchanged).toEqual([expect.objectContaining({ network: "bitcoin" })]);
    expect(session.accounts).toHaveLength(2);
  });

  it("isolates a known currency whose id can't be decoded as invalid, not skipped", () => {
    const session = Session.from([]);
    const broken = { ...ETH_RAW, id: `js:2:ethereum:${ETH_ADDR}` };
    const report = mergeSyncedAccounts(session, [broken, BTC_RAW]);

    expect(report.skipped).toEqual([]);
    expect(report.invalid).toEqual([
      expect.objectContaining({
        status: "invalid",
        id: broken.id,
        reason: expect.stringMatching(/^Invalid account id/),
      }),
    ]);
    expect(report.imported).toEqual([expect.objectContaining({ network: "bitcoin" })]);
  });

  it("gives a synced account a fresh label when its default one is taken by a different local account", () => {
    const localOnly = { label: "ethereum-1", descriptor: "local-only-descriptor" };
    const session = Session.from([localOnly]);

    const report = mergeSyncedAccounts(session, [ETH_RAW]);

    expect(report.imported).toEqual([
      expect.objectContaining({ status: "imported", label: "ethereum-2" }),
    ]);
    expect(session.accounts[0]).toEqual(localOnly);
    expect(session.accounts).toHaveLength(2);
  });

  it("returns an empty report and touches nothing for an empty pull", () => {
    const session = Session.from([]);
    const report = mergeSyncedAccounts(session, []);

    expect(report.imported).toEqual([]);
    expect(report.unchanged).toEqual([]);
    expect(report.skipped).toEqual([]);
    expect(report.invalid).toEqual([]);
    expect(session.accounts).toHaveLength(0);
  });
});

function namedError(name: string): Error {
  const err = new Error(name);
  err.name = name;
  return err;
}

describe("supportFingerprint", () => {
  const support = {
    families: ["evm", "bitcoin"],
    currencies: ["ethereum", "bitcoin"],
    derivationModes: ["", "segwit"],
  };

  it("ignores the order of each list", () => {
    const reordered = {
      families: ["bitcoin", "evm"],
      currencies: ["bitcoin", "ethereum"],
      derivationModes: ["segwit", ""],
    };

    expect(supportFingerprint(reordered)).toBe(supportFingerprint(support));
  });

  it.each([
    ["family", { families: [...support.families, "solana"] }],
    ["currency", { currencies: [...support.currencies, "base"] }],
    ["derivation mode", { derivationModes: [...support.derivationModes, "taproot"] }],
  ])("changes when a %s is added", (_kind, added) => {
    expect(supportFingerprint({ ...support, ...added })).not.toBe(supportFingerprint(support));
  });
});

describe("importSupport", () => {
  it("includes testnet currencies and every derivation mode, but no unsupported family's currency", () => {
    const { currencies, derivationModes } = importSupport();

    expect([...currencies]).toContain("ethereum_sepolia");
    expect([...currencies]).not.toContain("cardano");
    expect([...derivationModes]).toContain("taproot");
  });

  it("leaves out a supported family's currency on a network wallet-cli does not support", () => {
    expect([...importSupport().currencies]).not.toContain("base");
  });
});

describe("ledgerSyncSupport", () => {
  it("changes when a coin-module loader starts supporting a network", () => {
    const evmLoader = walletCliLoaders.find(loader => loader.family === "evm");
    if (!evmLoader) throw new Error("wallet-cli has no evm loader");
    const evmCoins = evmLoader.supportedCoins;
    const before = ledgerSyncSupport();

    evmLoader.supportedCoins = [...evmCoins, "base"];
    try {
      expect(ledgerSyncSupport()).not.toBe(before);
    } finally {
      evmLoader.supportedCoins = evmCoins;
    }
  });
});

describe("pullSyncedAccounts", () => {
  const trustchain = { rootId: "root-abc" } as unknown as Trustchain;
  const memberCredentials = { privatekey: "priv", pubkey: "pub" } as MemberCredentials;
  const trustchainSdk = {} as TrustchainSDK;

  type SdkOptions = Parameters<CreateCloudSyncSdk>[0];

  /** A fake CloudSyncSDK whose pull() replays `events` through saveNewUpdate, then optionally throws. */
  function fakeSdk(events: unknown[], thenThrow?: Error) {
    const created: SdkOptions[] = [];
    const pulled: [EncryptionKey, CloudSyncAuth][] = [];
    const createSdk: CreateCloudSyncSdk = options => {
      created.push(options);
      return {
        pull: async (key, auth) => {
          pulled.push([key, auth]);
          for (const event of events) await options.saveNewUpdate(event as never);
          if (thenThrow) throw thenThrow;
        },
      };
    };
    return { created, pulled, createSdk };
  }

  it("reports up-to-date when the pull delivers no update", async () => {
    const { createSdk } = fakeSdk([]);

    const result = await pullSyncedAccounts(
      trustchain,
      memberCredentials,
      trustchainSdk,
      "production",
      () => 5,
      createSdk,
    );

    expect(result).toEqual({ status: "up-to-date" });
  });

  it("returns the raw accounts and version of a new-data update", async () => {
    const { createSdk } = fakeSdk([
      { type: "new-data", data: { accounts: [ETH_RAW, MALFORMED_RAW] }, version: 7 },
    ]);

    const result = await pullSyncedAccounts(
      trustchain,
      memberCredentials,
      trustchainSdk,
      "production",
      () => undefined,
      createSdk,
    );

    // Not validated here: per-entry validation happens in mergeSyncedAccounts.
    expect(result).toEqual({ status: "new-data", accounts: [ETH_RAW, MALFORMED_RAW], version: 7 });
  });

  it.each([
    ["a non-array", "nope"],
    ["a missing", undefined],
  ])(
    "reports %s accounts field as malformed, without a version to cache",
    async (_label, accounts) => {
      const { createSdk } = fakeSdk([{ type: "new-data", data: { accounts }, version: 2 }]);

      const result = await pullSyncedAccounts(
        trustchain,
        memberCredentials,
        trustchainSdk,
        "production",
        () => undefined,
        createSdk,
      );

      expect(result).toEqual({ status: "malformed", reason: expect.stringContaining("accounts") });
    },
  );

  it("swallows the TrustchainOutdated the SDK throws right after reporting deleted data", async () => {
    const { createSdk } = fakeSdk([{ type: "deleted-data" }], namedError("TrustchainOutdated"));

    const result = await pullSyncedAccounts(
      trustchain,
      memberCredentials,
      trustchainSdk,
      "production",
      () => 3,
      createSdk,
    );

    expect(result).toEqual({ status: "deleted" });
  });

  it("rethrows a TrustchainOutdated raised before any deletion was recorded", async () => {
    const failure = namedError("TrustchainOutdated");
    const { createSdk } = fakeSdk([], failure);

    await expect(
      pullSyncedAccounts(
        trustchain,
        memberCredentials,
        trustchainSdk,
        "production",
        () => 3,
        createSdk,
      ),
    ).rejects.toBe(failure);
  });

  it("rethrows any other pull failure instead of reporting a partial result", async () => {
    const failure = namedError("NetworkError");
    const { createSdk } = fakeSdk([], failure);

    await expect(
      pullSyncedAccounts(
        trustchain,
        memberCredentials,
        trustchainSdk,
        "production",
        () => 3,
        createSdk,
      ),
    ).rejects.toBe(failure);
  });

  it("targets the Cloud Sync backend of the environment it was given, never the other one", async () => {
    const production = fakeSdk([]);
    const staging = fakeSdk([]);

    await pullSyncedAccounts(
      trustchain,
      memberCredentials,
      trustchainSdk,
      "production",
      () => 1,
      production.createSdk,
    );
    await pullSyncedAccounts(
      trustchain,
      memberCredentials,
      trustchainSdk,
      "staging",
      () => 1,
      staging.createSdk,
    );

    expect(production.created).toEqual([
      expect.objectContaining({ apiBaseUrl: "https://cloud-sync.api.live.ledger.com" }),
    ]);
    expect(staging.created).toEqual([
      expect.objectContaining({
        apiBaseUrl: "https://cloud-sync-backend.api.aws.stg.ldg-tech.com",
      }),
    ]);
  });

  it("passes the caller's cached version and the shared live slug to the SDK", async () => {
    const { created, pulled, createSdk } = fakeSdk([]);

    await pullSyncedAccounts(
      trustchain,
      memberCredentials,
      trustchainSdk,
      "production",
      () => 42,
      createSdk,
    );

    expect(created[0]?.getCurrentVersion()).toBe(42);
    expect(created[0]?.slug).toBe("live");
    expect(pulled[0]?.[0]).toMatchObject({ id: "root-abc" });
  });

  it("pulls with the trustchain's key and an auth through the trustchain SDK", async () => {
    const { pulled, createSdk } = fakeSdk([]);
    const bytes = new Uint8Array([1, 2]);
    const sdk = {
      withAuth: mock(async (_t: Trustchain, _c: MemberCredentials, run: (jwt: JWT) => unknown) =>
        run({ accessToken: "jwt" }),
      ),
      encryptUserData: mock(async (_t: Trustchain, data: Uint8Array) => data),
      decryptUserData: mock(async (_t: Trustchain, data: Uint8Array) => data),
    } as unknown as TrustchainSDK;

    await pullSyncedAccounts(trustchain, memberCredentials, sdk, "production", () => 1, createSdk);
    const [key, auth] = pulled[0] ?? [];
    await key?.encrypt(bytes);
    await key?.decrypt(bytes);
    await auth?.withAuth(readToken, "refresh");

    expect(sdk.encryptUserData).toHaveBeenCalledWith(trustchain, bytes);
    expect(sdk.decryptUserData).toHaveBeenCalledWith(trustchain, bytes);
    expect(sdk.withAuth).toHaveBeenCalledWith(trustchain, memberCredentials, readToken, "refresh");
  });

  describe("with the real CloudSyncSDK and a deleted document", () => {
    const realFetch = globalThis.fetch;
    const authorizedTrustchainSdk = {
      withAuth: <T>(
        _trustchain: Trustchain,
        _credentials: MemberCredentials,
        job: (jwt: JWT) => Promise<T>,
      ) => job({ accessToken: "jwt" }),
    } as unknown as TrustchainSDK;
    let requestedVersions: (string | null)[];

    beforeEach(() => {
      requestedVersions = [];
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input));
        const isLiveDocumentPull =
          (init?.method ?? "GET") === "GET" &&
          url.pathname === "/atomic/v1/live" &&
          url.searchParams.get("id") === trustchain.rootId;
        if (!isLiveDocumentPull) return new Response(null, { status: 404 });
        requestedVersions.push(url.searchParams.get("version"));
        return Response.json({ status: "no-data" });
      }) as typeof fetch;
    });

    afterEach(() => {
      globalThis.fetch = realFetch;
    });

    it("reads it as up-to-date when pulled without a version, so agent-intent sync detects the deletion itself", async () => {
      const result = await pullSyncedAccounts(
        trustchain,
        memberCredentials,
        authorizedTrustchainSdk,
        "production",
        () => undefined,
      );

      expect(requestedVersions).toEqual([null]);
      expect(result).toEqual({ status: "up-to-date" });
    });

    it("reports it as deleted when pulled from a cached version", async () => {
      const result = await pullSyncedAccounts(
        trustchain,
        memberCredentials,
        authorizedTrustchainSdk,
        "production",
        () => 4,
      );

      expect(requestedVersions).toEqual(["4"]);
      expect(result).toEqual({ status: "deleted" });
    });
  });
});

async function readToken(jwt: JWT): Promise<string> {
  return jwt.accessToken;
}
