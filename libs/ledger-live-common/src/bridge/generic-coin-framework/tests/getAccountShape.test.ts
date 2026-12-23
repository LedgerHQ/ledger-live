import BigNumber from "bignumber.js";
import { UnexpectedGetBalanceError } from "@ledgerhq/coin-module-framework/errors";
import { CurrencyRegionRestrictedError } from "../../../errors";
import type {
  Account,
  Operation,
  StakingDelegation,
  StakingResources,
  StakingUnbonding,
} from "@ledgerhq/types-live";
import { withAccountBalances } from "@ledgerhq/ledger-wallet-framework/account/balances";
import { genericGetAccountShape } from "../getAccountShape";
import { extractBalances } from "../utils";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";

const getSyncHashMock = jest.fn();
jest.mock("@ledgerhq/ledger-wallet-framework/account/index", () => ({
  encodeAccountId: jest.fn(() => "accId"),
  decodeAccountId: jest.requireActual("@ledgerhq/ledger-wallet-framework/account/index")
    .decodeAccountId,
  getSyncHash: (...args: any[]) => getSyncHashMock(...args),
}));

const mergeOpsMock = jest.fn();
const mergeOpsKeepingOlderMock = jest.fn((...args: any[]) => mergeOpsMock(...args));
jest.mock("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers", () => ({
  mergeOps: (...args: any[]) => mergeOpsMock(...args),
  mergeOpsKeepingOlder: (...args: any[]) => mergeOpsKeepingOlderMock(...args),
}));

const listOperationsMock = jest.fn();
const getBalanceMock = jest.fn();
const lastBlockMock = jest.fn();
const getTokenFromAssetMock = jest.fn();
const chainSpecificGetAccountShapeMock = jest.fn();
const buildAccountShapeMock = jest.fn();
const refreshOperationsMock = jest.fn();
const getAccountInfoMock = jest.fn();
const getValidatorsMock = jest.fn();
const getNextSequenceMock = jest.fn();
jest.mock("../api", () => ({
  getCoinModuleApi: () => ({
    lastBlock: (...a: any[]) => lastBlockMock(...a),
    getBalance: (...a: any[]) => getBalanceMock(...a),
    listOperations: (...a: any[]) => listOperationsMock(...a),
    getAccountInfo: (...a: any[]) => getAccountInfoMock(...a),
    getValidators: (...a: any[]) => getValidatorsMock(...a),
    getNextSequence: (...a: any[]) => getNextSequenceMock(...a),
  }),
}));
let mockRegionRestricted = false;
jest.mock("../regionRestriction", () => ({
  isRegionRestrictedFailure: () => mockRegionRestricted,
}));

const getBridgeApiMock = jest.fn();
jest.mock("../bridge", () => ({
  getBridgeApi: (...a: any[]) => getBridgeApiMock(...a),
}));

// Keeps the dummy addresses below out of the real A4 indexer (LIVE-36423): the sync fires a
// fire-and-forget registration that is *not* routed through the `../api` mock, so it reaches
// production the moment LiveConfig holds a config — which is exactly what the suite next door does.
jest.mock("../a4/client/registration", () => ({
  ensureA4Registered: jest.fn(),
  clearA4RegistrationCache: jest.fn(),
}));

// Defaults to unbounded (the shipped default) so every existing test in this file keeps
// exercising today's behaviour unchanged; the dedicated "operation history bound" suite below
// overrides this per test.
const resolveOperationHistoryBoundMock = jest.fn();
jest.mock("../operationHistoryBound", () => ({
  resolveOperationHistoryBound: (...a: any[]) => resolveOperationHistoryBoundMock(...a),
}));
resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: undefined });
const defaultBridgeApi = () => ({
  getTokenFromAsset: getTokenFromAssetMock,
  getChainSpecificRules: {
    getAccountShape: (...a: any[]) => chainSpecificGetAccountShapeMock(...a),
  },
  refreshOperations: (...a: any[]) => refreshOperationsMock(...a),
});
getBridgeApiMock.mockImplementation(defaultBridgeApi);

const adaptCoreOperationToLiveOperationMock = jest.fn();
const extractBalanceMock = jest.fn();
const cleanedOperationMock = jest.fn();
jest.mock("../utils", () => ({
  ...jest.requireActual("../utils"),
  adaptCoreOperationToLiveOperation: (...a: any[]) => adaptCoreOperationToLiveOperationMock(...a),
  extractBalance: (...a: any[]) => extractBalanceMock(...a),
  cleanedOperation: (...a: any[]) => cleanedOperationMock(...a),
}));

const getAccountRawAssignHooksMock = jest.fn(async () => ({}) as Record<string, unknown>);
jest.mock("../accountRawAssign", () => ({
  getAccountRawAssignHooks: (...a: any[]) => getAccountRawAssignHooksMock(...(a as [])),
}));

const inferSubOperationsMock = jest.fn();
jest.mock("@ledgerhq/ledger-wallet-framework/serialization", () => ({
  inferSubOperations: (...a: any[]) => inferSubOperationsMock(...a),
  // The SUT now builds one index per sync instead of scanning per hash; this shim keeps every
  // existing inferSubOperationsMock setup below valid unchanged by routing lookups through it.
  buildSubOperationIndex: (subAccounts: any[]) => ({
    get: (hash: string) => inferSubOperationsMock(hash, subAccounts),
  }),
}));

const buildSubAccountsMock = jest.fn();
// Defaults to passing the freshly built sub-accounts through, which is what the real function does
// when nothing is stored. Without it the scratch path — which now goes through the bounded merge
// rather than around it — would see `undefined`.
const mergeSubAccountsMock = jest.fn((...args: any[]) => args[1] ?? []);
jest.mock("../buildSubAccounts", () => ({
  adoptStoredSubAccountIds: jest.requireActual("../buildSubAccounts").adoptStoredSubAccountIds,
  buildSubAccounts: (...a: any[]) => buildSubAccountsMock(...a),
  mergeSubAccounts: (...a: any[]) => mergeSubAccountsMock(...a),
}));

// Test matrix for Stellar & XRP
const chains = [
  { currency: { id: "stellar", name: "Stellar" }, network: "testnet" },
  { currency: { id: "ripple", name: "XRP" }, network: "mainnet" },
  { currency: { id: "tezos", name: "Tezos" }, network: "mainnet" },
];

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

describe("genericGetAccountShape", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("readiness", () => {
    const network = "mainnet";
    const currency = { id: "tezos", name: "Tezos" };

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    test("sets account.readiness from bridgeApi.getAccountReadiness", async () => {
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        getAccountReadiness: async () => ({ ready: false, reason: "unrevealed" }),
      }));

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "tz1ready", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect((result as any).readiness).toEqual({ ready: false, reason: "unrevealed" });
    });

    test("leaves readiness undefined when the bridge has no getAccountReadiness hook", async () => {
      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "tz1noready", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect((result as any).readiness).toBeUndefined();
    });

    test("leaves readiness undefined when getAccountReadiness rejects", async () => {
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        getAccountReadiness: async () => {
          throw new Error("boom");
        },
      }));

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "tz1boom", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect((result as any).readiness).toBeUndefined();
    });

    test("omits readiness from the shape so the stored value stays when an adi lookup rejects", async () => {
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        getAccountReadiness: async () => {
          throw new Error("explorer probe timed out");
        },
      }));
      const adi = { id: "adi", name: "Adi" };
      const storedReadiness = { ready: false, reason: "geoRestricted" };

      const getShape = genericGetAccountShape(network, adi.id);
      const result = await getShape(
        {
          address: "0xadi",
          initialAccount: { readiness: storedReadiness, operations: [], pendingOperations: [] },
          currency: adi,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result).not.toHaveProperty("readiness");
    });
  });

  describe("skipsReadsWhenRestricted", () => {
    const network = "mainnet";
    const adi = { id: "adi", name: "Adi" };
    const restricted = { ready: false, reason: "geoRestricted" };
    const syncOptions = { paginationConfig: {} as any };

    const storedAccount = (overrides: Record<string, unknown> = {}) => ({
      balance: new BigNumber(42),
      spendableBalance: new BigNumber(40),
      operations: [{ id: "stored-op", hash: "0xstored", accountId: "stored" }],
      operationsCount: 1,
      pendingOperations: [],
      blockHeight: 100,
      lastSyncDate: new Date(1_700_000_000_000),
      subAccounts: [{ id: "token-account", token: { id: "tok" }, balance: new BigNumber(7) }],
      syncHash: "stored-hash",
      ...overrides,
    });

    const shapeFor = (initialAccount: unknown) =>
      genericGetAccountShape(network, adi.id)(
        { address: "0xadi", initialAccount, currency: adi, derivationMode: "" } as any,
        syncOptions,
      );

    const bridgeWith = (overrides: Record<string, unknown>) => ({
      ...defaultBridgeApi(),
      skipsReadsWhenRestricted: true,
      getAccountReadiness: async () => restricted,
      ...overrides,
    });

    const expectNoReads = () => {
      expect(getBalanceMock).not.toHaveBeenCalled();
      expect(listOperationsMock).not.toHaveBeenCalled();
      expect(lastBlockMock).not.toHaveBeenCalled();
    };

    afterEach(() => {
      getBridgeApiMock.mockImplementation(defaultBridgeApi);
    });

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 5n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 5n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 200 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    test("keeps the stored balance and operations and records the restricted mark", async () => {
      getBridgeApiMock.mockImplementation(() => bridgeWith({}));
      const stored = storedAccount();

      const result: any = await shapeFor(stored);

      expect(result.readiness).toEqual(restricted);
      expect(result.balance).toBe(stored.balance);
      expect(result.spendableBalance).toBe(stored.spendableBalance);
      expect(result.operations).toBe(stored.operations);
      expect(result.operationsCount).toBe(1);
    });

    test("sends no balance, history or block request", async () => {
      getBridgeApiMock.mockImplementation(() => bridgeWith({}));

      await shapeFor(storedAccount());

      expectNoReads();
    });

    test("leaves out the keys the merge keeps from the stored account", async () => {
      getBridgeApiMock.mockImplementation(() => bridgeWith({}));

      const result: any = await shapeFor(storedAccount());

      expect(result).not.toHaveProperty("subAccounts");
      expect(result).not.toHaveProperty("blockHeight");
      expect(result).not.toHaveProperty("syncHash");
      expect(result).not.toHaveProperty("historyRecheck");
    });

    test("does not start the chain-specific shape read", async () => {
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({ buildAccountShape: buildAccountShapeMock }),
      );

      await shapeFor(storedAccount());

      expect(getAccountInfoMock).not.toHaveBeenCalled();
      expect(buildAccountShapeMock).not.toHaveBeenCalled();
    });

    test("runs the reads and stores ready when the probe says ready", async () => {
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({ getAccountReadiness: async () => ({ ready: true }) }),
      );

      const result: any = await shapeFor(storedAccount());

      expect(result.readiness).toEqual({ ready: true });
      expect(getBalanceMock).toHaveBeenCalled();
      expect(result.balance.toFixed()).toBe("5");
    });

    test("still rejects when a balance read fails and the probe says ready", async () => {
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({ getAccountReadiness: async () => ({ ready: true }) }),
      );
      getBalanceMock.mockRejectedValueOnce(new Error("explorer down"));

      await expect(shapeFor(storedAccount())).rejects.toThrow();
    });

    test("still rejects when a history read fails and the probe says ready", async () => {
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({ getAccountReadiness: async () => ({ ready: true }) }),
      );
      listOperationsMock.mockRejectedValueOnce(new Error("explorer down"));

      await expect(shapeFor(storedAccount())).rejects.toThrow();
    });

    test("runs the reads and keeps no readiness key when the probe rejects", async () => {
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({
          getAccountReadiness: async () => {
            throw new Error("probe failed");
          },
        }),
      );

      const result: any = await shapeFor(storedAccount());

      expect(getBalanceMock).toHaveBeenCalled();
      expect(result).not.toHaveProperty("readiness");
    });

    test("still rejects when the probe rejects and a balance read fails", async () => {
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({
          getAccountReadiness: async () => {
            throw new Error("probe failed");
          },
        }),
      );
      getBalanceMock.mockRejectedValueOnce(new Error("explorer down"));

      await expect(shapeFor(storedAccount())).rejects.toThrow();
    });

    test("runs the reads when there is no initial account", async () => {
      getBridgeApiMock.mockImplementation(() => bridgeWith({}));

      const result: any = await shapeFor(undefined);

      expect(getBalanceMock).toHaveBeenCalled();
      expect(result.readiness).toEqual(restricted);
    });

    test("runs the reads for a restored account that has never synced", async () => {
      getBridgeApiMock.mockImplementation(() => bridgeWith({}));
      const restored = storedAccount({
        balance: new BigNumber(0),
        operations: [],
        operationsCount: 0,
        blockHeight: 0,
        lastSyncDate: new Date(0),
      });

      await shapeFor(restored);

      expect(getBalanceMock).toHaveBeenCalled();
    });

    test("skips and keeps the zero balance for an account that synced with no history", async () => {
      getBridgeApiMock.mockImplementation(() => bridgeWith({}));
      const syncedEmpty = storedAccount({
        balance: new BigNumber(0),
        spendableBalance: new BigNumber(0),
        operations: [],
        operationsCount: 0,
        blockHeight: 0,
        lastSyncDate: new Date(1_700_000_000_000),
      });

      const result: any = await shapeFor(syncedEmpty);

      expectNoReads();
      expect(result.readiness).toEqual(restricted);
      expect(result.balance).toBe(syncedEmpty.balance);
    });

    test("runs the reads for an account cleared before the sync", async () => {
      getBridgeApiMock.mockImplementation(() => bridgeWith({}));
      const cleared = storedAccount({ operations: [], blockHeight: 0, lastSyncDate: new Date(0) });

      await shapeFor(cleared);

      expect(getBalanceMock).toHaveBeenCalled();
    });

    test("skips for a stored account that has operations but no block height", async () => {
      getBridgeApiMock.mockImplementation(() => bridgeWith({}));

      await shapeFor(storedAccount({ blockHeight: 0 }));

      expectNoReads();
    });

    test("runs the reads for a restricted probe with another reason", async () => {
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({
          getAccountReadiness: async () => ({ ready: false, reason: "activationRequired" }),
        }),
      );

      const result: any = await shapeFor(storedAccount());

      expect(getBalanceMock).toHaveBeenCalled();
      expect(result.readiness).toEqual({ ready: false, reason: "activationRequired" });
    });

    test("runs the reads when the flag is not set", async () => {
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({ skipsReadsWhenRestricted: undefined }),
      );

      const result: any = await shapeFor(storedAccount());

      expect(getBalanceMock).toHaveBeenCalled();
      expect(result.readiness).toEqual(restricted);
    });

    test("asks for the readiness once when the reads run", async () => {
      const getAccountReadiness = jest.fn(async () => ({ ready: true }));
      getBridgeApiMock.mockImplementation(() => bridgeWith({ getAccountReadiness }));

      await shapeFor(storedAccount());

      expect(getAccountReadiness).toHaveBeenCalledTimes(1);
    });

    test("refreshes the balance and stores ready on the run after a restricted one", async () => {
      let readiness: unknown = restricted;
      getBridgeApiMock.mockImplementation(() =>
        bridgeWith({ getAccountReadiness: async () => readiness }),
      );
      const stored = storedAccount();

      const skipped: any = await shapeFor(stored);
      readiness = { ready: true };
      const resumed: any = await shapeFor(stored);

      expect(skipped.readiness).toEqual(restricted);
      expect(resumed.readiness).toEqual({ ready: true });
      expect(resumed.balance.toFixed()).toBe("5");
    });
  });

  describe("getBalance error wrapping", () => {
    test("rejects with UnexpectedGetBalanceError when getBalance throws, preserving the original error as cause", async () => {
      const { currency, network } = chains[1];
      const cause = new Error("network failure");
      getBalanceMock.mockRejectedValue(cause);
      lastBlockMock.mockResolvedValue({ height: 1 });

      const getShape = genericGetAccountShape(network, currency.id);
      const err = await getShape(
        { address: "rTest", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} },
      ).catch((e: unknown) => e);

      expect(err).toBeInstanceOf(UnexpectedGetBalanceError);
      expect(err).toMatchObject({ cause });
    });

    test("rejects with CurrencyRegionRestrictedError when the backend geo-blocks the region", async () => {
      const currency = { id: "hypercore", name: "Hyperliquid", family: "hypercore" };
      const network = "mainnet";
      const cause = Object.assign(new Error("LedgerAPI4xx"), { name: "LedgerAPI4xx", status: 405 });
      mockRegionRestricted = true;
      getBalanceMock.mockRejectedValue(cause);
      lastBlockMock.mockResolvedValue({ height: 1 });

      const getShape = genericGetAccountShape(network, currency.id);
      const err = await getShape(
        { address: "rTest", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} },
      ).catch((e: unknown) => e);

      expect(err).toBeInstanceOf(CurrencyRegionRestrictedError);
      expect(err).toMatchObject({ currencyName: currency.name, cause });
      mockRegionRestricted = false;
    });
  });

  describe("vanished tokens", () => {
    const network = "mainnet";
    const currency = { id: "tezos", name: "Tezos" };
    const heldAsset = {
      type: "token",
      assetReference: "0xheld",
      assetOwner: "addr1",
      name: "Held",
    };

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 100n, locked: 0n },
        { asset: heldAsset, value: 500n },
      ]);
    });

    function callWithSubAccountToken(
      subAccounts: unknown[] = [{ token: { id: "tok1" } }],
    ): Promise<unknown> {
      const getShape = genericGetAccountShape(network, currency.id);
      return getShape(
        {
          address: "addr1",
          initialAccount: { subAccounts, pendingOperations: [] },
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );
    }

    it("keeps only the freshly built sub-accounts when the sync rebuilds from scratch", async () => {
      buildSubAccountsMock.mockReturnValue([
        { id: "framework-id", token: { id: "tok1" }, operations: [], pendingOperations: [] },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });

      const getShape = genericGetAccountShape(network, currency.id);
      const result: any = await getShape(
        {
          address: "addr1",
          initialAccount: {
            subAccounts: [{ id: "legacy-ata-address", token: { id: "tok1" } }],
            pendingOperations: [],
            blockHeight: 10,
            operations: [],
          },
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.subAccounts).toHaveLength(1);
      expect(result.subAccounts[0].id).toBe("framework-id");
      // A scratch rebuild goes through the same bounded merge with *nothing* stored, rather than
      // around it, so the retention bound applies to the sub-accounts this sync creates. Passing
      // an empty old list is what keeps a vanished token from being carried over.
      expect(mergeSubAccountsMock).toHaveBeenCalledWith([], expect.anything(), undefined);
    });

    it("contributes nothing when the bridge has no getAssetFromToken hook", async () => {
      await callWithSubAccountToken();

      expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([
        { asset: heldAsset, value: 500n },
      ]);
    });

    it("includes a zero-value entry for a token that vanished from the fresh balance response", async () => {
      const vanishedAsset = {
        type: "token",
        assetReference: "0xvanished",
        assetOwner: "addr1",
        name: "Vanished",
      };
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        getAssetFromToken: () => vanishedAsset,
      }));

      await callWithSubAccountToken();

      expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([
        { asset: heldAsset, value: 500n },
        { asset: vanishedAsset, value: 0n },
      ]);
    });

    it("drops a token that vanished from the fresh balance response with dropsMissingTokens", async () => {
      const vanishedAsset = { type: "iou", assetReference: "USD", assetOwner: "issuerA" };
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        dropsMissingTokens: true,
        getAssetFromToken: () => vanishedAsset,
      }));

      await callWithSubAccountToken();

      expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([
        { asset: heldAsset, value: 500n },
      ]);
    });

    it.each([
      ["only by case", { type: "iou", assetReference: "usd", assetOwner: "issuerA" }],
      ["only by issuer", { type: "iou", assetReference: "USD", assetOwner: "issuerB" }],
    ])(
      "zeroes a removed token whose asset differs from a held one %s with exactAssetMatch",
      async (_, removedAsset) => {
        const usd = { type: "iou", assetReference: "USD", assetOwner: "issuerA" };
        getBalanceMock.mockResolvedValue([
          { asset: { type: "native" }, value: 100n, locked: 0n },
          { asset: usd, value: 500n },
        ]);
        getBridgeApiMock.mockImplementationOnce(() => ({
          ...defaultBridgeApi(),
          exactAssetMatch: true,
          getAssetFromToken: (token: { id: string }) => (token.id === "held" ? usd : removedAsset),
        }));

        await callWithSubAccountToken([{ token: { id: "held" } }, { token: { id: "removed" } }]);

        expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([
          { asset: usd, value: 500n },
          { asset: removedAsset, value: 0n },
        ]);
      },
    );

    it("passes exactAssetMatch to buildSubAccounts", async () => {
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        exactAssetMatch: true,
      }));

      await callWithSubAccountToken();

      expect(buildSubAccountsMock).toHaveBeenCalledTimes(1);
      expect(buildSubAccountsMock).toHaveBeenCalledWith(
        expect.objectContaining({ exactAssetMatch: true }),
      );
    });

    it("does not duplicate a still-held token, matching assetReference case-insensitively", async () => {
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        getAssetFromToken: () => ({ ...heldAsset, assetReference: "0xHELD" }),
      }));

      await callWithSubAccountToken();

      expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([
        { asset: heldAsset, value: 500n },
      ]);
    });

    it.each([
      ["getAssetFromToken returns undefined", undefined],
      ["the returned asset is native-shaped (no assetReference key)", { type: "native" }],
      [
        "the returned asset has an empty assetReference",
        { type: "token", assetReference: "", assetOwner: "addr1", name: "Empty" },
      ],
    ])("skips a subAccount token when %s", async (_label, returnedAsset) => {
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        getAssetFromToken: () => returnedAsset,
      }));

      await callWithSubAccountToken();

      expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([
        { asset: heldAsset, value: 500n },
      ]);
    });

    it("still injects a vanished-token entry when the fresh response has no tokens at all (the account's only token got fully swept)", async () => {
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 100n, locked: 0n }]);
      const vanishedAsset = {
        type: "token",
        assetReference: "0xvanished",
        assetOwner: "addr1",
        name: "Vanished",
      };
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        getAssetFromToken: () => vanishedAsset,
      }));

      await callWithSubAccountToken();

      expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([
        { asset: vanishedAsset, value: 0n },
      ]);
    });

    it("does not fail the whole sync when getAssetFromToken throws for a sub-account", async () => {
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        getAssetFromToken: () => {
          throw new Error("boom");
        },
      }));

      await expect(callWithSubAccountToken()).resolves.toBeDefined();
      expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([
        { asset: heldAsset, value: 500n },
      ]);
    });
  });

  describe.each(chains)("$currency.id", ({ currency, network }) => {
    test.each([
      [
        "an up-to-date sync hash",
        "sync-hash",
        {
          minHeight: 11,
          order: "desc",
        },
        [
          {
            hash: "h0",
            type: "OUT",
            blockHeight: 12,
          },
          {
            hash: "h2",
            type: "OUT",
            blockHeight: 12,
            subOperations: [{ id: `${currency.id}_subOp1` }],
            extra: {},
          },
          {
            blockHeight: 16,
            hash: "h4",
            type: "IN",
          },
          {
            hash: "h1",
            blockHeight: 10,
            type: "OPT_IN",
            extra: { assetReference: "ar1", assetOwner: "ow1" },
          },
        ],
      ],
      [
        "an outdated sync hash",
        "outdated-sync-hash",
        {
          minHeight: 0,
          order: "desc",
        },
        [
          {
            hash: "h0",
            type: "OUT",
            blockHeight: 12,
          },
          {
            hash: "h2",
            type: "OUT",
            blockHeight: 12,
            subOperations: [{ id: `${currency.id}_subOp1` }],
            extra: {},
          },
          {
            blockHeight: 16,
            hash: "h4",
            type: "IN",
          },
        ],
      ],
    ])(
      "builds account shape with existing operations, pagination and sub accounts from %s",
      async (_s, syncHash, expectedPagination, expectedOperations) => {
        const oldOp = {
          hash: "h1",
          blockHeight: 10,
          type: "OPT_IN",
          extra: { assetReference: "ar1", assetOwner: "ow1" },
        };
        const pendingOp = {
          hash: "h0",
          blockHeight: 10,
          type: "OUT",
        };
        const initialAccount = {
          operations: [oldOp],
          pendingOperations: [pendingOp],
          blockHeight: 10,
          syncHash,
        };

        getSyncHashMock.mockReturnValue("sync-hash");
        extractBalanceMock.mockReturnValue({ value: 1000n, locked: 300n });
        getBalanceMock.mockResolvedValue([
          { asset: { type: "native" }, value: 1000n, locked: 300n },
          { asset: { type: "token", symbol: "TOK1" }, value: 42n },
          { asset: { type: "token", symbol: "TOK_IGNORE" }, value: 5n },
        ]);

        getTokenFromAssetMock.mockImplementation(asset =>
          asset.symbol === "TOK1" ? { id: `${currency.id}_token1` } : null,
        );

        listOperationsMock.mockResolvedValue({
          items: [
            { hash: "h2", type: "OUT", height: 12 },
            { hash: "h2", type: "OUT", height: 12, _token: true },
            { hash: "h3", type: "IN", tx: { failed: true }, height: 14 }, // won't appear in final shape
            { hash: "h4", type: "IN", tx: { failed: false }, height: 16 },
          ],
          next: undefined,
        });
        refreshOperationsMock.mockImplementation(ops => {
          const op = ops[0];
          if (op?.hash === "h0") {
            return [{ ...op, blockHeight: 12 }];
          }
          return [];
        });

        adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op: any) => {
          const isTokenOp = op._token === true;
          return {
            hash: op.hash,
            type: op.type,
            blockHeight: op.height,
            extra: isTokenOp ? { assetReference: "ar2", assetOwner: "ow2" } : {},
          };
        });

        mergeOpsMock.mockImplementation((oldOps, newOps) => [...newOps, ...oldOps]);
        cleanedOperationMock.mockImplementation(operation => operation);
        mergeSubAccountsMock.mockImplementation((oldSubAccounts, newSubAccounts) => [
          ...newSubAccounts,
          ...oldSubAccounts,
        ]);

        buildSubAccountsMock.mockReturnValue([
          { id: `${currency.id}_subAcc1`, type: "TokenAccount" },
        ]);

        inferSubOperationsMock.mockImplementation(hash =>
          hash === "h2" ? [{ id: `${currency.id}_subOp1` }] : [],
        );

        lastBlockMock.mockResolvedValue({ height: 123 });

        const getShape = genericGetAccountShape(network, currency.id);
        const result = await getShape(
          {
            address: `${currency.id}_addr1`,
            initialAccount,
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        expect(chainSpecificGetAccountShapeMock).toHaveBeenCalledWith(`${currency.id}_addr1`);

        expect(listOperationsMock).toHaveBeenCalledWith(
          // context threaded by the framework (v6)
          expect.objectContaining({ config: expect.any(Function), logger: expect.any(Function) }),
          `${currency.id}_addr1`,
          {
            minHeight: expectedPagination.minHeight,
            order: expectedPagination.order,
            // The first page is always requested cursor-less: the resume position across syncs is
            // `minHeight`, never a cursor read back off a stored operation's `extra`.
            cursor: undefined,
          },
        );

        const assetsBalancePassed = buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances;
        expect(assetsBalancePassed).toEqual([
          { asset: { symbol: "TOK1", type: "token" }, value: 42n },
          { asset: { symbol: "TOK_IGNORE", type: "token" }, value: 5n },
        ]);

        const assetOpsPassed = buildSubAccountsMock.mock.calls[0][0].operations;
        expect(assetOpsPassed).toEqual([
          {
            blockHeight: 12,
            extra: {
              assetOwner: "ow2",
              assetReference: "ar2",
            },
            hash: "h2",
            type: "OUT",
          },
        ]);

        expect(result).toMatchObject({
          balance: new BigNumber(1000),
          spendableBalance: new BigNumber(700),
          blockHeight: 123,
          operationsCount: expectedOperations.length,
          subAccounts: [{ id: `${currency.id}_subAcc1`, type: "TokenAccount" }],
          operations: expectedOperations,
        });
      },
    );

    test("walks every page of the module's cursor chain within one sync", async () => {
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      buildSubAccountsMock.mockReturnValue([]);
      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op: any) => ({
        hash: op.hash,
        type: op.type,
        blockHeight: op.height,
        extra: {},
      }));
      mergeOpsMock.mockImplementation((oldOps, newOps) => [...newOps, ...oldOps]);
      cleanedOperationMock.mockImplementation(operation => operation);
      lastBlockMock.mockResolvedValue({ height: 123 });

      listOperationsMock
        .mockResolvedValueOnce({
          items: [{ hash: "p1", type: "IN", tx: { failed: false }, height: 3 }],
          next: "c1",
        })
        .mockResolvedValueOnce({
          items: [{ hash: "p2", type: "IN", tx: { failed: false }, height: 2 }],
          next: "c2",
        })
        .mockResolvedValueOnce({
          items: [{ hash: "p3", type: "IN", tx: { failed: false }, height: 1 }],
        });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr3`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(listOperationsMock).toHaveBeenCalledTimes(3);
      // Only the cursor moves: minHeight and order are identical on every page.
      expect(listOperationsMock.mock.calls.map(call => call[2])).toEqual([
        { minHeight: 0, order: "desc", cursor: undefined },
        { minHeight: 0, order: "desc", cursor: "c1" },
        { minHeight: 0, order: "desc", cursor: "c2" },
      ]);
      expect(result.operations?.map(op => op.hash)).toEqual(["p1", "p2", "p3"]);
    });

    test("handles empty operations (no old ops, no new ops) and blockHeight=0", async () => {
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr2`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );
      expect(result).toMatchObject({
        operations: [], // Empty array check for `operations`
        blockHeight: 0,
        operationsCount: 0,
        subAccounts: [], // Empty array check for `subAccounts`
        balance: new BigNumber(0),
        spendableBalance: new BigNumber(0),
      });
    });

    test("does not double count native balance when staking metadata is attached to it", async () => {
      const nativeBalance = {
        asset: { type: "native" },
        value: 1000n,
        locked: 300n,
        stake: {
          state: "active",
          delegate: "validator-1",
          amount: 1000n,
          amountRewarded: 25n,
        },
      };

      getBalanceMock.mockResolvedValue([nativeBalance]);
      extractBalanceMock.mockReturnValue(nativeBalance);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr_native_stake`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} },
      );

      expect(result.balance).toEqual(new BigNumber("1000"));
      expect(result.spendableBalance).toEqual(new BigNumber("700"));
      expect((result as any).stakingResources).toMatchObject({
        delegatedBalance: new BigNumber("1000"),
        pendingRewardsBalance: new BigNumber("25"),
        delegations: [
          {
            validatorAddress: "validator-1",
            amount: new BigNumber("1000"),
            pendingRewards: new BigNumber("25"),
            status: "bonded",
          },
        ],
      });
    });

    test("existing operations object refs are preserved", async () => {
      const oldOps = [
        {
          hash: "h1",
          blockHeight: 10,
          type: "OPT_IN",
          extra: { assetReference: "ar1", assetOwner: "ow1" },
          accountId: "accId",
          id: "accId_h1_OPT_IN",
        },
        {
          hash: "h2",
          blockHeight: 12,
          type: "OUT",
          extra: { assetReference: "ar2", assetOwner: "ow2" },
          accountId: "accId",
          id: "accId_h2_OUT",
        },
      ];

      const initialAccount = {
        operations: oldOps,
        pendingOperations: [],
        blockHeight: 10,
        syncHash: "sync-hash",
      };

      // No sub-accounts, so the index links nothing: carried-over parents have nothing to relink.
      inferSubOperationsMock.mockReturnValue([]);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr2`,
          initialAccount,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations?.[0]).toStrictEqual(oldOps[0]);
      expect(result.operations?.[1]).toStrictEqual(oldOps[1]);
    });

    test("LedgerOPTypes is handled correctly", async () => {
      const txWithLedgerOpTypes = {
        hash: "tx-hash3",
        type: "OUT",
        tx: { failed: false },
        details: {
          assetReference: "usdc",
          assetOwner: "owner",
          ledgerOpType: "IN",
          assetSenders: ["other"],
          assetRecipients: ["owner"],
        },
      };

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [txWithLedgerOpTypes], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op: any) => ({
        hash: op.hash,
        type: op.type,
        blockHeight: 1,
        extra: {
          assetReference: op.details?.assetReference,
          assetOwner: op.details?.assetOwner,
          feePayer: `${currency.id}_addr2`,
        },
      }));
      cleanedOperationMock.mockImplementation((o: any) => o);
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);
      inferSubOperationsMock.mockReturnValue([]);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr2`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const operation = result.operations?.[0];
      expect(operation?.hash).toBe(txWithLedgerOpTypes.hash);
      // Token-only op becomes a synthetic FEES parent (one parent per hash)
      expect(operation?.type).toBe("FEES");
    });

    test("hands the family's fromOperationExtraRaw to every adapted operation", async () => {
      // The fresh-sync half of the operation-extra contract: without the reviver here the family bag
      // survives only as the JSON-safe strings the coin module emitted, and a restored operation and a
      // freshly-synced one carry different shapes.
      const fromOperationExtraRaw = jest.fn();
      getAccountRawAssignHooksMock.mockResolvedValueOnce({ fromOperationExtraRaw });

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({
        items: [{ hash: "tx-revive", type: "OUT", tx: { failed: false } }],
      });
      lastBlockMock.mockResolvedValue({ height: 1 });
      buildSubAccountsMock.mockReturnValue([]);
      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op: any) => ({
        hash: op.hash,
        type: op.type,
        blockHeight: 1,
        extra: {},
      }));
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);

      const getShape = genericGetAccountShape(network, currency.id);
      await getShape(
        {
          address: `${currency.id}_addr_revive`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(getAccountRawAssignHooksMock).toHaveBeenCalledWith(network);
      expect(adaptCoreOperationToLiveOperationMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ hash: "tx-revive" }),
        fromOperationExtraRaw,
        undefined,
      );
    });

    test("buildOneParentOpPerHash: token-only hash produces one synthetic FEES parent with subOperations", async () => {
      const txHash = "pure-erc20-hash";
      const tokenOpFromList = { hash: txHash, type: "OUT", height: 20, tx: { failed: false } };

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [tokenOpFromList] });
      lastBlockMock.mockResolvedValue({ height: 100 });

      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op) => ({
        hash: op.hash,
        type: op.type,
        blockHeight: op.height,
        blockHash: "0xblock",
        fee: new BigNumber(21000),
        value: new BigNumber("8000000"),
        senders: ["0xabc"],
        recipients: ["0xdef"],
        date: new Date("2024-01-15"),
        extra: {
          assetReference: "0xusdc",
          assetOwner: "accId",
          feePayer: `${currency.id}_addr_pure_token`,
        },
      }));

      buildSubAccountsMock.mockReturnValue([
        {
          id: `${currency.id}_tokenAcc1`,
          type: "TokenAccount",
          operations: [
            {
              hash: txHash,
              type: "OUT",
              accountId: `${currency.id}_tokenAcc1`,
              id: `accId_${txHash}_OUT`,
              value: new BigNumber("8000000"),
              fee: new BigNumber(0),
            },
          ],
        },
      ]);
      inferSubOperationsMock.mockImplementation((hash: string) =>
        hash === txHash
          ? [
              {
                hash: txHash,
                type: "OUT",
                accountId: `${currency.id}_tokenAcc1`,
                id: `accId_${txHash}_OUT`,
                value: new BigNumber("8000000"),
                fee: new BigNumber(0),
              },
            ]
          : [],
      );
      cleanedOperationMock.mockImplementation((op: any) => op);
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr_pure_token`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations).toHaveLength(1);
      const topOp = result.operations?.[0];
      expect(topOp?.hash).toBe(txHash);
      expect(topOp?.type).toBe("FEES");
      expect(topOp?.value?.toFixed()).toBe("21000");
      expect(topOp?.fee?.toFixed()).toBe("21000");
      expect(topOp?.subOperations).toHaveLength(1);
      expect(topOp?.subOperations?.[0]?.type).toBe("OUT");
      expect(topOp?.subOperations?.[0]?.value?.toFixed()).toBe("8000000");
    });

    test("buildOneParentOpPerHash: token-only hash with a zero fee produces a NONE parent, not a 0-fee FEES row", async () => {
      const txHash = "gasless-erc20-hash";
      const tokenOpFromList = { hash: txHash, type: "OUT", height: 20, tx: { failed: false } };

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [tokenOpFromList] });
      lastBlockMock.mockResolvedValue({ height: 100 });

      // Account is the fee payer, but the fee is zero (energy/bandwidth fully covered).
      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op) => ({
        hash: op.hash,
        type: op.type,
        blockHeight: op.height,
        blockHash: "0xblock",
        fee: new BigNumber(0),
        value: new BigNumber("8000000"),
        senders: ["0xabc"],
        recipients: ["0xdef"],
        date: new Date("2024-01-15"),
        extra: {
          assetReference: "0xusdc",
          assetOwner: "accId",
          feePayer: `${currency.id}_addr_gasless_token`,
        },
      }));

      buildSubAccountsMock.mockReturnValue([
        {
          id: `${currency.id}_tokenAcc1`,
          type: "TokenAccount",
          operations: [
            {
              hash: txHash,
              type: "OUT",
              accountId: `${currency.id}_tokenAcc1`,
              id: `accId_${txHash}_OUT`,
              value: new BigNumber("8000000"),
              fee: new BigNumber(0),
            },
          ],
        },
      ]);
      inferSubOperationsMock.mockImplementation((hash: string) =>
        hash === txHash
          ? [
              {
                hash: txHash,
                type: "OUT",
                accountId: `${currency.id}_tokenAcc1`,
                id: `accId_${txHash}_OUT`,
                value: new BigNumber("8000000"),
                fee: new BigNumber(0),
              },
            ]
          : [],
      );
      cleanedOperationMock.mockImplementation((op: any) => op);
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr_gasless_token`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations).toHaveLength(1);
      const topOp = result.operations?.[0];
      expect(topOp?.hash).toBe(txHash);
      expect(topOp?.type).toBe("NONE");
      expect(topOp?.value?.toFixed()).toBe("0");
      // The token leg still hangs off the (now hidden) parent.
      expect(topOp?.subOperations).toHaveLength(1);
      expect(topOp?.subOperations?.[0]?.type).toBe("OUT");
      expect(topOp?.subOperations?.[0]?.value?.toFixed()).toBe("8000000");
    });

    describe("tokenOptParentRow", () => {
      const address = `${currency.id}_addr_opt`;

      async function syncTokenOnlyTx(
        type: string,
        {
          tokenOptParentRow,
          hasFailed = false,
        }: { tokenOptParentRow?: boolean; hasFailed?: boolean },
      ) {
        getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
        extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
        listOperationsMock.mockResolvedValue({
          items: [{ hash: "opt-hash", type, height: 20, tx: { failed: hasFailed } }],
        });
        lastBlockMock.mockResolvedValue({ height: 100 });
        adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op) => ({
          hash: op.hash,
          type: op.type,
          blockHeight: op.height,
          blockHash: "0xblock",
          fee: new BigNumber(12),
          value: new BigNumber(0),
          senders: [address],
          recipients: [],
          date: new Date("2024-01-15"),
          hasFailed,
          extra: { assetReference: "USD", assetOwner: "rIssuer", feePayer: address },
        }));
        buildSubAccountsMock.mockReturnValue([]);
        inferSubOperationsMock.mockReturnValue([]);
        cleanedOperationMock.mockImplementation((op: any) => op);
        mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);
        getBridgeApiMock.mockImplementationOnce(() => ({
          ...defaultBridgeApi(),
          tokenOptParentRow,
        }));

        const getShape = genericGetAccountShape(network, currency.id);
        const result = await getShape(
          { address, initialAccount: undefined, currency, derivationMode: "" } as any,
          { paginationConfig: {} as any },
        );

        return result.operations ?? [];
      }

      it.each(["OPT_IN", "OPT_OUT", "OPT_EDIT"])(
        "gives a token-only %s its own type on the parent row, worth the fee",
        async type => {
          const [parent, ...rest] = await syncTokenOnlyTx(type, { tokenOptParentRow: true });

          expect(rest).toHaveLength(0);
          expect(parent).toMatchObject({ type, id: `accId-opt-hash-${type}` });
          expect(parent.value?.toFixed()).toBe("12");
        },
      );

      it.each(["OPT_IN", "OPT_OUT", "OPT_EDIT"])(
        "sends a token-only %s parent row to the token issuer",
        async type => {
          const [parent] = await syncTokenOnlyTx(type, { tokenOptParentRow: true });

          expect(parent.recipients).toEqual(["rIssuer"]);
        },
      );

      it("sends a FEES parent row to the asset code for a family that does not opt in", async () => {
        const [parent] = await syncTokenOnlyTx("OPT_IN", {});

        expect(parent.recipients).toEqual(["USD"]);
      });

      it("keeps a failed opt-in a failed OPT_IN", async () => {
        const [parent] = await syncTokenOnlyTx("OPT_IN", {
          tokenOptParentRow: true,
          hasFailed: true,
        });

        expect(parent).toMatchObject({ type: "OPT_IN", hasFailed: true });
        expect(parent.value?.toFixed()).toBe("12");
      });

      it("keeps a FEES parent row for a family that does not opt in, as a Stellar trust-line change", async () => {
        const [parent] = await syncTokenOnlyTx("OPT_IN", {});

        expect(parent.type).toBe("FEES");
        expect(parent.value?.toFixed()).toBe("12");
      });

      it("keeps a FEES parent row for a token send", async () => {
        const [parent] = await syncTokenOnlyTx("OUT", { tokenOptParentRow: true });

        expect(parent.type).toBe("FEES");
      });

      it.each(["OPT_IN", "OPT_OUT", "OPT_EDIT"])("keeps a %s off its token account", async type => {
        await syncTokenOnlyTx(type, { tokenOptParentRow: true });

        expect(buildSubAccountsMock.mock.lastCall?.[0].operations).toEqual([]);
      });
    });

    test("buildOneParentOpPerHash: native op with same hash as token uses native as parent with subOperations", async () => {
      const txHash = "native-and-token-hash";
      const nativeOpFromList = { hash: txHash, type: "OUT", height: 18, tx: { failed: false } };
      const tokenOpFromList = { hash: txHash, type: "OUT", height: 18, tx: { failed: false } };

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [nativeOpFromList, tokenOpFromList] });
      lastBlockMock.mockResolvedValue({ height: 100 });

      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op) => {
        if (op === tokenOpFromList) {
          return {
            hash: op.hash,
            type: op.type,
            blockHeight: op.height,
            blockHash: "0xblock",
            fee: new BigNumber(21000),
            value: new BigNumber("1000000"),
            senders: ["0xabc"],
            recipients: ["0xdef"],
            date: new Date("2024-01-15"),
            extra: { assetReference: "0xusdc", assetOwner: "accId" },
          };
        }
        return {
          hash: op.hash,
          type: op.type,
          blockHeight: op.height,
          blockHash: "0xblock",
          fee: new BigNumber(21000),
          value: new BigNumber(1e18),
          senders: ["0xabc"],
          recipients: ["0xdef"],
          date: new Date("2024-01-15"),
          extra: {},
        };
      });

      buildSubAccountsMock.mockReturnValue([
        {
          id: `${currency.id}_tokenAcc1`,
          type: "TokenAccount",
          operations: [
            {
              hash: txHash,
              type: "OUT",
              accountId: `${currency.id}_tokenAcc1`,
              id: `accId_${txHash}_OUT`,
              value: new BigNumber("1000000"),
              fee: new BigNumber(0),
            },
          ],
        },
      ]);
      inferSubOperationsMock.mockImplementation((hash: string) =>
        hash === txHash
          ? [
              {
                hash: txHash,
                type: "OUT",
                accountId: `${currency.id}_tokenAcc1`,
                id: `accId_${txHash}_OUT`,
                value: new BigNumber("1000000"),
                fee: new BigNumber(0),
              },
            ]
          : [],
      );
      cleanedOperationMock.mockImplementation((op: any) => op);
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr_native_token`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations).toHaveLength(1);
      const topOp = result.operations?.[0];
      expect(topOp?.hash).toBe(txHash);
      expect(topOp?.type).toBe("OUT");
      expect(topOp?.value?.toFixed()).toBe((1e18).toString());
      expect(topOp?.subOperations).toHaveLength(1);
      expect(topOp?.subOperations?.[0]?.value?.toFixed()).toBe("1000000");
    });

    test("buildOneParentOpPerHash: self-send (same hash IN + OUT) emits 2 parent operations", async () => {
      const txHash = "self-send-hash";
      const inOpFromList = { hash: txHash, type: "IN", height: 20, tx: { failed: false } };
      const outOpFromList = { hash: txHash, type: "OUT", height: 20, tx: { failed: false } };

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [inOpFromList, outOpFromList] });
      lastBlockMock.mockResolvedValue({ height: 100 });

      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op: any) => {
        return {
          hash: op.hash,
          type: op.type,
          blockHeight: op.height,
          blockHash: "0xblock",
          fee: new BigNumber(21000),
          value: new BigNumber("1"),
          senders: ["0xabc"],
          recipients: ["0xabc"],
          date: new Date("2024-01-15"),
          extra: {},
        };
      });

      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      cleanedOperationMock.mockImplementation((op: any) => op);
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr_self_send`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations).toHaveLength(2);
      const types = result.operations?.map(o => o.type) ?? [];
      expect(types).toContain("IN");
      expect(types).toContain("OUT");
      expect(result.operations?.[0]?.hash).toBe(txHash);
      expect(result.operations?.[1]?.hash).toBe(txHash);
    });

    test("internal vs non-internal ops are partitioned and internal attached to correct parent", async () => {
      const parentHash = "parent-h";
      const nativeOp = {
        hash: parentHash,
        type: "OUT",
        height: 10,
        tx: { failed: false },
      };
      const internalOp = {
        hash: parentHash,
        type: "IN",
        height: 10,
        tx: { failed: false },
        details: { ledgerOpType: "IN" },
      };

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [nativeOp, internalOp] });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 100 });

      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op: any) => {
        if (op.hash === parentHash && op.type === "IN") {
          return {
            hash: op.hash,
            type: op.type,
            blockHeight: op.height,
            extra: { internal: true },
          };
        }
        return {
          hash: op.hash,
          type: op.type,
          blockHeight: op.height,
          extra: {},
        };
      });

      cleanedOperationMock.mockImplementation((op: any) => op);
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);
      inferSubOperationsMock.mockReturnValue([]);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr_partition`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations).toHaveLength(1);
      expect(result.operations?.[0]?.internalOperations).toHaveLength(1);
      expect(result.operations?.[0]?.internalOperations?.[0]?.extra).toHaveProperty(
        "internal",
        true,
      );
    });

    test("internal operations are correctly attached to parent operations with matching hash", async () => {
      const parentOpHash = "parent-hash-123";
      const parentOp = {
        hash: parentOpHash,
        type: "OUT",
        height: 15,
        tx: { failed: false },
      };
      const internalOp = {
        hash: parentOpHash, // Same hash as parent
        type: "IN",
        height: 15,
        tx: { failed: false },
        details: {
          ledgerOpType: "IN",
        },
      };

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [parentOp, internalOp], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 123 });

      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op) => {
        if (op.hash === parentOpHash && op.type === "IN") {
          // This is the internal operation
          return {
            hash: op.hash,
            type: op.type,
            blockHeight: op.height,
            extra: { internal: true },
          };
        }
        // This is the parent operation
        return {
          hash: op.hash,
          type: op.type,
          blockHeight: op.height,
          extra: {},
        };
      });

      cleanedOperationMock.mockImplementation(operation => operation);
      mergeOpsMock.mockImplementation((_oldOps, newOps) => newOps);
      inferSubOperationsMock.mockReturnValue([]);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr3`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations).toHaveLength(1);
      const operation = result.operations?.[0];
      expect(operation?.hash).toBe(parentOpHash);
      expect(operation?.type).toBe("OUT");
      expect(operation?.internalOperations).toBeDefined();
      expect(operation?.internalOperations).toHaveLength(1);
      const attachedInternalOp = operation?.internalOperations?.[0];
      expect(attachedInternalOp?.hash).toBe(parentOpHash);
      expect(attachedInternalOp?.type).toBe("IN");
      expect((attachedInternalOp as any)?.extra?.internal).toBe(true);
    });

    test("two internal transfers to the account in one transaction get distinct ids", async () => {
      const hash = "two-internal-ins";
      const parentOp = { hash, type: "OUT", height: 20, tx: { failed: false } };
      const internalIn = (value: number) => ({
        hash,
        type: "IN",
        height: 20,
        value,
        tx: { failed: false },
      });

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({
        items: [parentOp, internalIn(1), internalIn(2)],
        next: undefined,
      });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 123 });
      adaptCoreOperationToLiveOperationMock.mockImplementation((accountId, op: any) => ({
        id: `${accountId}-${op.hash}-${op.type}`,
        accountId,
        hash: op.hash,
        type: op.type,
        value: new BigNumber(op.value ?? 0),
        blockHeight: op.height,
        extra: op.type === "IN" ? { internal: true } : {},
      }));
      cleanedOperationMock.mockImplementation(operation => operation);
      mergeOpsMock.mockImplementation((_oldOps, newOps) => newOps);
      inferSubOperationsMock.mockReturnValue([]);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr_two_internal`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const internalOperations = result.operations?.[0]?.internalOperations ?? [];
      const [firstId, secondId] = internalOperations.map(op => op.id);
      expect(internalOperations.map(op => op.value.toNumber())).toEqual([1, 2]);
      expect(secondId).toBe(`${firstId}-i1`);
    });

    test("buildParentOperations: subOperations match inferSubOperations for a large account, order included", async () => {
      // Real inferSubOperations used as the oracle for what the (mocked) index-based path should
      // produce -- a full scan by construction cannot drift from itself, so this proves the
      // getAccountShape wiring rather than re-testing inferSubOperations.
      const { inferSubOperations: realInferSubOperations } = jest.requireActual(
        "@ledgerhq/ledger-wallet-framework/serialization",
      );

      const TX_COUNT = 60;
      const SUB_ACCOUNT_COUNT = 6;
      const hashes = Array.from({ length: TX_COUNT }, (_, i) => `large-tx-${i}`);
      const pendingOnlyHash = "large-tx-pending-only";
      const allTxHashes = [...hashes, pendingOnlyHash];

      // Interleaved on purpose: a given hash's sub-operations come from more than one sub-account
      // -- exactly what a regression to a naive per-item scan or a wrongly-ordered index would get
      // wrong. One hash only has a pendingOperations entry: a confirmed parent links confirmed token
      // rows only, so that one must come out with none.
      const subAccounts = Array.from({ length: SUB_ACCOUNT_COUNT }, (_, subIndex) => {
        const operations = hashes
          .filter((_, i) => i % SUB_ACCOUNT_COUNT === subIndex || i % 3 === 0)
          .map(hash => ({
            hash,
            type: "OUT",
            accountId: `tokenAcc${subIndex}`,
            id: `tokenAcc${subIndex}_${hash}_OUT`,
            value: new BigNumber(1),
            fee: new BigNumber(0),
          }));
        const pendingOperations =
          subIndex === 0
            ? [
                {
                  hash: pendingOnlyHash,
                  type: "OUT",
                  accountId: "tokenAcc0",
                  id: `tokenAcc0_${pendingOnlyHash}_OUT`,
                  value: new BigNumber(1),
                  fee: new BigNumber(0),
                },
              ]
            : [];
        return {
          id: `tokenAcc${subIndex}`,
          type: "TokenAccount",
          operations,
          pendingOperations,
        };
      });

      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({
        items: allTxHashes.map(hash => ({ hash, type: "OUT", height: 1, tx: { failed: false } })),
      });
      lastBlockMock.mockResolvedValue({ height: 100 });
      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId, op: any) => ({
        hash: op.hash,
        type: op.type,
        blockHeight: op.height,
        blockHash: "0xblock",
        fee: new BigNumber(21000),
        value: new BigNumber(1),
        senders: ["0xabc"],
        recipients: ["0xdef"],
        date: new Date("2024-01-15"),
        extra: {},
      }));
      buildSubAccountsMock.mockReturnValue(subAccounts);
      inferSubOperationsMock.mockImplementation((hash: string, accounts: any[]) =>
        realInferSubOperations(hash, accounts),
      );
      cleanedOperationMock.mockImplementation((op: any) => op);
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: `${currency.id}_addr_large`,
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const confirmedSubAccounts = subAccounts.map(sa => ({ ...sa, pendingOperations: [] }));
      expect(result.operations).toHaveLength(allTxHashes.length);
      for (const parentOp of result.operations ?? []) {
        const expectedSubOps = realInferSubOperations(parentOp.hash, confirmedSubAccounts);
        expect(parentOp.subOperations?.map((o: any) => o.id)).toEqual(
          expectedSubOps.map((o: any) => o.id),
        );
      }

      // Dedicated check for the pending-only hash: its sole token row lives only in
      // tokenAcc0.pendingOperations, which a confirmed parent does not link.
      const pendingOnlyParent = result.operations?.find(op => op.hash === pendingOnlyHash);
      expect(pendingOnlyParent?.subOperations).toEqual([]);
    });
  });

  describe("chain-specific account shape contribution", () => {
    const network = "mainnet";
    const currency = { id: "familyx", name: "FamilyX" };

    beforeEach(() => {
      // Opted in here rather than in `defaultBridgeApi`, matching `getAccountReadiness` above: no
      // family declares this hook, so the default bridge must keep modelling one that does not —
      // and declaring it there makes every unrelated suite spend a `getAccountInfo` call.
      getBridgeApiMock.mockImplementation(() => ({
        ...defaultBridgeApi(),
        buildAccountShape: (...a: any[]) => buildAccountShapeMock(...a),
      }));
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    afterEach(() => {
      getBridgeApiMock.mockImplementation(defaultBridgeApi);
    });

    test("spreads a family-contributed account shape into the synced account", async () => {
      buildAccountShapeMock.mockResolvedValueOnce({ familyResources: { energy: "1200" } });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(buildAccountShapeMock).toHaveBeenCalledWith("addr1", undefined);
      expect((result as any).familyResources).toEqual({ energy: "1200" });
    });

    test("hands the coin module's getAccountInfo metadata to the family mapper", async () => {
      // ADR-045: the framework makes the standard call; the family decides what the metadata feeds.
      const accountInfo = { type: "familyx", meterLimit: 5000, meterA: 1200, meterB: 600 };
      getAccountInfoMock.mockResolvedValueOnce(accountInfo);
      buildAccountShapeMock.mockImplementationOnce((_address: string, info: any) => ({
        familyResources: { a: String(info.meterA), b: String(info.meterB) },
      }));

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr3", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(getAccountInfoMock).toHaveBeenCalledWith(expect.anything(), "addr3");
      expect(buildAccountShapeMock).toHaveBeenCalledWith("addr3", accountInfo);
      expect((result as any).familyResources).toEqual({ a: "1200", b: "600" });
    });

    test("syncs unchanged when the family contributes no shape", async () => {
      buildAccountShapeMock.mockResolvedValueOnce(undefined);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr2", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(buildAccountShapeMock).toHaveBeenCalledWith("addr2", undefined);
      expect(result.balance).toBeDefined();
      expect((result as any).familyResources).toBeUndefined();
    });

    test("fails the sync on a sync hash lookup error, without leaving the family shape's rejection unhandled", async () => {
      // The family shape is requested before `getSyncHash` is awaited and only collected by the
      // later `Promise.all`; when the hash lookup fails first, that `Promise.all` is never reached.
      const unhandled = jest.fn();
      process.on("unhandledRejection", unhandled);
      try {
        buildAccountShapeMock.mockRejectedValueOnce(new Error("shape failed"));
        getSyncHashMock.mockReturnValueOnce(
          new Promise((_, reject) => setTimeout(() => reject(new Error("hash failed")), 20)),
        );

        const getShape = genericGetAccountShape(network, currency.id);
        await expect(
          getShape(
            { address: "addr5", initialAccount: undefined, currency, derivationMode: "" } as any,
            { paginationConfig: {} as any },
          ),
        ).rejects.toThrow("hash failed");
        // Node reports an unhandled rejection once the microtask queue has drained.
        await new Promise(resolve => setImmediate(resolve));
      } finally {
        process.off("unhandledRejection", unhandled);
      }

      expect(unhandled).not.toHaveBeenCalled();
    });

    test("does not spend a getAccountInfo network call when the family declares no mapper", async () => {
      getBridgeApiMock.mockImplementationOnce(() => ({
        getTokenFromAsset: getTokenFromAssetMock,
        refreshOperations: (...a: any[]) => refreshOperationsMock(...a),
      }));

      const getShape = genericGetAccountShape(network, currency.id);
      await getShape(
        { address: "addr4", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(getAccountInfoMock).not.toHaveBeenCalled();
    });

    test("propagates a synchronous throw from the chain-specific hook (e.g. stellar's burn-address guard)", async () => {
      const burnAddressError = new Error("burn address");
      chainSpecificGetAccountShapeMock.mockImplementationOnce(() => {
        throw burnAddressError;
      });

      const getShape = genericGetAccountShape(network, currency.id);

      await expect(
        getShape(
          {
            address: "burn_addr",
            initialAccount: undefined,
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        ),
      ).rejects.toThrow(burnAddressError);
    });

    test("fails the sync when the family mapper rejects, rather than persisting a partial account", async () => {
      buildAccountShapeMock.mockRejectedValueOnce(new Error("trongrid down"));

      const getShape = genericGetAccountShape(network, currency.id);

      await expect(
        getShape(
          { address: "addr5", initialAccount: undefined, currency, derivationMode: "" } as any,
          { paginationConfig: {} as any },
        ),
      ).rejects.toThrow("trongrid down");
    });

    test("keeps operations and syncHash when the family hook collides with them", async () => {
      // Give the framework a real, non-empty `operations` result so a family-contributed
      // `operations: []` collision is actually observable (both would otherwise be `[]`).
      listOperationsMock.mockResolvedValueOnce({
        items: [{ hash: "opA", type: "OUT", tx: { failed: false } }],
        next: undefined,
      });
      adaptCoreOperationToLiveOperationMock.mockImplementationOnce((_accId: string, op: any) => ({
        hash: op.hash,
        type: op.type,
        blockHeight: 5,
        extra: {},
      }));
      buildAccountShapeMock.mockResolvedValueOnce({
        operations: [],
        syncHash: "hijacked",
        familyOwnedField: "kept",
      });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr3", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations).not.toEqual([]);
      expect((result as any).syncHash).toBe("sync-hash");
      expect((result as any).familyOwnedField).toBe("kept");
    });
  });

  describe("xpub (account public key)", () => {
    const network = "mainnet";
    const currency = { id: "tezos", name: "Tezos" };

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    test("stores the device public key from info.rest.publicKey", async () => {
      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: "tz1address",
          initialAccount: undefined,
          currency,
          derivationMode: "",
          rest: { publicKey: "edpkPUBLICKEY" },
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.xpub).toBe("edpkPUBLICKEY");
    });

    test("preserves the stored xpub on a device-less resync (no rest)", async () => {
      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: "tz1address",
          initialAccount: {
            xpub: "edpkPUBLICKEY",
            operations: [],
            pendingOperations: [],
            blockHeight: 0,
          },
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      // Never clobbered back to the address.
      expect(result.xpub).toBe("edpkPUBLICKEY");
    });

    test("treats an empty-string device publicKey as absent (does not store a blank xpub)", async () => {
      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: "tz1address",
          initialAccount: undefined,
          currency,
          derivationMode: "",
          rest: { publicKey: "" },
        } as any,
        { paginationConfig: {} as any },
      );

      // "" must fall through to the address, never be stored as the xpub.
      expect(result.xpub).toBe("tz1address");
    });

    test("falls back to the address pre-heal (no rest, no stored xpub)", async () => {
      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: "tz1address",
          initialAccount: undefined,
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.xpub).toBe("tz1address");
    });

    describe("with an address lookup", () => {
      const withLookup = () => ({
        ...defaultBridgeApi(),
        addressLookup: { getAddresses: jest.fn(), keyControlsAccount: jest.fn() },
      });

      test("stores no xpub when every account shares the seed key", async () => {
        getBridgeApiMock.mockImplementationOnce(withLookup);

        const getShape = genericGetAccountShape(network, currency.id);
        const result = await getShape(
          {
            address: "0.0.1",
            initialAccount: { xpub: "shared", operations: [], pendingOperations: [] },
            currency: { id: "hedera", name: "Hedera" },
            derivationMode: "hederaBip44",
            rest: { publicKey: "shared" },
          } as any,
          { paginationConfig: {} as any },
        );

        expect(result.xpub).toBeUndefined();
      });

      test("stores the xpub when the derivation path is per account", async () => {
        getBridgeApiMock.mockImplementationOnce(withLookup);

        const getShape = genericGetAccountShape(network, currency.id);
        const result = await getShape(
          {
            address: "tz1address",
            initialAccount: undefined,
            currency,
            derivationMode: "",
            rest: { publicKey: "edpkPUBLICKEY" },
          } as any,
          { paginationConfig: {} as any },
        );

        expect(result.xpub).toBe("edpkPUBLICKEY");
      });
    });
  });

  describe("account id keyed on the public key (accountIdFromPublicKey)", () => {
    const network = "mainnet";
    const PUBLIC_KEY = "02aaaa";
    const ADDRESS = "SP_ADDRESS";

    beforeEach(() => {
      (encodeAccountId as jest.Mock).mockImplementation(
        jest.requireActual("@ledgerhq/ledger-wallet-framework/account/index").encodeAccountId,
      );
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    afterEach(() => {
      (encodeAccountId as jest.Mock).mockImplementation(() => "accId");
    });

    const optedIn = () => ({ ...defaultBridgeApi(), accountIdFromPublicKey: true });

    test("keys a scanned account on the device public key", async () => {
      getBridgeApiMock.mockImplementationOnce(optedIn);

      const getShape = genericGetAccountShape(network, "stacks");
      const result = await getShape(
        {
          address: ADDRESS,
          initialAccount: undefined,
          currency: { id: "stacks", name: "Stacks" },
          derivationMode: "",
          rest: { publicKey: PUBLIC_KEY },
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.id).toBe(`js:2:stacks:${PUBLIC_KEY}:`);
    });

    test("keeps the stored account id on sync, whatever public key the device reports", async () => {
      getBridgeApiMock.mockImplementationOnce(optedIn);

      const getShape = genericGetAccountShape(network, "stacks");
      const result = await getShape(
        {
          address: ADDRESS,
          initialAccount: {
            id: `js:2:stacks:${ADDRESS}:`,
            operations: [],
            pendingOperations: [],
            blockHeight: 0,
          },
          currency: { id: "stacks", name: "Stacks" },
          derivationMode: "",
          rest: { publicKey: PUBLIC_KEY },
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.id).toBe(`js:2:stacks:${ADDRESS}:`);
    });

    test("keys a family that does not opt in on its address", async () => {
      const getShape = genericGetAccountShape(network, "tezos");
      const result = await getShape(
        {
          address: "tz1address",
          initialAccount: undefined,
          currency: { id: "tezos", name: "Tezos" },
          derivationMode: "",
          rest: { publicKey: "edpkPUBLICKEY" },
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result.id).toBe("js:2:tezos:tz1address:");
    });
  });

  describe("evm", () => {
    const network = "mainnet";
    const currency = { id: "evm", name: "EVM" };
    const txHash = "0xspec";

    const realAdaptCoreOp = (
      jest.requireActual("../utils") as {
        adaptCoreOperationToLiveOperation: (a: string, o: unknown) => unknown;
      }
    ).adaptCoreOperationToLiveOperation;

    function toCoreOp(op: {
      type: string;
      senders: string[];
      recipients: string[];
      value: number | string;
      fee: number | string;
      asset?: { type: "native" } | { type: string; assetReference?: string; assetOwner?: string };
      feesPayer?: string;
      internal?: boolean;
    }) {
      const details =
        op.asset?.type !== "native" && op.asset && "assetReference" in op.asset
          ? {
              assetAmount: String(op.value),
              ledgerOpType: op.type,
              assetSenders: op.senders,
              assetRecipients: op.recipients,
              ...(op.internal ? { internal: true } : {}),
            }
          : op.internal
            ? { internal: true }
            : undefined;
      return {
        type: op.type,
        senders: op.senders,
        recipients: op.recipients,
        value: BigInt(op.value),
        asset: op.asset ?? { type: "native" },
        tx: {
          hash: txHash,
          fees: BigInt(op.fee),
          feesPayer: op.feesPayer,
          failed: false,
          block: { hash: "0xblock", height: 100 },
          date: new Date("2025-02-20"),
        },
        ...(details ? { details } : {}),
      };
    }

    function setupSpecTest() {
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      lastBlockMock.mockResolvedValue({ height: 100 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);
      cleanedOperationMock.mockImplementation((op: any) => op);
      mergeSubAccountsMock.mockImplementation((_old: any[], newSub: any[]) => newSub);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});
      adaptCoreOperationToLiveOperationMock.mockImplementation(
        realAdaptCoreOp as typeof adaptCoreOperationToLiveOperationMock,
      );
    }

    function createGetShape() {
      return genericGetAccountShape(network, currency.id);
    }

    async function runGetShape(address: string) {
      const getShape = createGetShape();
      return getShape({ address, initialAccount: undefined, currency, derivationMode: "" } as any, {
        paginationConfig: {} as any,
      });
    }

    function mockNoSubAccounts() {
      buildSubAccountsMock.mockReturnValue([]);
    }

    function mockNoInferSubOps() {
      inferSubOperationsMock.mockReturnValue([]);
    }

    function mockInferSubOpsByHash() {
      inferSubOperationsMock.mockImplementation((hash: string, subAccounts: any[]) =>
        (subAccounts?.[0]?.operations ?? []).filter((o: any) => o.hash === hash),
      );
    }

    function mockErc20SubAccounts(
      contractAddress: string,
      opMap?: (ops: any[], owner: string) => any[],
    ) {
      buildSubAccountsMock.mockImplementation((_context: any) => {
        const ops = _context.operations as any[];
        if (!ops?.length) return [];
        const owner = ops[0].extra?.assetOwner ?? "";
        const tokenAccId = `accId_${owner}_${contractAddress}`;
        const defaultOps = ops.map((o: any) => ({
          ...o,
          accountId: tokenAccId,
          value: new BigNumber(o.value?.toString() ?? o.extra?.assetAmount ?? 0),
          type: o.extra?.ledgerOpType ?? o.type,
        }));
        return [
          {
            id: tokenAccId,
            type: "TokenAccount",
            parentId: "accId",
            token: { contractAddress },
            operations: opMap ? opMap(ops, owner) : defaultOps,
          } as any,
        ];
      });
    }

    test("balance reflects only available native; delegated tracked in stakingResources", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      // extractBalance returns the primary native row (available only)
      extractBalanceMock.mockReturnValue({ value: 100n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 100n },
        {
          // value (75n) intentionally differs from stake.amount (50n) to verify
          // that delegatedAmountForStakingResources uses stake.amount, not b.value
          asset: { type: "native" },
          value: 75n,
          stake: {
            uid: "s1",
            address: "0xabc",
            delegate: "0xvalidator",
            state: "active",
            asset: { type: "native" },
            amount: 50n,
          },
        },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      const getShape = genericGetAccountShape("mainnet", "celo");
      const result = await getShape(
        {
          address: "0xtest",
          initialAccount: undefined,
          currency: { id: "celo", name: "Celo", family: "evm" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      // balance = available native only (not 100 + 75); staked lives in stakingResources
      expect(result.balance).toEqual(new BigNumber(100));
      expect(result.spendableBalance).toEqual(new BigNumber(100));
      // delegatedBalance and delegation.amount must use stake.amount (50), not b.value (75)
      expect((result as any).stakingResources?.delegatedBalance).toEqual(new BigNumber(50));
      expect((result as any).stakingResources?.delegations[0]?.amount).toEqual(new BigNumber(50));
    });

    test("does not double count when stake metadata is on primary native row", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      // extractBalance returns the single native row (value: 100n)
      extractBalanceMock.mockReturnValue({ value: 100n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        {
          // stake.amount (80n) differs from value (100n) — delegatedAmountForStakingResources
          // must use stake.amount, and the account balance must NOT double-count
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "s1",
            address: "tz1abc",
            delegate: "tz1validator",
            state: "active",
            asset: { type: "native" },
            amount: 80n,
          },
        },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      const getShape = genericGetAccountShape("mainnet", "tezos");
      const result = await getShape(
        {
          address: "tz1test",
          initialAccount: undefined,
          currency: { id: "tezos", name: "Tezos", family: "tezos" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      // balance = available native only; stake.amount does not inflate it
      expect(result.balance).toEqual(new BigNumber(100));
      expect(result.spendableBalance).toEqual(new BigNumber(100));
      // delegatedBalance and delegation.amount use stake.amount (80), not b.value (100)
      expect((result as any).stakingResources?.delegatedBalance).toEqual(new BigNumber(80));
      expect((result as any).stakingResources?.delegations[0]?.amount).toEqual(new BigNumber(80));
    });

    test("maps an activating stake to a delegation with status 'activating'", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 100n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 100n },
        {
          asset: { type: "native" },
          value: 75n,
          stake: {
            uid: "s1",
            address: "0xabc",
            delegate: "0xvalidator",
            state: "activating",
            asset: { type: "native" },
            amount: 75n,
          },
        },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      const getShape = genericGetAccountShape("mainnet", "monad");
      const result = await getShape(
        {
          address: "0xtest",
          initialAccount: undefined,
          currency: { id: "monad", name: "Monad", family: "evm" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect((result as any).stakingResources?.delegations).toStrictEqual([
        expect.objectContaining({
          validatorAddress: "0xvalidator",
          amount: new BigNumber(75),
          status: "activating",
        }),
      ]);
    });

    test("propagates stake.details.shares to delegation.shares as BigNumber, omits when absent", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 200n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 200n },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "s-shares",
            address: "0xabc",
            delegate: "0xvalidator",
            state: "active",
            asset: { type: "native" },
            amount: 100n,
            details: { shares: 999n },
          },
        },
        {
          asset: { type: "native" },
          value: 50n,
          stake: {
            uid: "s-noshares",
            address: "0xabc",
            delegate: "0xvalidator2",
            state: "active",
            asset: { type: "native" },
            amount: 50n,
          },
        },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      const getShape = genericGetAccountShape("mainnet", "zero_gravity");
      const result = await getShape(
        {
          address: "0xtest",
          initialAccount: undefined,
          currency: { id: "zero_gravity", name: "0G", family: "evm" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(result).toEqual(
        expect.objectContaining({
          stakingResources: expect.objectContaining({
            delegations: [
              {
                positionId: "s-shares",
                validatorAddress: "0xvalidator",
                amount: new BigNumber(100),
                pendingRewards: new BigNumber(0),
                status: "bonded",
                shares: new BigNumber(999),
              },
              {
                positionId: "s-noshares",
                validatorAddress: "0xvalidator2",
                amount: new BigNumber(50),
                pendingRewards: new BigNumber(0),
                status: "bonded",
              },
            ],
          }),
        }),
      );
    });

    test("derives delegation.status from stake.details.status, allow-listing only unbonding/unbonded", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 500n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 500n },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "s-bonded",
            address: "cosmos1a",
            delegate: "cosmosvaloper1",
            state: "active",
            asset: { type: "native" },
            amount: 100n,
            details: { status: "bonded" },
          },
        },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "s-unbonding",
            address: "cosmos1a",
            delegate: "cosmosvaloper2",
            state: "active",
            asset: { type: "native" },
            amount: 100n,
            details: { status: "unbonding" },
          },
        },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "s-unbonded",
            address: "cosmos1a",
            delegate: "cosmosvaloper3",
            state: "active",
            asset: { type: "native" },
            amount: 100n,
            details: { status: "unbonded" },
          },
        },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "s-unspecified",
            address: "cosmos1a",
            delegate: "cosmosvaloper4",
            state: "active",
            asset: { type: "native" },
            amount: 100n,
            // runtime-only value from the chain's BOND_STATUS_UNSPECIFIED, must not reach status
            details: { status: "unspecified" },
          },
        },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "s-no-details",
            address: "cosmos1a",
            delegate: "cosmosvaloper5",
            state: "active",
            asset: { type: "native" },
            amount: 100n,
          },
        },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "s-activating-unbonding",
            address: "cosmos1a",
            delegate: "cosmosvaloper6",
            state: "activating",
            asset: { type: "native" },
            amount: 100n,
            // state precedes details.status: an activating stake stays "activating"
            details: { status: "unbonding" },
          },
        },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      const getShape = genericGetAccountShape("mainnet", "cosmos");
      const result = await getShape(
        {
          address: "cosmos1a",
          initialAccount: undefined,
          currency: { id: "cosmos", name: "Cosmos", family: "cosmos" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const statuses = (result as any).stakingResources?.delegations.map((d: any) => ({
        validatorAddress: d.validatorAddress,
        status: d.status,
      }));
      expect(statuses).toEqual([
        { validatorAddress: "cosmosvaloper1", status: "bonded" },
        { validatorAddress: "cosmosvaloper2", status: "unbonding" },
        { validatorAddress: "cosmosvaloper3", status: "unbonded" },
        { validatorAddress: "cosmosvaloper4", status: "bonded" },
        { validatorAddress: "cosmosvaloper5", status: "bonded" },
        { validatorAddress: "cosmosvaloper6", status: "activating" },
      ]);
    });

    test("maps stake.uid and the details bag onto StakingPositionDetails, and keeps undelegated stakes", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 200n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 200n },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "StakeAcc1",
            address: "sol1",
            delegate: "validator1",
            state: "active",
            asset: { type: "native" },
            amount: 90n,
            details: {
              activeAmount: 90,
              inactiveAmount: 0,
              withdrawableAmount: 5,
              lockedReserve: 2_282_880,
              canStake: true,
              canWithdraw: true,
            },
          },
        },
        {
          asset: { type: "native" },
          value: 50n,
          stake: {
            uid: "StakeAcc2",
            address: "sol1",
            state: "inactive",
            actions: ["withdraw"],
            asset: { type: "native" },
            amount: 0n,
            details: { withdrawableAmount: 50, canStake: true, canWithdraw: true },
          },
        },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      const getShape = genericGetAccountShape("mainnet", "solana");
      const result = await getShape(
        {
          address: "sol1",
          initialAccount: undefined,
          currency: { id: "solana", name: "Solana", family: "solana" },
          derivationMode: "",
          index: 0,
          derivationPath: "",
          challenge: undefined,
        } as never,
        {} as never,
      );

      const resources = (result as { stakingResources: StakingResources }).stakingResources;
      expect(resources.delegations).toEqual([
        {
          positionId: "StakeAcc1",
          validatorAddress: "validator1",
          amount: new BigNumber(90),
          pendingRewards: new BigNumber(0),
          status: "bonded",
          activeAmount: new BigNumber(90),
          inactiveAmount: new BigNumber(0),
          withdrawableAmount: new BigNumber(5),
          lockedReserve: new BigNumber(2_282_880),
          canStake: true,
          canWithdraw: true,
        },
      ]);
      expect(resources.unbondings).toHaveLength(1);
      expect(resources.unbondings[0]).toMatchObject({
        positionId: "StakeAcc2",
        validatorAddress: "",
        status: "withdrawable",
        withdrawableAmount: new BigNumber(50),
      });
    });

    test("an inactive stake the chain offers no withdraw on is deactivating, not withdrawable", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 200n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 200n },
        {
          asset: { type: "native" },
          value: 50n,
          stake: {
            uid: "tron1:unvoted",
            address: "tron1",
            state: "inactive",
            actions: ["delegate", "undelegate"],
            asset: { type: "native" },
            amount: 50n,
          },
        },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      const getShape = genericGetAccountShape("mainnet", "tron");
      const result = await getShape(
        {
          address: "tron1",
          initialAccount: undefined,
          currency: { id: "tron", name: "Tron", family: "tron" },
          derivationMode: "",
          index: 0,
          derivationPath: "",
          challenge: undefined,
        } as never,
        {} as never,
      );

      const resources = (result as { stakingResources: StakingResources }).stakingResources;
      expect(resources.unbondings).toHaveLength(1);
      expect(resources.unbondings[0]).toMatchObject({
        positionId: "tron1:unvoted",
        status: "deactivating",
      });
      expect(resources.unbondingBalance).toEqual(new BigNumber(50));
    });

    test("leaves StakingPositionDetails undefined for a chain that emits no details", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 200n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 200n },
        {
          asset: { type: "native" },
          value: 100n,
          stake: {
            uid: "",
            address: "cosmos1",
            delegate: "cosmosvaloper1",
            state: "active",
            asset: { type: "native" },
            amount: 100n,
          },
        },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      const getShape = genericGetAccountShape("mainnet", "cosmos");
      const result = await getShape(
        {
          address: "cosmos1",
          initialAccount: undefined,
          currency: { id: "cosmos", name: "Cosmos", family: "cosmos" },
          derivationMode: "",
          index: 0,
          derivationPath: "",
          challenge: undefined,
        } as never,
        {} as never,
      );

      const resources = (result as { stakingResources: StakingResources }).stakingResources;
      expect(resources.delegations).toEqual([
        {
          validatorAddress: "cosmosvaloper1",
          amount: new BigNumber(100),
          pendingRewards: new BigNumber(0),
          status: "bonded",
        },
      ]);
    });

    test("hedera: the staked node becomes one aggregate delegation carrying the pending reward", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      // Mirrors coin-hedera's getBalance: the stake rides on the native row itself.
      getBalanceMock.mockResolvedValue([
        {
          asset: { type: "native" },
          value: 1000n,
          stake: {
            uid: "0.0.1234",
            address: "0.0.1234",
            asset: { type: "native" },
            state: "active",
            amount: 1042n,
            amountDeposited: 1000n,
            amountRewarded: 42n,
            delegate: "0.0.3",
            actions: [],
            details: { overstaked: false },
          },
        },
      ]);
      getValidatorsMock.mockResolvedValue({ items: [] });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        stakingSupported: true,
      }));

      const getShape = genericGetAccountShape("mainnet", "hedera");
      const result = await getShape(
        {
          address: "0.0.1234",
          initialAccount: undefined,
          currency: { id: "hedera", name: "Hedera", family: "hedera" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const resources = (result as { stakingResources: StakingResources }).stakingResources;
      expect(resources).toMatchObject({
        delegatedBalance: new BigNumber(1042),
        pendingRewardsBalance: new BigNumber(42),
        unbondings: [],
        delegations: [
          {
            validatorAddress: "0.0.3",
            amount: new BigNumber(1042),
            pendingRewards: new BigNumber(42),
            status: "bonded",
          },
        ],
      });
      expect((result as any).stakingPositions).toBeUndefined();
    });

    // A family whose `Stake.amount` holds the deposit plus the pending rewards (coin-evm) counts the
    // deposit alone as delegated through `getDelegatedAmount`: the rewards come in `pendingRewards`.
    test.each([
      ["with amountDeposited", { amountDeposited: 1000n }, { amountDeposited: 500n }, 1000, 500],
      ["without amountDeposited, falling back to amount", {}, {}, 1042, 520],
    ])(
      "getDelegatedAmount: counts the deposit as delegated, %s",
      async (_name, deposited, unbondingDeposited, delegated, unbonding) => {
        const stake = {
          address: "0xabc",
          asset: { type: "native" },
          delegate: "0xval",
          actions: [],
        };
        getSyncHashMock.mockReturnValue("sync-hash");
        extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
        getBalanceMock.mockResolvedValue([
          { asset: { type: "native" }, value: 1000n },
          {
            asset: { type: "native" },
            value: 1042n,
            stake: {
              ...stake,
              uid: "active",
              state: "active",
              amount: 1042n,
              amountRewarded: 42n,
              ...deposited,
            },
          },
          {
            asset: { type: "native" },
            value: 520n,
            stake: {
              ...stake,
              uid: "unbonding",
              state: "deactivating",
              amount: 520n,
              ...unbondingDeposited,
            },
          },
        ]);
        getValidatorsMock.mockResolvedValue({ items: [] });
        listOperationsMock.mockResolvedValue({ items: [], next: undefined });
        buildSubAccountsMock.mockReturnValue([]);
        inferSubOperationsMock.mockReturnValue([]);
        lastBlockMock.mockResolvedValue({ height: 1 });
        mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
        cleanedOperationMock.mockImplementation((op: unknown) => op);
        chainSpecificGetAccountShapeMock.mockImplementation(() => {});

        getBridgeApiMock.mockImplementationOnce(() => ({
          ...defaultBridgeApi(),
          stakingSupported: true,
          getDelegatedAmount: (s: { amount: bigint; amountDeposited?: bigint }) =>
            s.amountDeposited ?? s.amount,
        }));

        const getShape = genericGetAccountShape("mainnet", "evm");
        const result = await getShape(
          {
            address: "0xabc",
            initialAccount: undefined,
            currency: { id: "monad", name: "Monad", family: "evm" },
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        expect(result).toMatchObject({
          stakingResources: {
            delegatedBalance: new BigNumber(delegated),
            pendingRewardsBalance: new BigNumber(42),
            unbondingBalance: new BigNumber(unbonding),
            delegations: [
              {
                validatorAddress: "0xval",
                amount: new BigNumber(delegated),
                pendingRewards: new BigNumber(42),
              },
            ],
            unbondings: [{ validatorAddress: "0xval", amount: new BigNumber(unbonding) }],
          },
        });
      },
    );

    test("usesStakingPositions: surfaces raw Stake[] preserving uid prefixes; no stakingResources", async () => {
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      // Three balance rows mirroring buildStakesForAccount output: delegation-* / stake-* / unstaking-*
      const stakes = [
        {
          uid: "delegation-tz1abc",
          address: "tz1abc",
          delegate: "tz1baker",
          state: "active" as const,
          asset: { type: "native" as const },
          amount: 700n,
        },
        {
          uid: "stake-tz1abc",
          address: "tz1abc",
          delegate: "tz1baker",
          state: "active" as const,
          asset: { type: "native" as const },
          amount: 300n,
        },
        {
          uid: "unstaking-tz1abc",
          address: "tz1abc",
          delegate: "tz1baker",
          state: "deactivating" as const,
          asset: { type: "native" as const },
          amount: 50n,
        },
      ];
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 1000n },
        ...stakes.map(stake => ({ asset: { type: "native" }, value: stake.amount, stake })),
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      // Override the bridge mock to opt into the stakingPositions shape (Tezos config)
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        usesStakingPositions: true,
      }));

      const getShape = genericGetAccountShape("mainnet", "tezos");
      const result = await getShape(
        {
          address: "tz1abc",
          initialAccount: undefined,
          currency: { id: "tezos", name: "Tezos", family: "tezos" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const positions = (result as any).stakingPositions;
      expect(positions).toHaveLength(3);
      expect(positions.map((p: any) => p.uid)).toEqual([
        "delegation-tz1abc",
        "stake-tz1abc",
        "unstaking-tz1abc",
      ]);
      // bigint framework amounts converted to BigNumber to match Account-side convention
      expect(positions[0].amount).toEqual(new BigNumber(700));
      expect(positions[1].amount).toEqual(new BigNumber(300));
      expect(positions[2].amount).toEqual(new BigNumber(50));
      // Tezos opts out of the EVM-shaped aggregate
      expect((result as any).stakingResources).toBeUndefined();
    });

    test("usesStakingPositions: empty stakes => empty stakingPositions, no stakingResources", async () => {
      // Account has never delegated/staked: balanceRes carries only the primary native row.
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 1000n }]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        usesStakingPositions: true,
      }));

      const getShape = genericGetAccountShape("mainnet", "tezos");
      const result = await getShape(
        {
          address: "tz1empty",
          initialAccount: undefined,
          currency: { id: "tezos", name: "Tezos", family: "tezos" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      // Field is always emitted (the synced TezosAccount type requires it), even when empty
      expect((result as any).stakingPositions).toEqual([]);
      expect((result as any).stakingResources).toBeUndefined();
    });

    test("usesStakingPositions: preserves the available subset when only some kinds are present", async () => {
      // Account has delegated but never opted into staking: only `delegation-*` is present.
      // The `stake-*` and `unstaking-*` prefixes are absent and must NOT be synthesized.
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      const delegation = {
        uid: "delegation-tz1abc",
        address: "tz1abc",
        delegate: "tz1baker",
        state: "active" as const,
        asset: { type: "native" as const },
        amount: 1000n,
      };
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 1000n },
        { asset: { type: "native" }, value: delegation.amount, stake: delegation },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        usesStakingPositions: true,
      }));

      const getShape = genericGetAccountShape("mainnet", "tezos");
      const result = await getShape(
        {
          address: "tz1abc",
          initialAccount: undefined,
          currency: { id: "tezos", name: "Tezos", family: "tezos" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const positions = (result as any).stakingPositions;
      expect(positions).toHaveLength(1);
      expect(positions[0].uid).toBe("delegation-tz1abc");
      expect(positions[0].amount).toEqual(new BigNumber(1000));
      expect((result as any).stakingResources).toBeUndefined();
    });

    test("usesStakingPositions: passes through stakes without `delegate` (e.g. unstake after redelegate)", async () => {
      // Per buildStakesForAccount: `stake-*` and `unstaking-*` only carry `delegate` when
      // `delegateAddress` is currently set; the field is omitted otherwise. Verify the
      // pass-through preserves that omission rather than synthesizing it.
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 1000n, locked: 0n });
      const unstaking = {
        uid: "unstaking-tz1abc",
        address: "tz1abc",
        // no delegate
        state: "deactivating" as const,
        asset: { type: "native" as const },
        amount: 50n,
      };
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 1000n },
        { asset: { type: "native" }, value: unstaking.amount, stake: unstaking },
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 1 });
      mergeOpsMock.mockImplementation((_old: unknown[], newOps: unknown[]) => newOps);
      cleanedOperationMock.mockImplementation((op: unknown) => op);
      chainSpecificGetAccountShapeMock.mockImplementation(() => {});

      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        usesStakingPositions: true,
      }));

      const getShape = genericGetAccountShape("mainnet", "tezos");
      const result = await getShape(
        {
          address: "tz1abc",
          initialAccount: undefined,
          currency: { id: "tezos", name: "Tezos", family: "tezos" },
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const positions = (result as any).stakingPositions;
      expect(positions).toHaveLength(1);
      expect(positions[0]).not.toHaveProperty("delegate");
      expect(positions[0].uid).toBe("unstaking-tz1abc");
    });

    test("Case 1: simple native transfer between EOAs", async () => {
      setupSpecTest();
      const operationsAddress1 = toCoreOp({
        type: "OUT",
        senders: ["address1"],
        recipients: ["address2"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
      });
      const operationsAddress2 = toCoreOp({
        type: "IN",
        senders: ["address1"],
        recipients: ["address2"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
      });
      listOperationsMock.mockImplementation((_context: unknown, addr: string) => {
        const items = addr === "address1" ? [operationsAddress1] : [operationsAddress2];
        return Promise.resolve({ items, next: undefined });
      });
      mockNoSubAccounts();
      mockNoInferSubOps();

      const result1 = await runGetShape("address1");
      expect(result1).toMatchObject({
        operations: [
          {
            type: "OUT",
            senders: ["address1"],
            recipients: ["address2"],
            value: new BigNumber(3),
            fee: new BigNumber(1),
          },
        ],
      });

      const result2 = await runGetShape("address2");
      expect(result2).toMatchObject({
        operations: [
          {
            type: "IN",
            senders: ["address1"],
            recipients: ["address2"],
            value: new BigNumber(2),
            fee: new BigNumber(1),
          },
        ],
      });
    });

    describe("excludesFeesPaidByOthers", () => {
      const sendPaidBy = (feesPayer: string | undefined, value = 2) =>
        toCoreOp({
          type: "OUT",
          senders: ["address1"],
          recipients: ["address2"],
          value,
          fee: 1,
          ...(feesPayer === undefined ? {} : { feesPayer }),
        });

      const sync = async (operation: ReturnType<typeof toCoreOp>, optIn: boolean) => {
        setupSpecTest();
        getBridgeApiMock.mockImplementation(() => ({
          ...defaultBridgeApi(),
          ...(optIn ? { excludesFeesPaidByOthers: true } : {}),
        }));
        listOperationsMock.mockResolvedValue({ items: [operation], next: undefined });
        mockNoSubAccounts();
        mockNoInferSubOps();
        return runGetShape("address1");
      };

      afterEach(() => getBridgeApiMock.mockImplementation(defaultBridgeApi));

      test.each([
        ["a paymaster", "paymaster"],
        ["nobody named", undefined],
      ])(
        "should not charge a fee paid by %s when the family opts in",
        async (_payer, feesPayer) => {
          await expect(sync(sendPaidBy(feesPayer), true)).resolves.toMatchObject({
            operations: [{ type: "OUT", value: new BigNumber(2), fee: new BigNumber(1) }],
          });
        },
      );

      test("should keep as a send a sponsored transfer whose amount equals the fee", async () => {
        await expect(sync(sendPaidBy("paymaster", 1), true)).resolves.toMatchObject({
          operations: [{ type: "OUT", value: new BigNumber(1), fee: new BigNumber(1) }],
        });
      });

      test("should charge a fee another account paid when the family does not opt in", async () => {
        await expect(sync(sendPaidBy("paymaster"), false)).resolves.toMatchObject({
          operations: [{ type: "OUT", value: new BigNumber(3), fee: new BigNumber(1) }],
        });
      });
    });

    test("Case 2: native self send from EOA", async () => {
      setupSpecTest();
      // CoinModuleApi returns 2 ops (OUT, IN) for self-sends per spec. getAccountShape uses them as-is.
      const outOp = toCoreOp({
        type: "OUT",
        senders: ["address1"],
        recipients: ["address1"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
      });
      const inOp = toCoreOp({
        type: "IN",
        senders: ["address1"],
        recipients: ["address1"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
      });
      listOperationsMock.mockResolvedValue({ items: [outOp, inOp], next: undefined });
      mockNoSubAccounts();
      mockNoInferSubOps();

      const result = await runGetShape("address1");
      expect(result.operations).toHaveLength(2);
      const out = result.operations?.find(o => o.type === "OUT");
      const in_ = result.operations?.find(o => o.type === "IN");
      expect(out).toMatchObject({
        type: "OUT",
        senders: ["address1"],
        recipients: ["address1"],
        value: new BigNumber(3),
        fee: new BigNumber(1),
      });
      expect(in_).toMatchObject({
        type: "IN",
        senders: ["address1"],
        recipients: ["address1"],
        value: new BigNumber(2),
        fee: new BigNumber(1),
      });
    });

    test("Case 3: simple ERC20 transfer between EOAs", async () => {
      setupSpecTest();
      const usdtContract = "0xUSDTContract";
      const operationsAddr1 = toCoreOp({
        type: "OUT",
        senders: ["address1"],
        recipients: ["address2"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
        asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address1" },
      });
      const operationsAddr2 = toCoreOp({
        type: "IN",
        senders: ["address1"],
        recipients: ["address2"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
        asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address2" },
      });
      listOperationsMock.mockImplementation((_context: unknown, addr: string) => {
        const items = addr === "address1" ? [operationsAddr1] : [operationsAddr2];
        return Promise.resolve({ items, next: undefined });
      });
      mockErc20SubAccounts(usdtContract);
      mockInferSubOpsByHash();

      const result1 = await runGetShape("address1");
      expect(result1).toMatchObject({
        operations: [
          {
            type: "FEES",
            value: new BigNumber(1),
            senders: ["address1"],
            recipients: [usdtContract],
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "OUT",
                senders: ["address1"],
                recipients: ["address2"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });

      const result2 = await runGetShape("address2");
      expect(result2).toMatchObject({
        operations: [
          {
            type: "NONE",
            senders: ["address1"],
            recipients: [usdtContract],
            value: new BigNumber(0),
            fee: new BigNumber(1),
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "IN",
                senders: ["address1"],
                recipients: ["address2"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });
    });

    test("Case 4: ERC20 self send from EOA", async () => {
      setupSpecTest();
      const usdtContract = "0xUSDTContract";
      // CoinModuleApi returns 2 ops (OUT, IN) for self-sends per spec.
      const outOp = toCoreOp({
        type: "OUT",
        senders: ["address1"],
        recipients: ["address1"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
        asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address1" },
      });
      const inOp = toCoreOp({
        type: "IN",
        senders: ["address1"],
        recipients: ["address1"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
        asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address1" },
      });
      listOperationsMock.mockResolvedValue({ items: [outOp, inOp], next: undefined });
      mockErc20SubAccounts(usdtContract);
      mockInferSubOpsByHash();

      const result = await runGetShape("address1");
      expect(result.operations).toHaveLength(1);
      expect(result.operations?.[0]).toMatchObject({ type: "FEES", value: new BigNumber(1) });
      expect(result.subAccounts).toHaveLength(1);
      expect(result.subAccounts?.[0].operations).toHaveLength(2);
      const outSub = result.subAccounts?.[0].operations?.find(
        (o: { type: string }) => o.type === "OUT",
      );
      const inSub = result.subAccounts?.[0].operations?.find(
        (o: { type: string }) => o.type === "IN",
      );
      expect(outSub?.value?.toFixed()).toBe("2");
      expect(inSub?.value?.toFixed()).toBe("2");
    });

    test("Case 5: ETH transfer from smart contract", async () => {
      setupSpecTest();
      const operationsAddr1 = toCoreOp({
        type: "OUT",
        senders: ["address1"],
        recipients: ["contract1"],
        value: 0,
        fee: 1,
        feesPayer: "address1",
      });
      const operationsAddr2Internal = toCoreOp({
        type: "IN",
        senders: ["contract1"],
        recipients: ["address2"],
        value: 2,
        fee: 1,
        feesPayer: "address1",
        internal: true,
      });
      listOperationsMock.mockImplementation((_context: unknown, addr: string) => {
        const items = addr === "address1" ? [operationsAddr1] : [operationsAddr2Internal];
        return Promise.resolve({ items, next: undefined });
      });
      mockNoSubAccounts();
      mockNoInferSubOps();

      const result1 = await runGetShape("address1");
      expect(result1).toMatchObject({
        operations: [
          {
            type: "FEES",
            senders: ["address1"],
            recipients: ["contract1"],
            value: new BigNumber(1),
            fee: new BigNumber(1),
          },
        ],
      });

      const result2 = await runGetShape("address2");
      expect(result2.operations).toHaveLength(1);
      expect(result2).toMatchObject({
        operations: [
          expect.objectContaining({
            type: "NONE",
            senders: ["address1"],
            recipients: ["contract1"],
            value: new BigNumber(0),
            fee: new BigNumber(1),
            internalOperations: [
              expect.objectContaining({
                type: "IN",
                senders: ["contract1"],
                recipients: ["address2"],
                value: new BigNumber(2),
                fee: new BigNumber(1),
              }),
            ],
          }),
        ],
      });
    });

    test("Case 6: ERC20 transfer from smart contract", async () => {
      setupSpecTest();
      const usdtContract = "0xUSDTContract";
      listOperationsMock.mockImplementation((_context: unknown, addr: string) => {
        let items: ReturnType<typeof toCoreOp>[];
        switch (addr) {
          case "address1":
            items = [
              toCoreOp({
                type: "OUT",
                senders: ["address1"],
                recipients: ["contract1"],
                value: 0,
                fee: 1,
                feesPayer: "address1",
              }),
            ];
            break;
          case "address2":
            items = [
              toCoreOp({
                type: "IN",
                senders: ["address3"],
                recipients: ["address2"],
                value: 2,
                fee: 1,
                feesPayer: "address1",
                asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address2" },
              }),
            ];
            break;
          default:
            items = [
              toCoreOp({
                type: "OUT",
                senders: ["address3"],
                recipients: ["address2"],
                value: 2,
                fee: 1,
                feesPayer: "address1",
                asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address3" },
              }),
            ];
        }
        return Promise.resolve({ items, next: undefined });
      });
      mockErc20SubAccounts(usdtContract);
      mockInferSubOpsByHash();

      const result1 = await runGetShape("address1");
      expect(result1).toMatchObject({
        operations: [
          {
            type: "FEES",
            value: new BigNumber(1),
            senders: ["address1"],
            recipients: ["contract1"],
          },
        ],
      });

      const result2 = await runGetShape("address2");
      expect(result2).toMatchObject({
        operations: [
          {
            type: "NONE",
            senders: ["address3"],
            recipients: [usdtContract],
            value: new BigNumber(0),
            fee: new BigNumber(1),
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "IN",
                senders: ["address3"],
                recipients: ["address2"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });

      const result3 = await runGetShape("address3");
      expect(result3).toMatchObject({
        operations: [
          {
            type: "NONE",
            senders: ["address3"],
            recipients: [usdtContract],
            value: new BigNumber(0),
            fee: new BigNumber(1),
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "OUT",
                senders: ["address3"],
                recipients: ["address2"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });
    });

    test("Case 7: ETH transfer to smart contract", async () => {
      setupSpecTest();
      listOperationsMock.mockResolvedValue({
        items: [
          toCoreOp({
            type: "OUT",
            senders: ["address1"],
            recipients: ["contract1"],
            value: 2,
            fee: 1,
            feesPayer: "address1",
          }),
        ],
        next: undefined,
      });
      mockNoSubAccounts();
      mockNoInferSubOps();

      const result = await runGetShape("address1");
      expect(result).toMatchObject({
        operations: [
          {
            type: "OUT",
            senders: ["address1"],
            recipients: ["contract1"],
            value: new BigNumber(3),
            fee: new BigNumber(1),
          },
        ],
      });
    });

    test("Case 8: ERC20 transfer to smart contract", async () => {
      setupSpecTest();
      const usdtContract = "0xUSDTContract";
      listOperationsMock.mockResolvedValue({
        items: [
          toCoreOp({
            type: "OUT",
            senders: ["address1"],
            recipients: ["contract1"],
            value: 2,
            fee: 1,
            feesPayer: "address1",
            asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address1" },
          }),
        ],
        next: undefined,
      });
      mockErc20SubAccounts(usdtContract, (ops, owner) =>
        ops.map((o: any) => ({
          ...o,
          accountId: `accId_${owner}_${usdtContract}`,
          value: new BigNumber(o.value?.toString() ?? 0),
        })),
      );
      mockInferSubOpsByHash();

      const result = await runGetShape("address1");
      expect(result).toMatchObject({
        operations: [
          {
            type: "FEES",
            value: new BigNumber(1),
            senders: ["address1"],
            recipients: [usdtContract],
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "OUT",
                senders: ["address1"],
                recipients: ["contract1"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });
    });

    test("Case 9: ETH transfer through smart contract", async () => {
      setupSpecTest();
      listOperationsMock.mockImplementation((_context: unknown, addr: string) => {
        let items: ReturnType<typeof toCoreOp>[];
        switch (addr) {
          case "address1":
            items = [
              toCoreOp({
                type: "OUT",
                senders: ["address1"],
                recipients: ["contract1"],
                value: 2,
                fee: 1,
                feesPayer: "address1",
              }),
            ];
            break;
          default:
            items = [
              toCoreOp({
                type: "IN",
                senders: ["contract1"],
                recipients: ["address2"],
                value: 2,
                fee: 1,
                feesPayer: "address1",
              }),
            ];
        }
        return Promise.resolve({ items, next: undefined });
      });
      mockNoSubAccounts();
      mockNoInferSubOps();

      const result1 = await runGetShape("address1");
      expect(result1).toMatchObject({
        operations: [
          {
            type: "OUT",
            senders: ["address1"],
            recipients: ["contract1"],
            value: new BigNumber(3),
            fee: new BigNumber(1),
          },
        ],
      });

      const result2 = await runGetShape("address2");
      expect(result2).toMatchObject({
        operations: [
          {
            type: "IN",
            senders: ["contract1"],
            recipients: ["address2"],
            value: new BigNumber(2),
            fee: new BigNumber(1),
          },
        ],
      });
    });

    test("Case 10: mixed assets smart contract interaction", async () => {
      setupSpecTest();
      const usdtContract = "0xUSDTContract";
      listOperationsMock.mockImplementation((_context: unknown, addr: string) => {
        let items: ReturnType<typeof toCoreOp>[];
        switch (addr) {
          case "address1":
            items = [
              toCoreOp({
                type: "OUT",
                senders: ["address1"],
                recipients: ["contract1"],
                value: 1,
                fee: 1,
                feesPayer: "address1",
              }),
              toCoreOp({
                type: "OUT",
                senders: ["address1"],
                recipients: ["address2"],
                value: 2,
                fee: 1,
                feesPayer: "address1",
                asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address1" },
              }),
            ];
            break;
          default:
            items = [
              toCoreOp({
                type: "IN",
                senders: ["address1"],
                recipients: ["address2"],
                value: 2,
                fee: 1,
                feesPayer: "address1",
                asset: { type: "erc20", assetReference: usdtContract, assetOwner: "address2" },
              }),
            ];
        }
        return Promise.resolve({ items, next: undefined });
      });
      mockErc20SubAccounts(usdtContract);
      mockInferSubOpsByHash();

      const result1 = await runGetShape("address1");
      expect(result1).toMatchObject({
        operations: [
          {
            type: "OUT",
            value: new BigNumber(2),
            senders: ["address1"],
            recipients: ["contract1"],
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "OUT",
                senders: ["address1"],
                recipients: ["address2"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });

      const result2 = await runGetShape("address2");
      expect(result2).toMatchObject({
        operations: [
          {
            type: "NONE",
            senders: ["address1"],
            recipients: [usdtContract],
            value: new BigNumber(0),
            fee: new BigNumber(1),
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "IN",
                senders: ["address1"],
                recipients: ["address2"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });
    });

    test("Case 11: Spoofed ERC20 transfer through smart contract", async () => {
      setupSpecTest();
      const scamContract = "0xSCAMCOINContract";
      listOperationsMock.mockImplementation((_context: unknown, addr: string) => {
        let items: ReturnType<typeof toCoreOp>[];
        switch (addr) {
          case "address1":
            items = [
              toCoreOp({
                type: "OUT",
                senders: ["address1"],
                recipients: ["contract1"],
                value: 0,
                fee: 1,
                feesPayer: "address1",
              }),
            ];
            break;
          case "address2":
            items = [
              toCoreOp({
                type: "OUT",
                senders: ["address2"],
                recipients: ["address3"],
                value: 2,
                fee: 1,
                feesPayer: "address1",
                asset: { type: "erc20", assetReference: scamContract, assetOwner: "address2" },
              }),
            ];
            break;
          default:
            items = [
              toCoreOp({
                type: "IN",
                senders: ["address2"],
                recipients: ["address3"],
                value: 2,
                fee: 1,
                feesPayer: "address1",
                asset: { type: "erc20", assetReference: scamContract, assetOwner: "address3" },
              }),
            ];
        }
        return Promise.resolve({ items, next: undefined });
      });
      mockErc20SubAccounts(scamContract);
      mockInferSubOpsByHash();

      const result1 = await runGetShape("address1");
      expect(result1).toMatchObject({
        operations: [
          {
            type: "FEES",
            value: new BigNumber(1),
            senders: ["address1"],
            recipients: ["contract1"],
          },
        ],
      });

      const result2 = await runGetShape("address2");
      expect(result2).toMatchObject({
        operations: [
          {
            type: "NONE",
            senders: ["address2"],
            recipients: [scamContract],
            value: new BigNumber(0),
            fee: new BigNumber(1),
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "OUT",
                senders: ["address2"],
                recipients: ["address3"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });

      const result3 = await runGetShape("address3");
      expect(result3).toMatchObject({
        operations: [
          {
            type: "NONE",
            senders: ["address2"],
            recipients: [scamContract],
            value: new BigNumber(0),
            fee: new BigNumber(1),
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "IN",
                senders: ["address2"],
                recipients: ["address3"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });
    });

    test("Case 12: Smart contract token minting", async () => {
      setupSpecTest();
      const stethContract = "0xSTETHContract";
      const zeroAddress = "0x0000000000000000000000000000000000000000";
      listOperationsMock.mockResolvedValue({
        items: [
          toCoreOp({
            type: "OUT",
            senders: ["address1"],
            recipients: ["contract1"],
            value: 1,
            fee: 1,
            feesPayer: "address1",
          }),
          toCoreOp({
            type: "IN",
            senders: [zeroAddress],
            recipients: ["address1"],
            value: 2,
            fee: 1,
            feesPayer: "address1",
            asset: { type: "erc20", assetReference: stethContract, assetOwner: "address1" },
          }),
        ],
        next: undefined,
      });
      mockErc20SubAccounts(stethContract);
      mockInferSubOpsByHash();

      const result = await runGetShape("address1");
      expect(result).toMatchObject({
        operations: [
          {
            type: "OUT",
            senders: ["address1"],
            recipients: ["contract1"],
            value: new BigNumber(2),
            fee: new BigNumber(1),
          },
        ],
        subAccounts: [
          {
            operations: [
              {
                type: "IN",
                senders: [zeroAddress],
                recipients: ["address1"],
                value: new BigNumber(2),
              },
            ],
          },
        ],
      });
    });

    test("builds the parent operations from the operations the family adapted", async () => {
      setupSpecTest();
      const adaptOperationsMock = jest.fn((_address: string, operations: any[]) => [
        ...operations,
        { ...operations[0], id: "fees", type: "FEES", value: new BigNumber(1) },
      ]);
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        adaptOperations: adaptOperationsMock,
      }));
      listOperationsMock.mockResolvedValue({
        items: [
          toCoreOp({
            type: "REWARD",
            senders: ["rewardAccount"],
            recipients: ["address1"],
            value: 5,
            fee: 0,
            feesPayer: "address1",
          }),
        ],
        next: undefined,
      });
      mockNoSubAccounts();
      mockNoInferSubOps();

      const result = await runGetShape("address1");

      expect(adaptOperationsMock).toHaveBeenCalledTimes(1);
      expect(adaptOperationsMock).toHaveBeenCalledWith(
        "address1",
        [expect.objectContaining({ type: "REWARD" })],
        { height: 100 },
      );
      expect(result.operations?.map(op => op.type)).toEqual(["REWARD", "FEES"]);
    });
  });

  describe("partitionsNativeBalance", () => {
    const network = "mainnet";
    const currency = { id: "tezos", name: "Tezos" };
    const position = (uid: string, amount: bigint) => ({
      uid,
      address: "tz1partitioned",
      state: "active" as const,
      asset: { type: "native" as const },
      amount,
    });
    const delegation = (amount: bigint) => ({
      value: amount,
      asset: { type: "native" },
      stake: position("delegation-tz1partitioned", amount),
    });
    const frozen = (uid: string, amount: bigint) => ({
      value: amount,
      locked: amount,
      asset: { type: "native" },
      stake: position(uid, amount),
    });

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    test.each([
      {
        name: "delegated and staked",
        balances: [delegation(70n), frozen("stake-tz1partitioned", 30n)],
        spendable: 70,
      },
      {
        name: "delegated, staked and unstaking",
        balances: [
          delegation(60n),
          frozen("stake-tz1partitioned", 30n),
          frozen("unstaking-1", 10n),
        ],
        spendable: 60,
      },
      {
        name: "delegated, unstaked funds without a position",
        balances: [{ value: 10n, locked: 10n, asset: { type: "native" } }, delegation(90n)],
        spendable: 90,
      },
      {
        name: "undelegated and unstaking",
        balances: [{ value: 90n, asset: { type: "native" } }, frozen("unstaking-1", 10n)],
        spendable: 90,
      },
      {
        name: "no stakes",
        balances: [{ value: 100n, asset: { type: "native" } }],
        spendable: 100,
      },
    ])(
      "sums the native partitions of a 100 XTZ account: $name",
      async ({ balances, spendable }) => {
        getBalanceMock.mockResolvedValue(balances);
        getBridgeApiMock.mockImplementationOnce(() => ({
          ...defaultBridgeApi(),
          usesStakingPositions: true,
          partitionsNativeBalance: true,
        }));

        const getShape = genericGetAccountShape(network, currency.id);
        const result = await getShape(
          {
            address: "tz1partitioned",
            initialAccount: undefined,
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        expect(result.balance).toEqual(new BigNumber(100));
        expect(result.spendableBalance).toEqual(new BigNumber(spendable));
        expect(extractBalanceMock).not.toHaveBeenCalled();
      },
    );
  });

  describe("partitionsNativeBalance, rebuilt by extractBalances", () => {
    const network = "mainnet";
    const currency = { id: "solana", name: "Solana" };
    const getHeldNativeAmount = (position: StakingDelegation | StakingUnbonding): BigNumber =>
      position.activeAmount && position.inactiveAmount
        ? position.activeAmount.plus(position.inactiveAmount).plus(position.lockedReserve ?? 0)
        : position.amount.plus(position.lockedReserve ?? 0);

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    test.each([
      [
        "active, with rewards above the delegation",
        "active",
        ["undelegate"],
        2_000_000_000,
        2_000_000_000,
        5_000_000,
      ],
      ["activating", "activating", ["undelegate"], 1_000_000_000, 300_000_000, 700_000_000],
      ["deactivating", "deactivating", ["delegate"], 500_000_000, 500_000_000, 0],
      ["inactive", "inactive", ["withdraw", "delegate"], 0, 0, 3_000_000_000],
    ])(
      "returns what getBalance reported for a %s Solana stake account",
      async (_label, state, actions, amount, active, inactive) => {
        const lamports = BigInt(active + inactive + 2_282_880);
        const reported = [
          { value: 1_000_000_000n, locked: 900_880n, asset: { type: "native" } },
          {
            value: lamports,
            locked: lamports,
            asset: { type: "native" },
            stake: {
              uid: "stake-acc-1",
              address: "stake-acc-1",
              state,
              asset: { type: "native" },
              amount: BigInt(amount),
              delegate: "vote-acc",
              actions,
              details: {
                activeAmount: active,
                inactiveAmount: inactive,
                withdrawableAmount: 0,
                lockedReserve: 2_282_880,
                canStake: true,
                canWithdraw: true,
              },
            },
          },
        ];
        getBalanceMock.mockResolvedValue(reported);
        getBridgeApiMock.mockImplementationOnce(() => ({
          ...defaultBridgeApi(),
          partitionsNativeBalance: true,
          getHeldNativeAmount,
        }));

        const getShape = genericGetAccountShape(network, currency.id);
        const shape = await getShape(
          {
            address: "solana-owner",
            initialAccount: undefined,
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        const rebuilt = extractBalances(
          { ...shape, freshAddress: "solana-owner", pendingOperations: [] } as any,
          undefined,
          true,
          getHeldNativeAmount,
        );

        expect(rebuilt).toEqual([
          reported[0],
          expect.objectContaining({
            value: reported[1].value,
            locked: reported[1].locked,
            asset: { type: "native" },
            stake: expect.objectContaining({ uid: "stake-acc-1" }),
          }),
        ]);
      },
    );
  });

  describe("family token account shapes", () => {
    const network = "mainnet";
    const currency = { id: "tezos", name: "Tezos" };

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    test("awaits buildTokenAccountShapes and hands the result to buildSubAccounts", async () => {
      const shapes = { "0xmint": { frozen: true } };
      const buildTokenAccountShapes = jest.fn(async () => shapes);
      getBridgeApiMock.mockImplementationOnce(() => ({
        ...defaultBridgeApi(),
        buildTokenAccountShapes,
      }));

      const getShape = genericGetAccountShape(network, currency.id);
      await getShape(
        { address: "tz1shapes", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(buildTokenAccountShapes).toHaveBeenCalledWith("tz1shapes");
      expect(buildSubAccountsMock.mock.calls[0][0].familyShapes).toEqual(shapes);
    });

    test("passes no shapes when the bridge has no buildTokenAccountShapes hook", async () => {
      const getShape = genericGetAccountShape(network, currency.id);
      await getShape(
        { address: "tz1noshapes", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(buildSubAccountsMock.mock.calls[0][0].familyShapes).toBeUndefined();
    });
  });

  describe("syncVersion", () => {
    const network = "mainnet";
    const currency = { id: "tezos", name: "Tezos" };
    const storedOperation = {
      id: "accId-h1-OUT",
      accountId: "accId",
      hash: "h1",
      type: "OUT",
      blockHeight: 500,
      extra: {},
    };

    afterEach(() => {
      getBridgeApiMock.mockImplementation(defaultBridgeApi);
    });

    const syncWith = (
      syncVersion: string | undefined,
      storedSyncHash: string,
      subAccounts?: { stored: unknown[]; rebuilt: unknown[] },
    ) => {
      getSyncHashMock.mockReturnValue("sync-hash");
      getBridgeApiMock.mockImplementation(() => ({ ...defaultBridgeApi(), syncVersion }));
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      lastBlockMock.mockResolvedValue({ height: 900 });
      mergeOpsMock.mockImplementation((oldOps: any[], newOps: any[]) => [...oldOps, ...newOps]);
      buildSubAccountsMock.mockReturnValue(subAccounts?.rebuilt ?? []);

      return genericGetAccountShape(network, currency.id)(
        {
          address: "tz1sync",
          currency,
          derivationMode: "",
          initialAccount: {
            operations: [storedOperation],
            pendingOperations: [],
            blockHeight: 800,
            syncHash: storedSyncHash,
            subAccounts: subAccounts?.stored,
          },
        } as any,
        { paginationConfig: {} as any },
      );
    };

    test("leaves the sync hash alone for a family that declares none", async () => {
      const shape = await syncWith(undefined, "sync-hash");

      expect(shape.syncHash).toBe("sync-hash");
      expect(mergeOpsMock).toHaveBeenCalledTimes(1);
      expect(mergeOpsMock).toHaveBeenCalledWith([storedOperation], expect.anything());
    });

    test("drops the stored operations of an account synced under another hash", async () => {
      const shape = await syncWith("1", "sync-hash");

      expect(shape.syncHash).toBe("sync-hash-1");
      expect(mergeOpsMock).toHaveBeenCalledTimes(1);
      expect(mergeOpsMock).toHaveBeenCalledWith([], expect.anything());
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(listOperationsMock).toHaveBeenCalledWith(
        expect.anything(),
        "tz1sync",
        expect.objectContaining({ minHeight: 0 }),
      );
    });

    test("keeps only the pending operations and swap history of a stored token account", async () => {
      const { mergeSubAccounts: realMergeSubAccounts } = jest.requireActual("../buildSubAccounts");
      mergeSubAccountsMock.mockImplementation(realMergeSubAccounts);
      const rebuilt = {
        id: "tokenAccount",
        token: { id: "usd" },
        operations: [{ id: "rebuilt-op", hash: "h2" }],
        pendingOperations: [],
        swapHistory: [],
        balanceHistoryCache: { HOUR: { balances: [], latestDate: null } },
        creationDate: new Date("2026-01-01"),
      };
      const stored = {
        ...rebuilt,
        operations: [{ id: "stale-op", hash: "h1" }],
        pendingOperations: [{ id: "pending-send", hash: "h3" }],
        swapHistory: [{ swapId: "swap-1" }],
        balanceHistoryCache: { HOUR: { balances: [1], latestDate: 0 } },
        creationDate: new Date("2020-01-01"),
      };

      const shape = await syncWith("1", "sync-hash", { stored: [stored], rebuilt: [rebuilt] });

      expect(shape.subAccounts).toEqual([
        {
          ...rebuilt,
          pendingOperations: stored.pendingOperations,
          swapHistory: stored.swapHistory,
        },
      ]);
    });

    test("keeps syncing incrementally once the account carries the versioned hash", async () => {
      await syncWith("1", "sync-hash-1");

      expect(mergeOpsMock).toHaveBeenCalledTimes(1);
      expect(mergeOpsMock).toHaveBeenCalledWith([storedOperation], expect.anything());
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(listOperationsMock).toHaveBeenCalledWith(
        expect.anything(),
        "tz1sync",
        expect.objectContaining({ minHeight: storedOperation.blockHeight + 1 }),
      );
    });
  });

  describe("balanceListsEveryToken", () => {
    const network = "mainnet";
    const currency = { id: "solana", name: "Solana" };
    const storedOperation = {
      id: "accId-h1-OUT",
      accountId: "accId",
      hash: "h1",
      type: "OUT",
      blockHeight: 500,
      extra: {},
    };
    const heldToken = { id: "solana/spl/held" };
    const newToken = { id: "solana/spl/new" };
    const tokenBalance = (mint: string) => ({
      asset: { type: "spl", assetReference: mint, assetOwner: "solAddress" },
      value: 1n,
    });

    beforeEach(() => {
      buildSubAccountsMock.mockReturnValue([]);
    });

    afterEach(() => {
      getBridgeApiMock.mockImplementation(defaultBridgeApi);
    });

    const syncWith = ({
      storedSyncHash,
      tokenBalances = [],
      blacklistedTokenIds,
      bridgeApi = { balanceListsEveryToken: true },
    }: {
      storedSyncHash: string | undefined;
      tokenBalances?: ReturnType<typeof tokenBalance>[];
      blacklistedTokenIds?: string[];
      bridgeApi?: Record<string, unknown>;
    }) => {
      getSyncHashMock.mockReturnValue("0x2e3");
      getBridgeApiMock.mockImplementation(() => ({ ...defaultBridgeApi(), ...bridgeApi }));
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 0n, locked: 0n },
        ...tokenBalances,
      ]);
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      lastBlockMock.mockResolvedValue({ height: 900 });
      mergeOpsMock.mockImplementation((oldOps: any[], newOps: any[]) => [...oldOps, ...newOps]);

      return genericGetAccountShape(network, currency.id)(
        {
          address: "solAddress",
          currency,
          derivationMode: "",
          initialAccount: {
            operations: [storedOperation],
            pendingOperations: [],
            subAccounts: [{ token: heldToken }],
            blockHeight: 800,
            syncHash: storedSyncHash,
          },
        } as any,
        { paginationConfig: {} as any, ...(blacklistedTokenIds ? { blacklistedTokenIds } : {}) },
      );
    };

    const expectIncremental = () => {
      expect(mergeOpsMock).toHaveBeenCalledWith([storedOperation], expect.anything());
      expect(listOperationsMock).toHaveBeenCalledWith(
        expect.anything(),
        "solAddress",
        expect.objectContaining({ minHeight: storedOperation.blockHeight + 1 }),
      );
    };

    const expectFromScratch = () => {
      expect(mergeOpsMock).toHaveBeenCalledWith([], expect.anything());
      expect(listOperationsMock).toHaveBeenCalledWith(
        expect.anything(),
        "solAddress",
        expect.objectContaining({ minHeight: 0 }),
      );
    };

    test("resumes from the watermark when no held token became listed", async () => {
      getTokenFromAssetMock.mockImplementation(async (asset: any) =>
        asset.assetReference === "heldMint" ? heldToken : undefined,
      );

      const shape = await syncWith({
        storedSyncHash: "0x01d",
        tokenBalances: [tokenBalance("heldMint"), tokenBalance("unlistedMint")],
      });

      expectIncremental();
      expect(shape.syncHash).toBe("0x2e3");
    });

    test("resyncs from scratch when a held token became listed", async () => {
      getTokenFromAssetMock.mockImplementation(async (asset: any) =>
        asset.assetReference === "newMint" ? newToken : heldToken,
      );

      const shape = await syncWith({
        storedSyncHash: "0x01d",
        tokenBalances: [tokenBalance("heldMint"), tokenBalance("newMint")],
      });

      expectFromScratch();
      expect(shape.syncHash).toBe("0x2e3");
    });

    test("resumes from the watermark when the newly listed token is blacklisted", async () => {
      getTokenFromAssetMock.mockResolvedValue(newToken);

      await syncWith({
        storedSyncHash: "0x01d",
        tokenBalances: [tokenBalance("newMint")],
        blacklistedTokenIds: [newToken.id],
      });

      expectIncremental();
    });

    test("resumes from the watermark and drops the sub-account of a held token that became blacklisted", async () => {
      const { buildSubAccounts: realBuildSubAccounts, mergeSubAccounts: realMergeSubAccounts } =
        jest.requireActual("../buildSubAccounts");
      buildSubAccountsMock.mockImplementation(realBuildSubAccounts);
      mergeSubAccountsMock.mockImplementation(realMergeSubAccounts);
      getTokenFromAssetMock.mockResolvedValue(heldToken);

      const shape = await syncWith({
        storedSyncHash: "0x01d",
        tokenBalances: [tokenBalance("heldMint")],
        blacklistedTokenIds: [heldToken.id],
      });

      expectIncremental();
      expect(shape.subAccounts).toEqual([]);
    });

    test("resyncs from scratch when a token lookup fails", async () => {
      getTokenFromAssetMock.mockRejectedValue(new Error("CAL down"));

      await syncWith({
        storedSyncHash: "0x01d",
        tokenBalances: [tokenBalance("heldMint")],
      });

      expectFromScratch();
    });

    test("resyncs from scratch when the sync version changed", async () => {
      getTokenFromAssetMock.mockResolvedValue(heldToken);

      await syncWith({
        storedSyncHash: "0x01d",
        tokenBalances: [tokenBalance("heldMint")],
        bridgeApi: { balanceListsEveryToken: true, syncVersion: "2" },
      });

      expectFromScratch();
    });

    test("resyncs from scratch an account stored without a sync hash", async () => {
      getTokenFromAssetMock.mockResolvedValue(heldToken);

      await syncWith({ storedSyncHash: undefined, tokenBalances: [tokenBalance("heldMint")] });

      expectFromScratch();
    });

    test("resyncs from scratch on a token list change for a family that does not opt in", async () => {
      getTokenFromAssetMock.mockResolvedValue(heldToken);

      await syncWith({
        storedSyncHash: "0x01d",
        tokenBalances: [tokenBalance("heldMint")],
        bridgeApi: {},
      });

      expectFromScratch();
    });
  });

  describe("cosmos", () => {
    const network = "cosmos";
    const currency = { id: "cosmos", name: "Cosmos" };
    const address = "cosmos1address";

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
      getNextSequenceMock.mockResolvedValue(17n);
    });

    const sync = (bridgeApi: Record<string, unknown>, rest?: Record<string, unknown>) => {
      getBridgeApiMock.mockImplementation(() => ({ ...defaultBridgeApi(), ...bridgeApi }));
      return genericGetAccountShape(network, currency.id)(
        { address, initialAccount: undefined, currency, derivationMode: "", rest } as any,
        { paginationConfig: {} as any },
      );
    };

    test("stores the next sequence as a number when the bridge supports it", async () => {
      const result = await sync({ accountSequenceSupported: true });

      expect(getNextSequenceMock).toHaveBeenCalledTimes(1);
      expect(getNextSequenceMock).toHaveBeenCalledWith(expect.anything(), address);
      expect(result.sequence).toBe(17);
    });

    test("stores no sequence and never asks for it when the bridge does not support it", async () => {
      const result = await sync({});

      expect(getNextSequenceMock).not.toHaveBeenCalled();
      expect(result).not.toHaveProperty("sequence");
    });

    test("uses the signer public key as xpub, and the address without one", async () => {
      const withKey = await sync({}, { publicKey: "A1b2c3PUBKEY" });
      const withoutKey = await sync({});

      expect(withKey.xpub).toBe("A1b2c3PUBKEY");
      expect(withoutKey.xpub).toBe(address);
    });
  });

  describe("operation history bound", () => {
    const network = "mainnet";
    const currency = { id: "evm-hist", name: "EVMHIST" };

    // Raw core op as a family's `listOperations` would emit it, newest-first (`order: "desc"`).
    const coreOp = (hash: string, height: number) => ({
      hash,
      type: "IN",
      // `block` is not optional on the framework's `Operation`, and the walk reads its height to
      // drop the block a bounded stop cut into -- a fixture without it tests a shape no module
      // can return.
      tx: { failed: false, block: { height } },
      height,
    });

    beforeEach(() => {
      // `jest.clearAllMocks()` (the outer suite's beforeEach) clears call history but never the
      // queued `mockResolvedValueOnce` responses -- a bound stopping the walk early leaves pages
      // un-consumed, which would otherwise bleed into the next test's calls.
      listOperationsMock.mockReset();
      const { mergeOps: realMergeOps } = jest.requireActual(
        "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers",
      );
      // The real merge/sort logic is required here: these tests assert on the actual newest-first
      // ordering the store bound relies on, not on a test double's simplified behaviour.
      mergeOpsMock.mockImplementation(realMergeOps);
      mergeSubAccountsMock.mockImplementation((_old: any[], newSub: any[]) => newSub ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      getSyncHashMock.mockReturnValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      lastBlockMock.mockResolvedValue({ height: 1000 });
      // accountId "accId" matches the mocked encodeAccountId, so `oldOps` on a later sync is
      // passed through unchanged rather than re-encoded.
      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId: string, op: any) => ({
        id: op.hash,
        accountId: "accId",
        hash: op.hash,
        type: op.type,
        blockHeight: op.height,
        // Tied 1:1 to height so the real mergeOps's date-based sort agrees with block order.
        date: new Date(op.height * 1000),
        extra: {},
        senders: [],
        recipients: [],
      }));
    });

    afterEach(() => {
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: undefined });
    });

    test("from-scratch bounded sync retains the most recent operations, contiguously, with no gap at a page boundary and no duplicate ids", async () => {
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 5 });
      listOperationsMock
        .mockResolvedValueOnce({
          items: [coreOp("h9", 9), coreOp("h8", 8), coreOp("h7", 7)],
          next: "c1",
        })
        .mockResolvedValueOnce({
          items: [coreOp("h6", 6), coreOp("h5", 5), coreOp("h4", 4)],
          next: "c2",
        })
        .mockResolvedValueOnce({
          items: [coreOp("h3", 3), coreOp("h2", 2), coreOp("h1", 1)],
        });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      // The walk stopped after page 2 (6 raw ops >= bound 5): page 3 was never fetched.
      expect(listOperationsMock).toHaveBeenCalledTimes(2);
      // Store bound keeps the newest 5 of the 6 walked: h4 (height 4) is dropped.
      expect(result.operations?.map(op => op.blockHeight)).toEqual([9, 8, 7, 6, 5]);
      const ids = result.operations?.map(op => op.id) ?? [];
      expect(new Set(ids).size).toBe(ids.length);
      // `operationsCount` carries the retained count (5), not the true walked count (6).
      expect(result.operationsCount).toBe(5);
    });

    test("with the bound unset, the produced account is identical to today's: nothing is truncated", async () => {
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: undefined });
      listOperationsMock
        .mockResolvedValueOnce({
          items: [coreOp("h9", 9), coreOp("h8", 8), coreOp("h7", 7)],
          next: "c1",
        })
        .mockResolvedValueOnce({
          items: [coreOp("h6", 6), coreOp("h5", 5), coreOp("h4", 4)],
          next: "c2",
        })
        .mockResolvedValueOnce({
          items: [coreOp("h3", 3), coreOp("h2", 2), coreOp("h1", 1)],
        });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(listOperationsMock).toHaveBeenCalledTimes(3);
      expect(result.operations?.map(op => op.blockHeight)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
      expect(result.operationsCount).toBe(9);
    });

    test("a bounded stop drops every block sharing the last row's time, for a module that sorts by date", async () => {
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 3 });
      const timedOp = (hash: string, height: number, time: number) => ({
        ...coreOp(hash, height),
        tx: { failed: false, block: { height }, date: new Date(time) },
      });
      // Blocks 100 and 101 share a timestamp: the rest of block 100 can be on the next page too.
      listOperationsMock.mockResolvedValueOnce({
        items: [timedOp("h102", 102, 6000), timedOp("h100", 100, 5000), timedOp("h101", 101, 5000)],
        next: "c1",
      });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(result.operations?.map(op => op.blockHeight)).toEqual([102]);
    });

    test("stability across syncs: the stored count never exceeds the bound, no gap reappears, and the resume position derives from the newest retained operation", async () => {
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 3 });

      // Sync 1: two pages, walk-bounded to 4 raw ops (overshoots 3, whole page kept); store
      // bound then keeps only the newest 3.
      listOperationsMock
        .mockResolvedValueOnce({ items: [coreOp("h9", 9), coreOp("h8", 8)], next: "c1" })
        .mockResolvedValueOnce({ items: [coreOp("h7", 7), coreOp("h6", 6)] });

      const getShape = genericGetAccountShape(network, currency.id);
      const result1 = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(result1.operations?.map(op => op.blockHeight)).toEqual([9, 8, 7]);
      expect(result1.operationsCount).toBe(3);

      // Sync 2: minHeight must resume from the newest retained operation of sync 1 (height 9),
      // i.e. 10 -- not from the newest *walked* operation, which the store bound already dropped.
      listOperationsMock.mockResolvedValueOnce({
        items: [coreOp("h11", 11), coreOp("h10", 10)],
      });

      const result2 = await getShape(
        {
          address: "addr1",
          initialAccount: { ...result1, pendingOperations: [], subAccounts: [] },
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(listOperationsMock).toHaveBeenNthCalledWith(
        3,
        expect.anything(),
        "addr1",
        expect.objectContaining({ minHeight: 10 }),
      );
      // Still bounded to 3, contiguous, and no operation ever seen twice.
      expect(result2.operations?.map(op => op.blockHeight)).toEqual([11, 10, 9]);
      expect(result2.operationsCount).toBe(3);

      // Sync 3: same check one generation further -- the bound does not erode over time.
      listOperationsMock.mockResolvedValueOnce({
        items: [coreOp("h14", 14), coreOp("h13", 13), coreOp("h12", 12)],
      });

      const result3 = await getShape(
        {
          address: "addr1",
          initialAccount: { ...result2, pendingOperations: [], subAccounts: [] },
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      expect(listOperationsMock).toHaveBeenNthCalledWith(
        4,
        expect.anything(),
        "addr1",
        expect.objectContaining({ minHeight: 12 }),
      );
      expect(result3.operations?.map(op => op.blockHeight)).toEqual([14, 13, 12]);
      expect(result3.operationsCount).toBe(3);
    });

    test("a bounded history does not shrink the fresh token list, and no sub-account is emitted with a zero balance because of the bound", async () => {
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 2 });
      const tokenBalance = {
        asset: { type: "token", assetReference: "0xusdc", assetOwner: "addr1" },
        value: 500n,
      };
      getBalanceMock.mockResolvedValue([
        { asset: { type: "native" }, value: 0n, locked: 0n },
        tokenBalance,
      ]);
      const heldSubAccount = {
        id: "subAcc1",
        type: "TokenAccount",
        balance: new BigNumber(500),
        operations: [],
      };
      buildSubAccountsMock.mockReturnValue([heldSubAccount]);
      // One page of 3 (walk overshoots the bound of 2, keeping the whole page) then the store
      // bound trims the merged list back down to the newest 2.
      listOperationsMock.mockResolvedValueOnce({
        items: [coreOp("h7", 7), coreOp("h6", 6), coreOp("h5", 5)],
      });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      // The bound did truncate the history in this scenario (3 walked, 2 retained) ...
      expect(result.operations?.map(op => op.blockHeight)).toEqual([7, 6]);
      expect(result.operations).toHaveLength(2);
      // ... yet the fresh balance list handed to buildSubAccounts is untouched by it.
      expect(buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances).toEqual([tokenBalance]);
      expect(result.subAccounts).toEqual([heldSubAccount]);
      expect((result.subAccounts as any)[0].balance.toString()).toBe("500");
    });

    test("with the bound unset, listOperations still receives the page size as limit -- page cost and retention are independent", async () => {
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: undefined, pageSize: 100 });
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h1", 1)] });

      const getShape = genericGetAccountShape(network, currency.id);
      await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      // `limit` bounds what one page costs -- the crash safety, always on. `maxOperations` bounds
      // how much history is retained -- a product decision, unset here. Gating the first on the
      // second would make a paginated fetch unreachable without a retention figure, and on the
      // Ledger-explorer arm an absent `limit` means the exhaustive path that runs out of memory.
      const options = listOperationsMock.mock.calls[0][2];
      expect(Object.prototype.hasOwnProperty.call(options, "limit")).toBe(true);
      expect(options.limit).toBe(100);
    });

    test("with maxOperations set and no explicit pageSize, listOperations receives the resolved fallback page size as limit", async () => {
      // `pageSize: 100` here mirrors what `resolveOperationHistoryBound` itself resolves to when
      // no `pageSize` is configured (see `operationHistoryBound.test.ts`) -- this test is about
      // the call-site wiring: whatever page size the bound resolves to reaches `listOperations`
      // as `limit`, once and only once a bound applies.
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 5, pageSize: 100 });
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h1", 1)] });

      const getShape = genericGetAccountShape(network, currency.id);
      await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(listOperationsMock.mock.calls[0][2]).toMatchObject({ limit: 100 });
    });

    test("with both maxOperations and pageSize configured, listOperations receives the configured pageSize as limit", async () => {
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 5, pageSize: 250 });
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h1", 1)] });

      const getShape = genericGetAccountShape(network, currency.id);
      await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(listOperationsMock.mock.calls[0][2]).toMatchObject({ limit: 250 });
    });

    test("a multi-page bounded walk forwards the same limit on every page and still terminates at maxOperations, retaining the newest operations", async () => {
      // The walk bound (`maxOperations`) and the page size (`limit`) are independent knobs: this
      // proves neither masks the other -- the walk still stops once the bound is reached
      // regardless of how the pages happen to be sized, and every fetched page carried the
      // configured limit.
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 5, pageSize: 3 });
      listOperationsMock
        .mockResolvedValueOnce({
          items: [coreOp("h9", 9), coreOp("h8", 8), coreOp("h7", 7)],
          next: "c1",
        })
        .mockResolvedValueOnce({
          items: [coreOp("h6", 6), coreOp("h5", 5), coreOp("h4", 4)],
          next: "c2",
        })
        .mockResolvedValueOnce({
          items: [coreOp("h3", 3), coreOp("h2", 2), coreOp("h1", 1)],
        });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      // The walk stopped after page 2 (6 raw ops >= bound 5): page 3 was never fetched.
      expect(listOperationsMock).toHaveBeenCalledTimes(2);
      // Every fetched page carried the same configured limit.
      expect(listOperationsMock.mock.calls.map(call => call[2].limit)).toEqual([3, 3]);
      // Store bound keeps the newest 5 of the 6 walked: h4 (height 4) is dropped.
      expect(result.operations?.map(op => op.blockHeight)).toEqual([9, 8, 7, 6, 5]);
    });

    test("a resync whose walk is bound-truncated discards old parent operations and old sub-accounts instead of merging across the un-walked interval", async () => {
      // Old watermark: newest stored operation at height 3, so this round resumes at minHeight 4.
      // The walk is bound to 2 and the first page alone already reaches it with heights 10 and 9
      // -- `dropTrailingBlock` then cuts the lowest of those (9), leaving one new operation at
      // height 10. Naively merging that with the stored operation at height 3 would look
      // contiguous (two entries, newest-first) while hiding a real gap: heights 4-9 were never
      // walked, because the second page (which might hold them) was never fetched.
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 2 });
      // A pending operation that would confirm at height 2, below this round's cut: kept, it would
      // sit under a gap between it and height 10 that no later sync revisits.
      refreshOperationsMock.mockResolvedValue([
        {
          id: "pend-1",
          accountId: "accId",
          hash: "hpend",
          blockHeight: 2,
          type: "OUT",
          date: new Date(2000),
          extra: {},
          senders: [],
          recipients: [],
        },
      ]);
      listOperationsMock.mockResolvedValueOnce({
        items: [coreOp("h10", 10), coreOp("h9", 9)],
        next: "c1",
      });
      const oldSubAccounts = [{ id: "subOld", token: { id: "tok1" }, operations: [] }] as any;
      buildSubAccountsMock.mockReturnValue([{ id: "subNew" }]);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: "addr1",
          initialAccount: {
            blockHeight: 3,
            syncHash: "sync-hash",
            operations: [
              {
                id: "old1",
                accountId: "accId",
                hash: "hold",
                blockHeight: 3,
                type: "IN",
                date: new Date(3000),
                extra: {},
                senders: [],
                recipients: [],
              },
            ],
            pendingOperations: [{ id: "pend-1", hash: "hpend", accountId: "accId", type: "OUT" }],
            subAccounts: oldSubAccounts,
          },
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      // The second page was never fetched, so nothing here claims to know what, if anything, sits
      // in [4, 9] -- the walk stopped on the bound, not on a clean end of stream.
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      // The old operation at height 3 is gone: kept, it would sit right below height 10 with no
      // visible sign that heights 4-9 were skipped rather than empty.
      expect(result.operations?.map(op => op.blockHeight)).toEqual([10]);
      expect(refreshOperationsMock).not.toHaveBeenCalled();
      // Same treatment for the sub-account's operations -- zeroed, not the sub-account itself
      // dropped, so `mergeSubAccounts` still matches it against `newSubAccounts` and carries over
      // what an empty `oldSubAccounts` array would otherwise skip (see the dedicated test below).
      expect(mergeSubAccountsMock.mock.calls[0][0]).toEqual([
        { ...oldSubAccounts[0], operations: [] },
      ]);
    });

    test("a bounded (not from-scratch) round zeroes only a sub-account's operations, keeping pendingOperations, swapHistory, balanceHistoryCache and creationDate carried over", async () => {
      // An empty `oldSubAccounts` array (the fix two tests up, before this one) takes
      // `mergeSubAccounts`'s early-return path, which hands back the freshly built sub-account
      // as-is -- skipping the carry-over of these four fields from the stored one, none of which
      // `buildSubAccounts` can reconstruct (`swapHistory` in particular is local-only, never
      // re-derivable from chain data). Zeroing `operations` alone starves the merge of the old
      // rows without also losing that state.
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 1 });
      listOperationsMock.mockResolvedValueOnce({
        items: [coreOp("h10", 10), coreOp("h9", 9)],
        next: "c1",
      });
      const creationDate = new Date("2020-01-01");
      const oldSubAccounts = [
        {
          id: "subOld",
          token: { id: "tok1" },
          operations: [{ id: "stale-op" }],
          pendingOperations: [{ id: "pending-1" }],
          swapHistory: [{ swapId: "swap-1" }],
          balanceHistoryCache: { HOUR: { balances: [1], latestDate: 0 } },
          creationDate,
        },
      ] as any;
      buildSubAccountsMock.mockReturnValue([
        { id: "subNew", token: { id: "tok1" }, operations: [] },
      ]);
      // The real merge is what actually carries these fields over -- a mock replacing it would
      // only prove the call argument looks right, not that the fields survive.
      const { mergeSubAccounts: realMergeSubAccounts } = jest.requireActual("../buildSubAccounts");
      mergeSubAccountsMock.mockImplementation(realMergeSubAccounts);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        {
          address: "addr1",
          initialAccount: {
            blockHeight: 3,
            syncHash: "sync-hash",
            operations: [],
            pendingOperations: [],
            subAccounts: oldSubAccounts,
          },
          currency,
          derivationMode: "",
        } as any,
        { paginationConfig: {} as any },
      );

      const subAccount = (result.subAccounts as any[])[0];
      expect(subAccount.operations).toEqual([]);
      expect(subAccount.pendingOperations).toEqual([{ id: "pending-1" }]);
      expect(subAccount.swapHistory).toEqual([{ swapId: "swap-1" }]);
      expect(subAccount.balanceHistoryCache).toEqual({ HOUR: { balances: [1], latestDate: 0 } });
      expect(subAccount.creationDate).toBe(creationDate);
    });

    test("builds parent sub-operations from the bounded token accounts, as a restored account does", async () => {
      // The token has two rows, a newer token-only one (h10) and the token part of h9. Bounded at 1,
      // its account keeps only h10, while the parent h9 is kept. A restored account recomputes h9's
      // sub-operations from that stored, bounded account; the synced one must match it.
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 1 });
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h9", 9)] });
      const tokenRow = (hash: string, height: number) => ({
        id: `tok-${hash}`,
        accountId: "subNew",
        hash,
        blockHeight: height,
        type: "IN",
        date: new Date(height * 1000),
        extra: {},
        senders: [],
        recipients: [],
      });
      buildSubAccountsMock.mockReturnValue([
        {
          id: "subNew",
          token: { id: "tok1" },
          operations: [tokenRow("h10", 10), tokenRow("h9", 9)],
          pendingOperations: [],
        },
      ]);
      const { mergeSubAccounts: realMergeSubAccounts } = jest.requireActual("../buildSubAccounts");
      mergeSubAccountsMock.mockImplementation(realMergeSubAccounts);
      const { inferSubOperations: realInferSubOperations } = jest.requireActual(
        "@ledgerhq/ledger-wallet-framework/serialization",
      );
      inferSubOperationsMock.mockImplementation(realInferSubOperations);

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      const subAccounts = result.subAccounts as any[];
      expect(subAccounts[0].operations.map((op: any) => op.hash)).toEqual(["h10"]);
      const parent = result.operations?.find(op => op.hash === "h9");
      expect(parent?.subOperations).toEqual(realInferSubOperations("h9", subAccounts));
      expect(parent?.subOperations).toEqual([]);
    });

    describe("sub-operation links", () => {
      const tokenRow = (id: string, hash: string, height: number) => ({
        id,
        accountId: "subNew",
        hash,
        blockHeight: height,
        type: "IN",
        date: new Date(height * 1000),
        extra: {},
        senders: [],
        recipients: [],
      });
      const { inferSubOperations: realInferSubOperations } = jest.requireActual(
        "@ledgerhq/ledger-wallet-framework/serialization",
      );

      beforeEach(() => {
        const { mergeSubAccounts: realMergeSubAccounts } =
          jest.requireActual("../buildSubAccounts");
        mergeSubAccountsMock.mockImplementation(realMergeSubAccounts);
        inferSubOperationsMock.mockImplementation(realInferSubOperations);
      });

      test("a parent carried over from storage drops the sub-operation the token bound evicted, as a restored account does", async () => {
        // Resumed sync, bound 2. The token's stored row h9 is pushed out by two newer ones (t11 is
        // token-only, h10 also has a parent), while the parent h9 itself still fits in the parent
        // bound -- carried over from storage with its old link to the evicted row.
        resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 2 });
        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h10", 10)] });
        buildSubAccountsMock.mockReturnValue([
          {
            id: "subNew",
            token: { id: "tok1" },
            operations: [tokenRow("tok-t11", "t11", 11), tokenRow("tok-h10", "h10", 10)],
            pendingOperations: [],
          },
        ]);
        const evicted = tokenRow("tok-h9", "h9", 9);
        const storedParent = {
          id: "h9",
          accountId: "accId",
          hash: "h9",
          type: "IN",
          blockHeight: 9,
          date: new Date(9 * 1000),
          extra: {},
          senders: [],
          recipients: [],
          subOperations: [evicted],
        };

        const getShape = genericGetAccountShape(network, currency.id);
        const result = await getShape(
          {
            address: "addr1",
            initialAccount: {
              blockHeight: 9,
              syncHash: "sync-hash",
              operations: [storedParent],
              pendingOperations: [],
              subAccounts: [
                {
                  id: "subNew",
                  token: { id: "tok1" },
                  operations: [evicted],
                  pendingOperations: [],
                },
              ],
            },
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        const subAccounts = result.subAccounts as any[];
        expect(subAccounts[0].operations.map((op: any) => op.hash)).toEqual(["t11", "h10"]);
        const parent = result.operations?.find(op => op.hash === "h9");
        expect(parent?.subOperations).toEqual(realInferSubOperations("h9", subAccounts));
        expect(parent?.subOperations).toEqual([]);
      });

      test("a parent carried over from storage follows a token row the merge replaced under the same id", async () => {
        // The stored token row for h9 is corrected by this sync (a different sender, as after a
        // reorg): `mergeOps` swaps in the new object under the same id. The stored parent h9 still
        // holds the old one, so an id comparison alone would keep it.
        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h10", 10)] });
        const stale = tokenRow("tok-h9", "h9", 9);
        const corrected = { ...tokenRow("tok-h9", "h9", 9), senders: ["corrected"] };
        buildSubAccountsMock.mockReturnValue([
          { id: "subNew", token: { id: "tok1" }, operations: [corrected], pendingOperations: [] },
        ]);
        const storedParent = {
          id: "h9",
          accountId: "accId",
          hash: "h9",
          type: "IN",
          blockHeight: 9,
          date: new Date(9 * 1000),
          extra: {},
          senders: [],
          recipients: [],
          subOperations: [stale],
        };

        const getShape = genericGetAccountShape(network, currency.id);
        const result = await getShape(
          {
            address: "addr1",
            initialAccount: {
              blockHeight: 9,
              syncHash: "sync-hash",
              operations: [storedParent],
              pendingOperations: [],
              subAccounts: [
                { id: "subNew", token: { id: "tok1" }, operations: [stale], pendingOperations: [] },
              ],
            },
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        const subAccounts = result.subAccounts as any[];
        expect(subAccounts[0].operations[0]).toBe(corrected);
        const parent = result.operations?.find(op => op.hash === "h9");
        expect(parent?.subOperations?.[0]).toBe(corrected);
      });

      test("a parent whose token transfer just confirmed links the confirmed row only, not the optimistic one still pending", async () => {
        // The stored token account still holds the optimistic row for h9 -- `postSync` prunes it
        // only after this shape is built.
        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h9", 9)] });
        buildSubAccountsMock.mockReturnValue([
          {
            id: "subNew",
            token: { id: "tok1" },
            operations: [tokenRow("tok-h9", "h9", 9)],
            pendingOperations: [],
          },
        ]);

        const getShape = genericGetAccountShape(network, currency.id);
        const result = await getShape(
          {
            address: "addr1",
            initialAccount: {
              blockHeight: 8,
              syncHash: "sync-hash",
              operations: [],
              pendingOperations: [],
              subAccounts: [
                {
                  id: "subNew",
                  token: { id: "tok1" },
                  operations: [],
                  pendingOperations: [tokenRow("tok-h9-optimistic", "h9", 9)],
                },
              ],
            },
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        const parent = result.operations?.find(op => op.hash === "h9");
        expect(parent?.subOperations?.map((op: any) => op.id)).toEqual(["tok-h9"]);
      });
    });

    test("a first sync whose newest rows are all failed-incoming walks past them instead of retaining nothing", async () => {
      // Counted raw, this first page reaches the bound on its own and the walk stops there; the
      // filter then leaves nothing, the shape keeps `blockHeight: 0`, and every later sync reads as
      // from-scratch and walks the same page again. Filtered before the count, the page is empty
      // and the walk moves on to rows it can keep.
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 1 });
      const failed = (hash: string, height: number) => ({
        ...coreOp(hash, height),
        tx: { failed: true, block: { height } },
      });
      listOperationsMock
        .mockResolvedValueOnce({ items: [failed("h10", 10), failed("h9", 9)], next: "c1" })
        .mockResolvedValueOnce({ items: [coreOp("h8", 8), coreOp("h7", 7)], next: "c2" });

      const getShape = genericGetAccountShape(network, currency.id);
      const result = await getShape(
        { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );

      expect(listOperationsMock).toHaveBeenCalledTimes(2);
      expect(result.operations?.map(op => op.blockHeight)).toEqual([8]);
      expect(result.blockHeight).not.toBe(0);
    });

    describe("a NONE row for a transaction that changed nothing", () => {
      const noneOp = (hash: string, height: number) => ({ ...coreOp(hash, height), type: "NONE" });

      test("is stored, so the next sync resumes above it instead of downloading it again", async () => {
        resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: undefined });
        // Sync 1: a real operation at 9, then two transactions at 11 and 12 that changed nothing.
        listOperationsMock.mockResolvedValueOnce({
          items: [noneOp("spam12", 12), noneOp("spam11", 11), coreOp("h9", 9)],
        });

        const getShape = genericGetAccountShape(network, currency.id);
        const result1 = await getShape(
          { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
          { paginationConfig: {} as any },
        );

        expect(result1.operations?.map(op => [op.type, op.blockHeight])).toEqual([
          ["NONE", 12],
          ["NONE", 11],
          ["IN", 9],
        ]);

        // Sync 2: resumes at 13. Without the NONE rows it would resume at 10, and fetch 11 and 12
        // again, on this sync and every later one.
        listOperationsMock.mockResolvedValueOnce({ items: [] });
        await getShape(
          {
            address: "addr1",
            initialAccount: { ...result1, pendingOperations: [], subAccounts: [] },
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        expect(listOperationsMock).toHaveBeenNthCalledWith(
          2,
          expect.anything(),
          "addr1",
          expect.objectContaining({ minHeight: 13 }),
        );
      });

      test("counts toward a bounded walk like any row, and the resume point stays on what was fetched", async () => {
        resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 2 });
        // The bound stops the walk after the first page: the second page is never fetched.
        listOperationsMock
          .mockResolvedValueOnce({ items: [noneOp("spam12", 12), coreOp("h11", 11)], next: "c1" })
          .mockResolvedValueOnce({ items: [coreOp("h9", 9)] });

        const getShape = genericGetAccountShape(network, currency.id);
        const result1 = await getShape(
          { address: "addr1", initialAccount: undefined, currency, derivationMode: "" } as any,
          { paginationConfig: {} as any },
        );

        expect(listOperationsMock).toHaveBeenCalledTimes(1);
        // The bounded stop drops the block it cut into (11), as for any row; the NONE row stays.
        expect(result1.operations?.map(op => [op.type, op.blockHeight])).toEqual([["NONE", 12]]);

        listOperationsMock.mockReset();
        listOperationsMock.mockResolvedValueOnce({ items: [] });
        await getShape(
          {
            address: "addr1",
            initialAccount: { ...result1, pendingOperations: [], subAccounts: [] },
            currency,
            derivationMode: "",
          } as any,
          { paginationConfig: {} as any },
        );

        // The newest row fetched, never a height the walk did not reach.
        expect(listOperationsMock).toHaveBeenCalledWith(
          expect.anything(),
          "addr1",
          expect.objectContaining({ minHeight: 13 }),
        );
      });
    });
  });

  describe("resumable token discovery", () => {
    const network = "mainnet";
    const currency = { id: "ethereum", name: "Ethereum" };
    const getAssetFromTokenMock = jest.fn();

    const subAccount = (contract: string) =>
      ({ type: "TokenAccount", token: { id: `ethereum/erc20/${contract}` } }) as any;

    beforeEach(() => {
      getSyncHashMock.mockResolvedValue("sync-hash");
      getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
      extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 100 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      getAssetFromTokenMock.mockImplementation((token: any) => ({
        type: "erc20",
        assetReference: token.id,
      }));
      getBridgeApiMock.mockImplementation(() => ({
        ...defaultBridgeApi(),
        getAssetFromToken: getAssetFromTokenMock,
        // Declaring `balanceOptions` is what marks a family as accepting the parameter at all,
        // and therefore the resume fields; evm declares one, which is why it is the family that
        // gets them.
        balanceOptions: {},
      }));
    });

    const syncWith = (initialAccount: any) =>
      genericGetAccountShape(network, "local")(
        { address: "0xabc", currency, derivationMode: "", initialAccount } as any,
        { paginationConfig: {}, blacklistedTokenIds: [] } as any,
      );

    it("hands the module what the account already holds, and the height to resume from", async () => {
      await syncWith({
        blockHeight: 50,
        syncHash: "sync-hash",
        operations: [{ blockHeight: 42, hash: "h", accountId: "accId", type: "IN" }],
        pendingOperations: [],
        subAccounts: [subAccount("0xaaa"), subAccount("0xbbb")],
      });

      const options = getBalanceMock.mock.calls[0][2];
      expect(options.scanAssetsMinHeight).toBe(43); // newest stored operation + 1, the same watermark the walk uses
      expect(options.knownAssets).toEqual([
        { type: "erc20", assetReference: "ethereum/erc20/0xaaa" },
        { type: "erc20", assetReference: "ethereum/erc20/0xbbb" },
      ]);
    });

    it("resumes from nothing when the token list changed, so a newly listed token is still found", async () => {
      // The completeness `scanAssetsMinHeight` demands is held by `syncHash`: it covers the currency's CAL
      // list and the blacklist, so a token becoming listed invalidates the resume rather than
      // leaving it permanently undiscovered.
      await syncWith({
        blockHeight: 50,
        syncHash: "a-different-hash",
        operations: [{ blockHeight: 42, hash: "h", accountId: "accId", type: "IN" }],
        pendingOperations: [],
        subAccounts: [subAccount("0xaaa")],
      });

      const options = getBalanceMock.mock.calls[0][2];
      expect(options.scanAssetsMinHeight).toBeUndefined();
      expect(options.knownAssets).toBeUndefined();
    });

    it("passes neither option when the account holds no token yet", async () => {
      await syncWith({
        blockHeight: 50,
        syncHash: "sync-hash",
        operations: [{ blockHeight: 42, hash: "h", accountId: "accId", type: "IN" }],
        pendingOperations: [],
        subAccounts: [],
      });

      const options = getBalanceMock.mock.calls[0][2];
      expect(options.scanAssetsMinHeight).toBeUndefined();
      expect(options.knownAssets).toBeUndefined();
    });

    it("calls a family that declares no balance options with none at all, tokens or not", async () => {
      // coin-tron and coin-casper wrap `getBalance` in `rejectBalanceOptions`, which throws on any
      // truthy options value -- `{}` included. So a family that declares no `balanceOptions` must
      // keep receiving `undefined`, even for an account whose sub-accounts would otherwise produce
      // a `knownAssets` list. Both are routed through this framework, and tron holds TRC20 tokens.
      getBridgeApiMock.mockImplementation(() => ({
        ...defaultBridgeApi(),
        getAssetFromToken: getAssetFromTokenMock,
      }));

      await syncWith({
        blockHeight: 50,
        syncHash: "sync-hash",
        operations: [{ blockHeight: 42, hash: "h", accountId: "accId", type: "IN" }],
        pendingOperations: [],
        subAccounts: [subAccount("0xaaa")],
      });

      expect(getBalanceMock.mock.calls[0][2]).toBeUndefined();
      // Called exactly once per sub-account -- the pre-existing vanished-token check just below,
      // which is unconditional by design. Not twice: `getAssetFromToken` is not guaranteed
      // side-effect-free for a family that declares one without declaring `balanceOptions`
      // (coin-tron does both), and a second, knownAssets-deriving call would be wasted regardless.
      expect(getAssetFromTokenMock).toHaveBeenCalledTimes(1);
    });

    it("does not fail the sync when a resumed family's getAssetFromToken throws deriving knownAssets", async () => {
      // The same guard `vanishedTokenBalances` already needs (see above): a throwing family
      // implementation must not fail the whole sync over one sub-account it is merely trying to
      // describe to the module, on a call whose entire purpose is a caller-side optimization.
      //
      // Falls all the way back to an unscoped scan rather than a partial `knownAssets`: the
      // module reads that list as *every* asset already held, and one that failed to convert
      // would be missing from both the list and the scanned window if it hasn't moved since the
      // watermark -- gone from the balance response, not merely stale.
      getAssetFromTokenMock.mockImplementationOnce(() => {
        throw new Error("boom");
      });

      await expect(
        syncWith({
          blockHeight: 50,
          syncHash: "sync-hash",
          operations: [{ blockHeight: 42, hash: "h", accountId: "accId", type: "IN" }],
          pendingOperations: [],
          subAccounts: [subAccount("0xaaa"), subAccount("0xbbb")],
        }),
      ).resolves.toBeDefined();

      expect(getBalanceMock.mock.calls[0][2]).toEqual({});
    });

    it("falls back the same way when a conversion returns undefined rather than throwing", async () => {
      getAssetFromTokenMock.mockReturnValueOnce(undefined);

      await syncWith({
        blockHeight: 50,
        syncHash: "sync-hash",
        operations: [{ blockHeight: 42, hash: "h", accountId: "accId", type: "IN" }],
        pendingOperations: [],
        subAccounts: [subAccount("0xaaa"), subAccount("0xbbb")],
      });

      expect(getBalanceMock.mock.calls[0][2]).toEqual({});
    });

    describe("a token received between the balance read and the walk", () => {
      const resumed = {
        blockHeight: 50,
        syncHash: "sync-hash",
        operations: [{ blockHeight: 42, hash: "h", accountId: "accId", type: "IN" }],
        pendingOperations: [],
        subAccounts: [subAccount("0xaaa")],
      };
      const native = { asset: { type: "native" }, value: 0n, locked: 0n };
      const held = { asset: { type: "erc20", assetReference: "ethereum/erc20/0xaaa" }, value: 1n };
      // Casing differs from the walked op on purpose: references are matched case-insensitively.
      const received = {
        asset: { type: "erc20", assetReference: "ethereum/erc20/0xBbB" },
        value: 5n,
      };
      // Listed tokens are resolved by reference; anything else is unlisted (spam).
      const getTokenFromAssetMock = jest.fn();

      beforeEach(() => {
        // Reset, not just cleared: a `...Once` response a test leaves unconsumed would otherwise
        // answer the next test's call.
        getBalanceMock.mockReset();
        // Listed tokens are resolved by reference; anything else is unlisted (spam).
        getTokenFromAssetMock
          .mockReset()
          .mockImplementation(async (asset: any) =>
            ["ethereum/erc20/0xbbb", "ethereum/erc20/0xeee"].includes(
              asset.assetReference.toLowerCase(),
            )
              ? { id: asset.assetReference.toLowerCase() }
              : undefined,
          );
        getBridgeApiMock.mockImplementation(() => ({
          ...defaultBridgeApi(),
          getAssetFromToken: getAssetFromTokenMock,
          getTokenFromAsset: getTokenFromAssetMock,
          balanceOptions: {},
        }));
      });

      const walkTransferOf = (...assetReferences: string[]) => {
        listOperationsMock.mockResolvedValueOnce({
          items: assetReferences.map((assetReference, i) => ({
            hash: `h${60 + i}`,
            type: "IN",
            tx: { failed: false, block: { height: 60 } },
            height: 60,
            asset: { type: "erc20", assetReference, assetOwner: "0xabc" },
          })),
          next: undefined,
        });
        adaptCoreOperationToLiveOperationMock.mockImplementation((_accId: string, op: any) => ({
          id: op.hash,
          accountId: "accId",
          hash: op.hash,
          type: op.type,
          blockHeight: op.height,
          date: new Date(op.height * 1000),
          extra: { assetReference: op.asset.assetReference, assetOwner: op.asset.assetOwner },
          senders: [],
          recipients: [],
        }));
      };
      const tokenBalancesHandedToSubAccounts = () =>
        buildSubAccountsMock.mock.calls[0][0].allTokenAssetsBalances.map(
          (b: any) => b.asset.assetReference,
        );

      it("adds that token to knownAssets, reads balances again from the same height, and keeps only its entry", async () => {
        getBalanceMock
          .mockResolvedValueOnce([native, held])
          .mockResolvedValueOnce([native, held, received]);
        walkTransferOf("ethereum/erc20/0xbbb");

        await syncWith(resumed);

        expect(getBalanceMock).toHaveBeenCalledTimes(2);
        const [first, second] = getBalanceMock.mock.calls.map(call => call[2]);
        expect(second.scanAssetsMinHeight).toBe(first.scanAssetsMinHeight);
        expect(second.knownAssets).toEqual([
          ...first.knownAssets,
          { type: "erc20", assetReference: "ethereum/erc20/0xbbb" },
        ]);
        expect(tokenBalancesHandedToSubAccounts()).toEqual([
          "ethereum/erc20/0xaaa",
          "ethereum/erc20/0xBbB",
        ]);
      });

      it("does not read balances again for a walked token the family does not list", async () => {
        getBalanceMock.mockResolvedValueOnce([native, held]);
        walkTransferOf("0xspam");

        await syncWith(resumed);

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
      });

      it("does not read balances again for a walked token the user blacklisted", async () => {
        getBalanceMock.mockResolvedValueOnce([native, held]);
        walkTransferOf("ethereum/erc20/0xeee");

        await genericGetAccountShape(network, "local")(
          { address: "0xabc", currency, derivationMode: "", initialAccount: resumed } as any,
          { paginationConfig: {}, blacklistedTokenIds: ["ethereum/erc20/0xeee"] } as any,
        );

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
      });

      it("looks walked tokens up in bounded batches, not all at once", async () => {
        getBalanceMock.mockResolvedValueOnce([native, held]);
        const references = Array.from({ length: 120 }, (_, i) => `0xspam${i}`);
        walkTransferOf(...references);
        let inFlight = 0;
        let peak = 0;
        getTokenFromAssetMock.mockImplementation(async () => {
          inFlight++;
          peak = Math.max(peak, inFlight);
          await new Promise(resolve => setTimeout(resolve, 0));
          inFlight--;
          return undefined;
        });

        await syncWith(resumed);

        expect(getTokenFromAssetMock).toHaveBeenCalledTimes(references.length);
        expect(peak).toBeGreaterThan(1);
        expect(peak).toBeLessThanOrEqual(50);
        expect(getBalanceMock).toHaveBeenCalledTimes(1);
      });

      it("does not read balances again when every walked token already has its balance", async () => {
        getBalanceMock.mockResolvedValueOnce([native, held]);
        walkTransferOf("ethereum/erc20/0xAAA");

        await syncWith(resumed);

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
      });

      describe("with exactAssetMatch", () => {
        const heldWithOwner = { ...held, asset: { ...held.asset, assetOwner: "0xabc" } };
        const heldUpperCase = {
          ...heldWithOwner,
          asset: { ...heldWithOwner.asset, assetReference: "ethereum/erc20/0xAAA" },
        };

        beforeEach(() => {
          getAssetFromTokenMock.mockImplementation((token: { id: string }) => ({
            type: "erc20",
            assetReference: token.id,
            assetOwner: "0xabc",
          }));
          getTokenFromAssetMock.mockImplementation(async (asset: { assetReference: string }) => ({
            id: asset.assetReference,
          }));
          getBridgeApiMock.mockImplementation(() => ({
            ...defaultBridgeApi(),
            getAssetFromToken: getAssetFromTokenMock,
            getTokenFromAsset: getTokenFromAssetMock,
            balanceOptions: {},
            exactAssetMatch: true,
          }));
        });

        it("treats a walked reference that differs only by case as another token", async () => {
          getBalanceMock
            .mockResolvedValueOnce([native, heldWithOwner])
            .mockResolvedValueOnce([native, heldWithOwner, heldUpperCase]);
          walkTransferOf("ethereum/erc20/0xAAA");

          await syncWith(resumed);

          expect(getBalanceMock).toHaveBeenCalledTimes(2);
          expect(tokenBalancesHandedToSubAccounts()).toEqual([
            "ethereum/erc20/0xaaa",
            "ethereum/erc20/0xAAA",
          ]);
        });
      });

      it("reconciles after an unscoped read too, so the token is stored for the next, scoped sync", async () => {
        // A full read (outdated hash) finds A; B arrives before the walk. Stored now, B becomes a
        // sub-account, and so part of the `knownAssets` the next sync scopes its scan to.
        getBalanceMock
          .mockResolvedValueOnce([native, held])
          .mockResolvedValueOnce([native, held, received]);
        walkTransferOf("ethereum/erc20/0xbbb");

        await syncWith({ ...resumed, syncHash: "outdated-sync-hash" });

        expect(getBalanceMock).toHaveBeenCalledTimes(2);
        const [first, second] = getBalanceMock.mock.calls.map(call => call[2]);
        expect(first.knownAssets).toBeUndefined();
        expect(second.scanAssetsMinHeight).toBeUndefined();
        expect(second.knownAssets).toEqual([
          { type: "erc20", assetReference: "ethereum/erc20/0xbbb" },
        ]);
        expect(tokenBalancesHandedToSubAccounts()).toEqual([
          "ethereum/erc20/0xaaa",
          "ethereum/erc20/0xBbB",
        ]);
      });

      it("fails the sync when a walked token's lookup fails, rather than reading it as unlisted", async () => {
        // Read as unlisted, the token would be skipped while this sync advances the watermark
        // past its transfer; failed, the next attempt resumes from the same watermark.
        getBalanceMock.mockResolvedValueOnce([native, held]);
        walkTransferOf("ethereum/erc20/0xbbb");
        getTokenFromAssetMock.mockRejectedValueOnce(new Error("store unreachable"));

        await expect(syncWith(resumed)).rejects.toThrow("store unreachable");
        expect(buildSubAccountsMock).not.toHaveBeenCalled();
      });
    });
  });

  describe("fee paid in a token", () => {
    const address = "0xAbC";
    const usdtFeeAsset = { type: "erc20", assetReference: "0xUsdt" };
    const usdtAsset = { type: "erc20", assetReference: "0xUSDT", assetOwner: address };
    const usdtToken = { id: "ethereum/erc20/usdt" };
    const native = { asset: { type: "native" }, value: 100n, locked: 0n };
    const coreOperation = (overrides: Record<string, unknown> = {}) => ({
      id: "core-op",
      asset: { type: "native" },
      type: "FEES",
      value: 0n,
      senders: [address],
      recipients: ["0xContract"],
      tx: {
        hash: "0xhash",
        fees: 1601n,
        feesAsset: usdtFeeAsset,
        feesPayer: address,
        block: { hash: "0xblock", height: 10, time: new Date("2026-11-18T00:00:00Z") },
        date: new Date("2026-11-18T00:00:00Z"),
        failed: false,
      },
      ...overrides,
    });

    afterEach(() => {
      getBridgeApiMock.mockImplementation(defaultBridgeApi);
    });

    const syncWith = async ({
      operations = [coreOperation()],
      tokenBalances = [],
      bridgeApi = {},
    }: {
      operations?: unknown[];
      tokenBalances?: unknown[];
      bridgeApi?: Record<string, unknown>;
    } = {}) => {
      getBridgeApiMock.mockImplementation(() => ({
        ...defaultBridgeApi(),
        getAssetFromToken: () => usdtAsset,
        ...bridgeApi,
      }));
      getTokenFromAssetMock.mockResolvedValue(usdtToken);
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockReturnValue({ value: 100n, locked: 0n });
      getBalanceMock.mockResolvedValue([native, ...tokenBalances]);
      listOperationsMock.mockResolvedValue({ items: operations, next: undefined });
      lastBlockMock.mockResolvedValue({ height: 20 });
      adaptCoreOperationToLiveOperationMock.mockImplementation((...args: any[]) =>
        jest.requireActual("../utils").adaptCoreOperationToLiveOperation(...args),
      );
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
      buildSubAccountsMock.mockReturnValue([]);
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps);

      const shape: any = await genericGetAccountShape("mainnet", "ethereum")(
        {
          address,
          currency: { id: "ethereum", name: "Ethereum" },
          derivationMode: "",
          initialAccount: undefined,
        } as any,
        { paginationConfig: {} as any },
      );
      return { shape, subAccountInput: buildSubAccountsMock.mock.calls[0][0] };
    };

    it("hands the fee token a FEES operation and turns the native carrier into NONE", async () => {
      const { shape, subAccountInput } = await syncWith({
        tokenBalances: [{ asset: usdtAsset, value: 5000n }],
      });

      expect(subAccountInput.operations).toEqual([
        expect.objectContaining({
          hash: "0xhash",
          type: "FEES",
          value: new BigNumber(1601),
          extra: expect.objectContaining({
            ledgerOpType: "FEES",
            assetReference: "0xUSDT",
            assetOwner: address,
          }),
        }),
      ]);
      expect(subAccountInput.allTokenAssetsBalances).toEqual([{ asset: usdtAsset, value: 5000n }]);
      expect(shape.operations).toEqual([
        expect.objectContaining({
          id: "accId-0xhash-NONE",
          type: "NONE",
          value: new BigNumber(0),
          fee: new BigNumber(0),
          extra: expect.objectContaining({ feeAsset: usdtFeeAsset, feeAmount: "1601" }),
        }),
      ]);
    });

    it("replaces a value-0 FEES operation of the fee token with the charged one", async () => {
      const { subAccountInput } = await syncWith({
        operations: [coreOperation({ asset: usdtAsset })],
        tokenBalances: [{ asset: usdtAsset, value: 5000n }],
      });

      expect(subAccountInput.operations).toEqual([
        expect.objectContaining({ type: "FEES", value: new BigNumber(1601) }),
      ]);
    });

    it("keeps a native transfer of a transaction whose fee was paid in a token", async () => {
      const { shape } = await syncWith({
        operations: [coreOperation({ type: "OUT", value: 7n })],
        tokenBalances: [{ asset: usdtAsset, value: 5000n }],
      });

      expect(shape.operations).toEqual([
        expect.objectContaining({ type: "OUT", value: new BigNumber(7), fee: new BigNumber(0) }),
      ]);
    });

    it("gives the fee token a 0 balance when the family's balance lists every token", async () => {
      const { subAccountInput } = await syncWith({ bridgeApi: { balanceListsEveryToken: true } });

      expect(subAccountInput.allTokenAssetsBalances).toEqual([{ value: 0n, asset: usdtAsset }]);
    });

    it("gives the fee token no balance when nothing tells it", async () => {
      const { subAccountInput } = await syncWith();

      expect(subAccountInput.allTokenAssetsBalances).toEqual([]);
    });

    it("charges nothing in a token for a fee another account paid", async () => {
      const { subAccountInput } = await syncWith({
        operations: [
          coreOperation({ tx: { ...coreOperation().tx, feesPayer: "0xOther" }, type: "IN" }),
        ],
        tokenBalances: [{ asset: usdtAsset, value: 5000n }],
      });

      expect(subAccountInput.operations).toEqual([]);
    });

    it("keeps a native fee as today", async () => {
      const { shape, subAccountInput } = await syncWith({
        operations: [
          coreOperation({ tx: { ...coreOperation().tx, feesAsset: { type: "native" } } }),
        ],
      });

      expect(subAccountInput.operations).toEqual([]);
      expect(shape.operations).toEqual([
        expect.objectContaining({ type: "FEES", value: new BigNumber(1601) }),
      ]);
    });
  });

  describe("balance pool rows", () => {
    const network = "mainnet";
    const currency = { id: "tezos", name: "Tezos" };
    const native = { type: "native" as const };
    const position = (uid: string, amount: bigint) => ({
      uid,
      address: "tz1pools",
      state: "active" as const,
      asset: native,
      amount,
    });

    beforeEach(() => {
      getSyncHashMock.mockReturnValue("sync-hash");
      listOperationsMock.mockResolvedValue({ items: [], next: undefined });
      buildSubAccountsMock.mockReturnValue([]);
      lastBlockMock.mockResolvedValue({ height: 0 });
      mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      inferSubOperationsMock.mockReturnValue([]);
    });

    const shapeFor = async (balances: unknown[], bridgeApi: Record<string, unknown> = {}) => {
      getBalanceMock.mockResolvedValue(balances);
      getBridgeApiMock.mockImplementationOnce(() => ({ ...defaultBridgeApi(), ...bridgeApi }));
      const getShape = genericGetAccountShape(network, currency.id);
      return getShape(
        { address: "tz1pools", initialAccount: undefined, currency, derivationMode: "" } as any,
        { paginationConfig: {} as any },
      );
    };

    test("leaves balances undefined for a module without pool rows", async () => {
      extractBalanceMock.mockReturnValue({ value: 100n, locked: 10n });

      const result = await shapeFor([{ value: 100n, locked: 10n, asset: native }]);

      expect(result).toHaveProperty("balances", undefined);
      expect(result.balance).toEqual(new BigNumber(100));
      expect(result.spendableBalance).toEqual(new BigNumber(90));
    });

    test("sums the pool rows into the totals and puts them on the shape", async () => {
      const result = await shapeFor([
        { value: 60n, locked: 5n, asset: native, pool: "public" },
        { value: 40n, locked: 40n, asset: native, pool: "shielded", private: true },
      ]);

      expect(result.balance).toEqual(new BigNumber(100));
      expect(result.spendableBalance).toEqual(new BigNumber(55));
      expect(result.balances).toEqual([
        { value: new BigNumber(60), locked: new BigNumber(5), pool: "public" },
        { value: new BigNumber(40), locked: new BigNumber(40), pool: "shielded", private: true },
      ]);
      expect(extractBalanceMock).not.toHaveBeenCalled();
    });

    test("keeps an untagged public row next to a private row", async () => {
      const result = await shapeFor([
        { value: 60n, asset: native },
        { value: 40n, asset: native, private: true },
      ]);

      expect(result.balance).toEqual(new BigNumber(100));
      expect(result.balances).toEqual([
        { value: new BigNumber(60) },
        { value: new BigNumber(40), private: true },
      ]);

      const account = withAccountBalances({ ...result, id: "acc" } as unknown as Account, {
        account: result.balances,
      });
      expect(account.balances).toEqual(result.balances);
    });

    test("keeps stake rows out of the totals unless the family partitions, then folds them into the public row", async () => {
      const stake = {
        value: 30n,
        locked: 30n,
        asset: native,
        stake: position("delegation-tz1pools", 30n),
      };
      const rows = [{ value: 70n, asset: native, pool: "public" }, stake];

      const inside = await shapeFor(rows, { usesStakingPositions: true });
      expect(inside.balance).toEqual(new BigNumber(70));
      expect(inside.balances).toEqual([{ value: new BigNumber(70), pool: "public" }]);

      const partitioned = await shapeFor(rows, {
        usesStakingPositions: true,
        partitionsNativeBalance: true,
      });
      expect(partitioned.balance).toEqual(new BigNumber(100));
      expect(partitioned.spendableBalance).toEqual(new BigNumber(70));
      const folded = [{ value: new BigNumber(100), locked: new BigNumber(30), pool: "public" }];
      expect(partitioned.balances).toEqual(folded);

      const account = withAccountBalances({ ...partitioned, id: "acc" } as unknown as Account, {
        account: partitioned.balances,
      });
      expect(account.balances).toEqual(folded);
    });
  });

  describe("syncsHistoryOnStateChange", () => {
    const network = "mainnet";
    const currency = { id: "near", name: "NEAR" };
    const NOW = 1_700_000_000_000;
    const MINUTE = 60 * 1000;
    const nativeBalance = (value: bigint) => [{ asset: { type: "native" }, value, locked: 0n }];
    const coreOp = (hash: string, height: number) => ({
      hash,
      type: "IN",
      tx: { failed: false, block: { height } },
      height,
    });
    const storedAccount = (overrides: Record<string, unknown> = {}) => ({
      blockHeight: 50,
      syncHash: "sync-hash",
      spendableBalance: new BigNumber(100),
      operations: [
        {
          id: "h1",
          hash: "h1",
          accountId: "accId",
          type: "IN",
          blockHeight: 42,
          date: new Date(42_000),
        },
      ],
      pendingOperations: [],
      subAccounts: [],
      stakingPositions: [{ delegate: "pool-a" }, { delegate: "pool-b" }, {}],
      ...overrides,
    });
    const sync = (initialAccount: any) =>
      genericGetAccountShape(network, "local")(
        { address: "addr1", currency, derivationMode: "", initialAccount } as any,
        { paginationConfig: {} as any },
      );
    // What the next sync finds stored: the shape merged over the account, as `makeSync` does.
    const persist = (account: any, shape: any) => ({ ...account, ...shape });
    const useBridge = (overrides: Record<string, unknown> = {}) =>
      getBridgeApiMock.mockImplementation(() => ({
        ...defaultBridgeApi(),
        syncsHistoryOnStateChange: true,
        ...overrides,
      }));
    let now = NOW;

    beforeEach(() => {
      listOperationsMock.mockReset();
      getBalanceMock.mockReset();
      getValidatorsMock.mockReset();
      const { mergeOps: realMergeOps, mergeOpsKeepingOlder: realMergeOpsKeepingOlder } =
        jest.requireActual("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers");
      mergeOpsMock.mockImplementation(realMergeOps);
      mergeOpsKeepingOlderMock.mockImplementation(realMergeOpsKeepingOlder);
      mergeSubAccountsMock.mockImplementation((_old: any[], newSub: any[]) => newSub ?? []);
      cleanedOperationMock.mockImplementation((op: any) => op);
      buildSubAccountsMock.mockReturnValue([]);
      inferSubOperationsMock.mockReturnValue([]);
      getSyncHashMock.mockReturnValue("sync-hash");
      extractBalanceMock.mockImplementation((balances: any[]) =>
        balances.find(b => b.asset.type === "native"),
      );
      lastBlockMock.mockResolvedValue({ height: 1000 });
      listOperationsMock.mockResolvedValue({ items: [] });
      adaptCoreOperationToLiveOperationMock.mockImplementation((_accId: string, op: any) => ({
        id: op.hash,
        accountId: "accId",
        hash: op.hash,
        type: op.type,
        blockHeight: op.height,
        date: op.date ?? new Date(op.height * 1000),
        extra: {},
        senders: [],
        recipients: op.recipients ?? [],
      }));
      resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: undefined });
      now = NOW;
      jest.spyOn(Date, "now").mockImplementation(() => now);
      useBridge();
    });

    afterEach(() => {
      jest.restoreAllMocks();
      getBridgeApiMock.mockImplementation(defaultBridgeApi);
    });

    it("compares a spendable balance above 1e21 digit by digit, not in exponent notation", async () => {
      // 20 NEAR in yoctoNEAR: `BigNumber#toString` prints it as 2.0191168751804952e+25.
      getBalanceMock.mockResolvedValue(nativeBalance(20191168751804952100000000n));

      const result = await sync(
        storedAccount({ spendableBalance: new BigNumber("20191168751804952100000000") }),
      );

      expect(getBalanceMock).toHaveBeenCalledTimes(1);
      expect(listOperationsMock).not.toHaveBeenCalled();
      expect(result.historyRecheck).toBeUndefined();
    });

    it("reads the balance once, without listing, and leaves the history alone when the spendable balance is unchanged", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(100n));

      const result = await sync(storedAccount());

      expect(getBalanceMock).toHaveBeenCalledTimes(1);
      expect(getBalanceMock).toHaveBeenCalledWith(expect.anything(), "addr1", {
        knownValidatorIds: ["pool-a", "pool-b"],
        listValidators: false,
      });
      expect(listOperationsMock).not.toHaveBeenCalled();
      expect(result.operations?.map(op => op.hash)).toEqual(["h1"]);
      expect(result.historyRecheck).toBeUndefined();
    });

    it("reads the balance again with the listing, and the history from the watermark, when the spendable balance changed", async () => {
      getBalanceMock
        .mockResolvedValueOnce(nativeBalance(150n))
        .mockResolvedValueOnce(nativeBalance(160n));
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });

      const result = await sync(storedAccount());

      expect(getBalanceMock).toHaveBeenCalledTimes(2);
      expect(getBalanceMock.mock.calls[1][2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-b"],
        listValidators: true,
      });
      expect(result.balance?.toString()).toBe("160");
      expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
      expect(result.operations?.map(op => op.hash)).toEqual(["h2", "h1"]);
    });

    it("reads the history but does not list the validators while the account's own operation is pending", async () => {
      // The fee, then the gas refunds of later blocks, move the balance at each pending sync.
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
      const pending = { hash: "h2", type: "OUT", date: new Date(NOW) } as unknown as Operation;

      const result = await sync(storedAccount({ pendingOperations: [pending] }));

      expect(getBalanceMock).toHaveBeenCalledTimes(1);
      expect(getBalanceMock.mock.calls[0][2].listValidators).toBe(false);
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(result.operations?.map(op => op.hash)).toEqual(["h2", "h1"]);
    });

    it("takes a rise the family names a gas refund as explained, listing nothing and owing no read", async () => {
      // The refund of the account's own transaction lands in a later block than the transaction.
      getBalanceMock.mockResolvedValue(nativeBalance(105n));
      const isGasRefund = jest.fn().mockReturnValue(true);

      useBridge({ isGasRefund });
      const result = await sync(storedAccount());

      expect(isGasRefund).toHaveBeenCalledWith(5n, expect.any(Array), "addr1", expect.any(Number));
      expect(getBalanceMock).toHaveBeenCalledTimes(1);
      expect(getBalanceMock.mock.calls[0][2].listValidators).toBe(false);
      expect(result.historyRecheck).toBeUndefined();
    });

    it("replaces the stored row of a transaction read again under another type", async () => {
      // Listed before its outcome, the transaction was stored as a FEES row; settled, it reads as IN.
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
      const provisional = {
        id: "h2-FEES",
        hash: "h2",
        accountId: "accId",
        type: "FEES",
        blockHeight: 45,
        date: new Date(45_000),
      };
      const stored = storedAccount();

      const result = await sync({ ...stored, operations: [provisional, ...stored.operations] });

      expect(result.operations?.map(op => [op.hash, op.type])).toEqual([
        ["h2", "IN"],
        ["h1", "IN"],
      ]);
    });

    it("keeps the unexplained window for a rise the family does not name a refund", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(105n));

      useBridge({ isGasRefund: () => false });
      const result = await sync(storedAccount());

      expect(result.historyRecheck?.reason).toBe("unexplained");
    });

    it("keeps an unexplained window already open when a gas refund lands", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(105n));
      useBridge({ isGasRefund: () => true });
      const since = NOW - 5 * MINUTE;
      const open = { reason: "unexplained", since, spendableBalance: "100", minHeight: 43 };

      const result = await sync(storedAccount({ historyRecheck: open }));

      expect(result.historyRecheck).toEqual({
        reason: "unexplained",
        since,
        spendableBalance: "105",
        minHeight: 43,
      });
    });

    it("owes the last pool listing when a gas refund lands as an unexplained window expires", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(105n));
      useBridge({ isGasRefund: () => true });
      const open = { reason: "unexplained", since: NOW - 61 * MINUTE, spendableBalance: "100" };

      const result = await sync(storedAccount({ historyRecheck: open }));

      expect(result.historyRecheck).toEqual({ reason: "pools", listing: true });
    });

    it("keeps the window a failed read interrupted when a gas refund lands on the retry", async () => {
      // unexplained, then a failed read that kept the window's start, then a refund on the retry.
      getBalanceMock.mockResolvedValue(nativeBalance(105n));
      useBridge({ isGasRefund: () => true });
      const since = NOW - 5 * MINUTE;
      const failed = {
        reason: "failed",
        since,
        spendableBalance: "100",
        failedSince: NOW - MINUTE,
        minHeight: 43,
      };

      const result = await sync(storedAccount({ historyRecheck: failed }));

      expect(result.historyRecheck).toEqual({
        reason: "unexplained",
        since,
        spendableBalance: "105",
        minHeight: 43,
      });
    });

    it("reads the history when the spendable balance is zero and the stored total is unknown", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(0n));

      const result = await sync(storedAccount({ spendableBalance: new BigNumber(0) }));

      expect(getBalanceMock).toHaveBeenCalledTimes(2);
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(result.historyRecheck).toEqual({
        reason: "unexplained",
        since: NOW,
        spendableBalance: "0",
        balance: "0",
      });
    });

    it("rechecks a total that moved under a zero spendable balance, and restarts on a new total", async () => {
      const zeroSpendable = (value: bigint) => [
        { asset: { type: "native" }, value, locked: value },
      ];
      getBalanceMock.mockResolvedValue(zeroSpendable(500n));
      const account = storedAccount({
        spendableBalance: new BigNumber(0),
        balance: new BigNumber(400),
      });

      const moved = await sync(account);
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(moved.historyRecheck).toEqual({
        reason: "unexplained",
        since: NOW,
        spendableBalance: "0",
        balance: "500",
      });

      listOperationsMock.mockClear();
      now = NOW + 10 * 60 * 1000;
      const recheck = await sync(persist(account, moved));
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(recheck.historyRecheck).toEqual(moved.historyRecheck);

      getBalanceMock.mockResolvedValue(zeroSpendable(600n));
      now = NOW + 20 * 60 * 1000;
      const again = await sync(persist(account, recheck));
      expect(again.historyRecheck).toMatchObject({ since: NOW + 20 * 60 * 1000, balance: "600" });
    });

    it("reads the history without listing when an operation is pending, with an unchanged balance", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(100n));

      await sync(storedAccount({ pendingOperations: [{ id: "pending" }] }));

      expect(getBalanceMock).toHaveBeenCalledTimes(1);
      expect(getBalanceMock.mock.calls[0][2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-b"],
        listValidators: false,
      });
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
    });

    it.each([
      [{ reason: "confirm" }],
      [{ reason: "unexplained", since: Date.now(), spendableBalance: "100" }],
    ])("reads the history without listing on a %p read", async historyRecheck => {
      getBalanceMock.mockResolvedValue(nativeBalance(100n));

      await sync(storedAccount({ historyRecheck }));

      expect(getBalanceMock).toHaveBeenCalledTimes(1);
      expect(getBalanceMock.mock.calls[0][2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-b"],
        listValidators: false,
      });
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
    });

    describe("a history read that fails", () => {
      it("keeps the stored operations and marks the history as failed, then reads it again on the next sync", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        listOperationsMock.mockRejectedValueOnce(new Error("indexer down"));
        const account = storedAccount();

        const failed = await sync(account);

        expect(failed.operations?.map(op => op.hash)).toEqual(["h1"]);
        expect(failed.balance?.toString()).toBe("150");
        // The balance changed: the failure opens the window an empty retry keeps reading in.
        expect(failed.historyRecheck).toEqual({
          reason: "failed",
          since: expect.any(Number),
          spendableBalance: "150",
          failedSince: NOW,
        });

        listOperationsMock.mockClear();
        getBalanceMock.mockClear();
        const retried = await sync(persist(account, failed));

        expect(listOperationsMock).toHaveBeenCalledTimes(1);
        expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
        expect(getBalanceMock).toHaveBeenCalledTimes(2);
        expect(retried.historyRecheck).toEqual({
          reason: "unexplained",
          since: failed.historyRecheck?.since,
          spendableBalance: "150",
        });
      });

      it("marks a failure on an unchanged balance without a window, and clears it after a read", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockRejectedValueOnce(new Error("indexer down"));
        const account = storedAccount({ pendingOperations: [{ id: "pending" }] });

        const failed = await sync(account);
        expect(failed.historyRecheck).toEqual({ reason: "failed", failedSince: NOW });

        const retried = await sync(persist(account, { ...failed, pendingOperations: [] }));
        expect(retried).toHaveProperty("historyRecheck", undefined);
      });

      it.each([
        ["a new account", undefined],
        ["an account stored without operation", storedAccount({ blockHeight: 0, operations: [] })],
      ])("fails the sync of %s", async (_name, initialAccount) => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        listOperationsMock.mockRejectedValue(new Error("indexer down"));

        await expect(sync(initialAccount)).rejects.toThrow("indexer down");
        expect(getBalanceMock).toHaveBeenCalledTimes(1);
      });
    });

    describe("a changed state that brings no operation", () => {
      const unexplained = (since: number, spendableBalance: string) => ({
        reason: "unexplained",
        since,
        spendableBalance,
      });

      it("marks it unexplained, reads it again within the hour, and stops after", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        const account = storedAccount();

        const first = await sync(account);
        expect(first.historyRecheck).toEqual(unexplained(NOW, "150"));

        now = NOW + 10 * MINUTE;
        listOperationsMock.mockClear();
        const second = await sync(persist(account, first));
        expect(listOperationsMock).toHaveBeenCalledTimes(1);
        expect(second.historyRecheck).toEqual(unexplained(NOW, "150"));

        now = NOW + 61 * MINUTE;
        listOperationsMock.mockClear();
        const third = await sync(persist(account, second));
        expect(listOperationsMock).toHaveBeenCalledTimes(1);
        // Nothing was found in the hour: the pools are listed once more, the history is not read.
        expect(third.historyRecheck).toEqual({ reason: "pools", listing: true });

        listOperationsMock.mockClear();
        getBalanceMock.mockClear();
        const fourth = await sync(persist(account, third));
        expect(listOperationsMock).not.toHaveBeenCalled();
        expect(getBalanceMock).toHaveBeenCalledTimes(2);
        expect(getBalanceMock.mock.calls[1][2].listValidators).toBe(true);
        expect(fourth.historyRecheck).toBeUndefined();
      });

      it("restarts the hour when the spendable balance changes again", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        const account = storedAccount();
        const first = await sync(account);

        now = NOW + 30 * MINUTE;
        getBalanceMock.mockResolvedValue(nativeBalance(200n));
        const second = await sync(persist(account, first));

        expect(second.historyRecheck).toEqual(unexplained(NOW + 30 * MINUTE, "200"));
      });

      it("keeps the hour running through a failed read", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        const account = storedAccount();
        const first = await sync(account);

        now = NOW + 5 * MINUTE;
        listOperationsMock.mockRejectedValueOnce(new Error("indexer down"));
        const failed = await sync(persist(account, first));
        expect(failed.historyRecheck).toEqual({
          reason: "failed",
          since: NOW,
          spendableBalance: "150",
          failedSince: NOW + 5 * MINUTE,
        });

        now = NOW + 10 * MINUTE;
        const retried = await sync(persist(account, failed));
        expect(retried.historyRecheck).toEqual(unexplained(NOW, "150"));
      });
    });

    it("confirms once after the history brings a new operation, then clears the mark", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
      const account = storedAccount();

      const first = await sync(account);
      expect(first.historyRecheck).toEqual({ reason: "confirm", minHeight: 43 });

      // The confirmation reads the same range again: the indexer may add more at 43 to 45.
      listOperationsMock.mockClear();
      const second = await sync(persist(account, first));
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
      expect(second.historyRecheck).toBeUndefined();

      listOperationsMock.mockClear();
      await sync(persist(account, second));
      expect(listOperationsMock).not.toHaveBeenCalled();
    });

    it("only reads once more when the app did not save a cleared mark", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
      const account = storedAccount();
      const first = await sync(account);
      const second = await sync(persist(account, first));
      expect(second.historyRecheck).toBeUndefined();

      // Clearing the mark changed nothing else, so the app kept the first sync: after a restart,
      // the stored mark is the older one. It reads the same range again and ends the same way.
      listOperationsMock.mockClear();
      const replayed = await sync(persist(account, first));
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
      expect(replayed.historyRecheck).toBeUndefined();
      expect(replayed.operations?.map(({ hash }) => hash)).toEqual(
        second.operations?.map(({ hash }) => hash),
      );
      expect(replayed.balance).toEqual(second.balance);
    });

    it("confirms again when the confirmation read brings another new operation", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
      const account = storedAccount();

      const first = await sync(account);
      expect(first.historyRecheck).toEqual({ reason: "confirm", minHeight: 43 });

      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h3", 46)] });
      const second = await sync(persist(account, first));
      expect(second.historyRecheck).toEqual({ reason: "confirm", minHeight: 43 });

      listOperationsMock.mockClear();
      const third = await sync(persist(account, second));
      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(third.historyRecheck).toBeUndefined();
    });

    it("probes a known pool a new staking call names while the read shows no position for it", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({
        items: [
          {
            ...coreOp("h2", 45),
            type: "STAKE",
            recipients: ["pool-a"],
            date: new Date(NOW - 60_000),
          },
        ],
      });

      const result = await sync(storedAccount());

      expect(result.historyRecheck).toMatchObject({
        validatorIds: ["pool-a"],
        validatorsSince: NOW,
      });
    });

    it("reads on the node the pool a new staking operation names, on the confirmation read", async () => {
      // pool-a, already known, shows its position: only pool-c is a candidate.
      getBalanceMock.mockResolvedValue([
        ...nativeBalance(150n),
        {
          asset: { type: "native" },
          value: 7n,
          stake: { delegate: "pool-a", amount: 7n, state: "active" },
        },
      ]);
      listOperationsMock.mockResolvedValueOnce({
        items: [
          {
            ...coreOp("h2", 45),
            type: "STAKE",
            recipients: ["pool-c"],
            date: new Date(NOW - 60_000),
          },
          {
            ...coreOp("h3", 44),
            type: "STAKE",
            recipients: ["pool-a"],
            date: new Date(NOW - 60_000),
          },
        ],
      });
      const account = storedAccount();

      const first = await sync(account);
      expect(first.historyRecheck).toEqual({
        reason: "confirm",
        minHeight: 43,
        validatorIds: ["pool-c"],
        validatorsSince: NOW,
      });

      getBalanceMock.mockClear();
      const second = await sync(persist(account, first));
      expect(getBalanceMock).toHaveBeenCalledTimes(1);
      expect(getBalanceMock.mock.calls[0][2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-b", "pool-c"],
        listValidators: false,
      });
      // The mocked read shows no position for it yet: it stays a candidate, with no history read.
      expect(second.historyRecheck).toEqual({
        reason: "pools",
        validatorIds: ["pool-c"],
        validatorsSince: NOW,
      });
    });

    it("keeps a confirmation's range when the balance moves again before it", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(170n));
      const account = storedAccount({ historyRecheck: { reason: "confirm", minHeight: 43 } });

      const moved = await sync(account);
      expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
      expect(moved.historyRecheck).toEqual({
        reason: "unexplained",
        since: NOW,
        spendableBalance: "170",
        minHeight: 43,
      });

      listOperationsMock.mockClear();
      now = NOW + 10 * 60 * 1000;
      const recheck = await sync(persist(account, moved));
      expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
      expect(recheck.historyRecheck).toEqual({ ...moved.historyRecheck });
    });

    it("keeps a confirmation's range through a failed read and the window it opens", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(170n));
      listOperationsMock.mockRejectedValueOnce(new Error("indexer down"));
      const account = storedAccount({ historyRecheck: { reason: "confirm", minHeight: 43 } });

      const failed = await sync(account);
      expect(failed.historyRecheck).toEqual({
        reason: "failed",
        since: NOW,
        spendableBalance: "170",
        minHeight: 43,
        failedSince: NOW,
      });

      listOperationsMock.mockClear();
      const retried = await sync(persist(account, failed));
      expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
      expect(retried.historyRecheck).toEqual({
        reason: "unexplained",
        since: NOW,
        spendableBalance: "170",
        minHeight: 43,
      });
    });

    it("keeps the range of a failed confirmation for its retry", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(100n));
      listOperationsMock.mockRejectedValueOnce(new Error("indexer down"));
      const account = storedAccount({ historyRecheck: { reason: "confirm", minHeight: 40 } });

      const failed = await sync(account);
      expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(40);
      expect(failed.historyRecheck).toEqual({ reason: "failed", minHeight: 40, failedSince: NOW });

      listOperationsMock.mockClear();
      const retried = await sync(persist(account, failed));
      expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(40);
      expect(retried).toHaveProperty("historyRecheck", undefined);
    });

    it("reads the stored pools alone when a candidate is unreadable, retries it for an hour, then drops it", async () => {
      getBalanceMock.mockImplementation(async (_ctx, _addr, options) => {
        if (options?.knownValidatorIds?.includes("not-a-pool.near")) throw new Error("no pool");
        return nativeBalance(100n);
      });
      const account = storedAccount({
        historyRecheck: { reason: "confirm", minHeight: 43, validatorIds: ["not-a-pool.near"] },
      });

      const first = await sync(account);

      // The joint read, the candidate alone, then the stored pools.
      expect(getBalanceMock).toHaveBeenCalledTimes(3);
      expect(getBalanceMock.mock.calls[2][2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-b"],
        listValidators: false,
      });
      expect(first.balance?.toString()).toBe("100");
      // A timeout looks the same as a contract that is no pool: tried again on the next syncs.
      // No history is read for it: only the candidate is read on the node, for an hour.
      expect(first.historyRecheck).toEqual({
        reason: "pools",
        validatorIds: ["not-a-pool.near"],
        validatorsSince: NOW,
      });

      getBalanceMock.mockClear();
      now = NOW + 30 * 60 * 1000;
      const retried = await sync(persist(account, first));
      expect(getBalanceMock.mock.calls[0][2].knownValidatorIds).toContain("not-a-pool.near");
      expect(retried.historyRecheck).toEqual(first.historyRecheck);

      now = NOW + 61 * 60 * 1000;
      const dropped = await sync(persist(account, retried));
      expect(dropped).toHaveProperty("historyRecheck", undefined);
    });

    it("keeps an unreadable candidate in a failed or confirmation mark", async () => {
      getBalanceMock.mockImplementation(async (_ctx, _addr, options) => {
        if (options?.knownValidatorIds?.includes("pool-c")) throw new Error("timeout");
        return nativeBalance(100n);
      });
      const account = storedAccount({
        historyRecheck: { reason: "confirm", minHeight: 43, validatorIds: ["pool-c"] },
      });

      listOperationsMock.mockRejectedValueOnce(new Error("indexer down"));
      const failed = await sync(account);
      expect(failed.historyRecheck).toEqual({
        reason: "failed",
        minHeight: 43,
        validatorIds: ["pool-c"],
        validatorsSince: NOW,
        failedSince: NOW,
      });

      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
      const confirmed = await sync(account);
      expect(confirmed.historyRecheck).toEqual({
        reason: "confirm",
        minHeight: 43,
        validatorIds: ["pool-c"],
        validatorsSince: NOW,
      });
    });

    it("keeps a candidate that becomes readable on a retry", async () => {
      let timeouts = 2;
      getBalanceMock.mockImplementation(async (_ctx, _addr, options) => {
        if (options?.knownValidatorIds?.includes("pool-c") && timeouts-- > 0)
          throw new Error("timeout");
        return nativeBalance(100n);
      });
      const account = storedAccount({
        historyRecheck: { reason: "confirm", minHeight: 43, validatorIds: ["pool-c"] },
      });

      const first = await sync(account);
      expect(first.historyRecheck?.validatorIds).toEqual(["pool-c"]);

      getBalanceMock.mockClear();
      await sync(persist(account, first));
      expect(getBalanceMock.mock.calls[0][2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-b", "pool-c"],
        listValidators: false,
      });
    });

    it("carries candidates it did not read through a sync from scratch after a cleared cache", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      const cleared = storedAccount({
        blockHeight: 0,
        operations: [],
        historyRecheck: { reason: "pools", validatorIds: ["pool-c"], validatorsSince: NOW },
      });

      const result = await sync(cleared);

      // From scratch: the full read lists the pools and names the stored ones, not the candidate.
      expect(getBalanceMock.mock.calls[0][2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-b"],
        listValidators: true,
      });
      expect(result.historyRecheck).toMatchObject({
        validatorIds: ["pool-c"],
        validatorsSince: NOW,
      });

      getBalanceMock.mockClear();
      await sync(persist(cleared, { ...result, blockHeight: 50 }));
      expect(getBalanceMock.mock.calls[0][2].knownValidatorIds).toContain("pool-c");
    });

    it("keeps a readable candidate pool when another candidate is no pool", async () => {
      getBalanceMock.mockImplementation(async (_ctx, _addr, options) => {
        if (options?.knownValidatorIds?.includes("not-a-pool.near")) throw new Error("no pool");
        return nativeBalance(100n);
      });

      await sync(
        storedAccount({
          historyRecheck: {
            reason: "confirm",
            minHeight: 43,
            validatorIds: ["pool-c", "not-a-pool.near"],
          },
        }),
      );

      const lastCall = getBalanceMock.mock.calls.at(-1);
      expect(lastCall?.[2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-b", "pool-c"],
        listValidators: false,
      });
    });

    it("does not take the recipient of a failed staking operation as a pool", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      adaptCoreOperationToLiveOperationMock.mockImplementationOnce((_accId: string, op: any) => ({
        id: op.hash,
        accountId: "accId",
        hash: op.hash,
        type: op.type,
        blockHeight: op.height,
        date: new Date(op.height * 1000),
        extra: {},
        senders: [],
        recipients: op.recipients,
        hasFailed: true,
      }));
      listOperationsMock.mockResolvedValueOnce({
        items: [{ ...coreOp("h2", 45), type: "STAKE", recipients: ["not-a-pool.near"] }],
      });

      const result = await sync(storedAccount());

      expect(result.historyRecheck).toEqual({ reason: "confirm", minHeight: 43 });
    });

    it("names no candidate for a staking call more than an hour old", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({
        items: [
          {
            ...coreOp("h2", 45),
            type: "STAKE",
            recipients: ["pool-c"],
            date: new Date(NOW - 2 * 60 * 60 * 1000),
          },
        ],
      });

      const result = await sync(storedAccount());

      expect(result.historyRecheck?.validatorIds).toBeUndefined();
    });

    it("names a candidate for a recent staking call read by a sync from scratch", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({
        items: [
          {
            ...coreOp("h2", 45),
            type: "STAKE",
            recipients: ["pool-c"],
            date: new Date(NOW - 60_000),
          },
        ],
      });

      const result = await sync(undefined);

      expect(result.historyRecheck?.validatorIds).toEqual(["pool-c"]);
    });

    it("removes a stored incoming row the confirmation now reads as failed", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(100n));
      const account = storedAccount({ historyRecheck: { reason: "confirm", minHeight: 42 } });
      listOperationsMock.mockResolvedValueOnce({
        items: [{ ...coreOp("h1", 42), tx: { hash: "h1", failed: true, block: { height: 42 } } }],
      });

      const result = await sync(account);

      expect(result.operations).toEqual([]);
    });

    it("stores an operation the confirmation reads below every stored one, then ends", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(100n));
      const late = { ...coreOp("h0", 40), date: new Date(40_000) };
      const account = storedAccount({ historyRecheck: { reason: "confirm", minHeight: 40 } });

      listOperationsMock.mockResolvedValueOnce({ items: [late] });
      const first = await sync(account);
      expect(first.operations?.map(({ hash }) => hash)).toEqual(["h1", "h0"]);

      listOperationsMock.mockResolvedValueOnce({ items: [late] });
      const second = await sync(persist(account, first));
      expect(second.operations?.map(({ hash }) => hash)).toEqual(["h1", "h0"]);
      expect(second).toHaveProperty("historyRecheck", undefined);
    });

    it("names a candidate for a recent staking call already stored when it syncs from scratch", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      const call = {
        ...coreOp("h2", 45),
        type: "STAKE",
        recipients: ["pool-c"],
        date: new Date(NOW - 60_000),
      };
      listOperationsMock.mockResolvedValueOnce({ items: [call] });

      // The other bridge stored the call, then cleared the sync hash.
      const result = await sync(
        storedAccount({
          syncHash: "",
          operations: [
            {
              id: "h2",
              hash: "h2",
              accountId: "accId",
              type: "DELEGATE",
              blockHeight: 45,
              date: call.date,
            },
          ],
        }),
      );

      expect(result.historyRecheck?.validatorIds).toEqual(["pool-c"]);
    });

    it("confirms from the lowest operation whose outcome is missing after a sync from scratch", async () => {
      useBridge({ isOperationSettled: (op: any) => op.hash !== "h-low" });
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({
        items: [coreOp("h-high", 100), coreOp("h-low", 99)],
      });

      const result = await sync(undefined);

      expect(result.historyRecheck).toMatchObject({ reason: "confirm", minHeight: 99 });
    });

    it("takes the pool a staking call named from the family, whatever the operation type", async () => {
      useBridge({
        getStakingCallValidatorId: (op: any) => (op.hash === "h2" ? "pool-d" : undefined),
      });
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({
        items: [{ ...coreOp("h2", 45), type: "OUT", date: new Date(NOW - 60_000) }],
      });

      const result = await sync(storedAccount());

      expect(result.historyRecheck).toEqual({
        reason: "confirm",
        minHeight: 43,
        validatorIds: ["pool-d"],
        validatorsSince: NOW,
      });
    });

    it("takes the known validators from the family when it keeps them elsewhere too", async () => {
      useBridge({ getKnownValidatorIds: () => ["pool-a", "pool-legacy"] });
      getBalanceMock.mockResolvedValue(nativeBalance(100n));

      await sync(storedAccount());

      expect(getBalanceMock.mock.calls[0][2]).toEqual({
        knownValidatorIds: ["pool-a", "pool-legacy"],
        listValidators: false,
      });
    });

    it("opens the window when the balance moved again before the confirmation read", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(170n));

      const result = await sync(storedAccount({ historyRecheck: { reason: "confirm" } }));

      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(result.historyRecheck).toEqual({
        reason: "unexplained",
        since: expect.any(Number),
        spendableBalance: "170",
      });
    });

    it("asks for the confirmation read after a sync from scratch that returned operations", async () => {
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });

      const withOperations = await sync(undefined);
      // Not the whole history again: from the newest operation it found.
      expect(withOperations.historyRecheck).toEqual({ reason: "confirm", minHeight: 45 });
      expect(getBalanceMock).toHaveBeenCalledTimes(1);
      expect(getBalanceMock.mock.calls[0][2]).toBeUndefined();

      const empty = await sync(undefined);
      expect(empty.historyRecheck).toBeUndefined();
    });

    it("takes the regular path for a balance that holds another asset", async () => {
      getBalanceMock.mockResolvedValue([
        ...nativeBalance(100n),
        { asset: { type: "token", assetReference: "ref" }, value: 5n },
      ]);

      const result = await sync(storedAccount());

      expect(listOperationsMock).toHaveBeenCalledTimes(1);
      expect(result).not.toHaveProperty("historyRecheck");
    });

    it.each([[undefined], [{}]])(
      "leaves a family without the flag as it is (balance options %p)",
      async balanceOptions => {
        useBridge({ syncsHistoryOnStateChange: undefined, balanceOptions });
        getBalanceMock.mockResolvedValue(nativeBalance(100n));

        const result = await sync(storedAccount());

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
        expect(getBalanceMock).toHaveBeenCalledWith(expect.anything(), "addr1", balanceOptions);
        expect(listOperationsMock).toHaveBeenCalledTimes(1);
        expect(result).not.toHaveProperty("historyRecheck");
      },
    );

    it("completes the sync when the validator listing is refused", async () => {
      useBridge({ stakingSupported: true });
      getValidatorsMock.mockRejectedValue(new Error("Request failed with status code 429"));
      getBalanceMock.mockResolvedValue(nativeBalance(150n));
      listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });

      const result = await sync(storedAccount());

      expect(result.balance?.toString()).toBe("150");
      expect(result.operations?.map(op => op.hash)).toEqual(["h2", "h1"]);
    });

    describe("the first sync of an account the legacy sync left", () => {
      // The legacy sync stores no sync hash.
      const legacyAccount = () => storedAccount({ syncHash: "" });

      it("keeps the stored operations when the history read fails, and starts over next time", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockRejectedValue(new Error("429"));

        const result = await sync(legacyAccount());

        expect(result.operations?.map(({ hash }) => hash)).toEqual(["h1"]);
        expect(result.syncHash).toBe("");
        expect(result.historyRecheck).toMatchObject({ reason: "failed", failedSince: NOW });
      });

      it("fails once the reads have failed for an hour", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockRejectedValue(new Error("429"));
        const account = legacyAccount();
        const first = await sync(account);

        now = NOW + 60 * MINUTE;
        await expect(sync(persist(account, first))).rejects.toThrow("429");
      });

      it("rebuilds the history from scratch once a read passes", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockRejectedValueOnce(new Error("429"));
        const account = legacyAccount();
        const first = await sync(account);

        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
        const second = await sync(persist(account, first));

        expect(listOperationsMock.mock.calls[1][2].minHeight).toBe(0);
        expect(second.operations?.map(({ hash }) => hash)).toEqual(["h2"]);
        expect(second.syncHash).toBe("sync-hash");
      });

      it("names no pool rather than requiring the listing when it held none", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockResolvedValueOnce({ items: [] });

        await sync(storedAccount({ syncHash: "", stakingPositions: [] }));

        expect(getBalanceMock.mock.calls[0][2]).toEqual({
          knownValidatorIds: [],
          listValidators: true,
        });
      });

      it("keeps a strict listing on a sync from scratch of an account it synced itself", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockResolvedValueOnce({ items: [] });

        await sync(storedAccount({ syncHash: "old-version", stakingPositions: [] }));

        expect(getBalanceMock.mock.calls[0][2]).toBeUndefined();
      });

      it("still fails a sync from scratch of an account it synced itself", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockRejectedValue(new Error("429"));

        await expect(sync(storedAccount({ syncHash: "old-version" }))).rejects.toThrow("429");
      });
    });

    describe("an account stored without operations", () => {
      const emptyAccount = (overrides: Record<string, unknown> = {}) =>
        storedAccount({
          blockHeight: 0,
          operations: [],
          balance: new BigNumber(0),
          spendableBalance: new BigNumber(0),
          stakingPositions: [],
          lastSyncDate: new Date(1_700_000_000_000),
          ...overrides,
        });

      it("is not synced from scratch while it holds nothing, and reads no history", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(0n));
        listOperationsMock.mockRejectedValue(new Error("indexer down"));

        const result = await sync(emptyAccount());

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
        expect(getBalanceMock.mock.calls[0][2]).toEqual({
          knownValidatorIds: [],
          listValidators: false,
        });
        expect(listOperationsMock).not.toHaveBeenCalled();
        expect(result.operations).toEqual([]);
        expect(result.historyRecheck).toBeUndefined();
      });

      it("is synced from scratch after a cleared cache, which resets the last sync to the epoch", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(0n));
        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });

        const result = await sync(emptyAccount({ lastSyncDate: new Date(0) }));

        expect(listOperationsMock).toHaveBeenCalledTimes(1);
        expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(0);
        expect(result.operations?.map(op => op.hash)).toEqual(["h2"]);
      });

      it("is synced from scratch when it has no last sync date at all", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(0n));
        listOperationsMock.mockResolvedValueOnce({ items: [] });

        await sync(emptyAccount({ lastSyncDate: undefined }));

        expect(listOperationsMock).toHaveBeenCalledTimes(1);
      });

      it("is synced from scratch once it holds funds, with the regular balance read", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });

        const result = await sync(emptyAccount());

        expect(getBalanceMock).toHaveBeenCalledTimes(2);
        expect(getBalanceMock.mock.calls[1][2]).toBeUndefined();
        expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(0);
        expect(result.operations?.map(op => op.hash)).toEqual(["h2"]);
      });

      it("names its stored pools in the full read after a cleared cache", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(0n));
        listOperationsMock.mockResolvedValueOnce({ items: [] });

        await sync(
          emptyAccount({ lastSyncDate: new Date(0), stakingPositions: [{ delegate: "pool-a" }] }),
        );

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
        expect(getBalanceMock.mock.calls[0][2]).toEqual({
          knownValidatorIds: ["pool-a"],
          listValidators: true,
        });
      });

      it("names its stored pools in the full read once it holds funds", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        listOperationsMock.mockResolvedValueOnce({ items: [] });

        await sync(emptyAccount({ stakingPositions: [{ delegate: "pool-a" }] }));

        expect(getBalanceMock.mock.calls[1][2]).toEqual({
          knownValidatorIds: ["pool-a"],
          listValidators: true,
        });
      });

      it("keeps its empty history when a read after a restart fails while it still holds nothing", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(0n));
        listOperationsMock.mockRejectedValue(new Error("503"));

        // A restart restores the last sync date as the epoch.
        const result = await sync(emptyAccount({ lastSyncDate: new Date(0) }));

        expect(result.operations).toEqual([]);
        expect(result.historyRecheck).toMatchObject({ reason: "failed", failedSince: NOW });
      });

      it("names no pool rather than requiring the listing after a restart", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(0n));
        listOperationsMock.mockResolvedValueOnce({ items: [] });

        await sync(emptyAccount({ lastSyncDate: new Date(0) }));

        expect(getBalanceMock.mock.calls[0][2]).toEqual({
          knownValidatorIds: [],
          listValidators: true,
        });
      });

      it("keeps tolerating the outage on the next syncs while the listing and history are down", async () => {
        // coin-near fails the balance read on a failed listing unless the known pools are named.
        getBalanceMock.mockImplementation(async (_ctx, _address, options) => {
          if (options?.knownValidatorIds === undefined) throw new Error("listing 503");
          return nativeBalance(0n);
        });
        listOperationsMock.mockRejectedValue(new Error("503"));
        const account = emptyAccount({ lastSyncDate: new Date(0) });
        const first = await sync(account);
        expect(first.syncHash).toBe("sync-hash");

        // The sync stamps the last sync date.
        now = NOW + 10 * MINUTE;
        const second = await sync({ ...persist(account, first), lastSyncDate: new Date(NOW) });
        // A restart again restores the last sync date as the epoch.
        now = NOW + 20 * MINUTE;
        const third = await sync({ ...persist(account, second), lastSyncDate: new Date(0) });

        expect(third.operations).toEqual([]);
        expect(third.historyRecheck).toMatchObject({ reason: "failed", failedSince: NOW });
      });

      it("fails when a read after a restart fails past the hour", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(0n));
        listOperationsMock.mockRejectedValue(new Error("503"));
        const account = emptyAccount({ lastSyncDate: new Date(0) });
        const first = await sync(account);

        now = NOW + 60 * MINUTE;
        await expect(sync(persist(account, first))).rejects.toThrow("503");
      });

      it("fails when the history of an account that holds funds cannot be read", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        listOperationsMock.mockRejectedValue(new Error("indexer down"));

        await expect(sync(emptyAccount())).rejects.toThrow("indexer down");
      });

      it("is still synced from scratch when its stored balance is unknown", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(0n));
        const { balance: _balance, ...withoutBalance } = emptyAccount() as Record<string, unknown>;

        await sync(withoutBalance);

        expect(listOperationsMock).toHaveBeenCalledTimes(1);
        expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(0);
      });
    });

    describe("a zero spendable balance", () => {
      const locked = (value: bigint) => [{ asset: { type: "native" }, value, locked: value }];
      const fullyStaked = () =>
        storedAccount({ spendableBalance: new BigNumber(0), balance: new BigNumber(5) });

      it("reads one balance and no history when the total did not move", async () => {
        getBalanceMock.mockResolvedValue(locked(5n));

        const result = await sync(fullyStaked());

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
        expect(listOperationsMock).not.toHaveBeenCalled();
        expect(result.historyRecheck).toBeUndefined();
      });

      it("lists the validators and reads the history when the total moved", async () => {
        getBalanceMock.mockResolvedValue(locked(6n));

        await sync(fullyStaked());

        expect(getBalanceMock).toHaveBeenCalledTimes(2);
        expect(getBalanceMock.mock.calls[1][2].listValidators).toBe(true);
        expect(listOperationsMock).toHaveBeenCalledTimes(1);
      });
    });

    describe("a stored mark when the flag is off", () => {
      it("clears the mark, so a later switch back starts clean", async () => {
        useBridge({ syncsHistoryOnStateChange: false });
        getBalanceMock.mockResolvedValue(nativeBalance(100n));

        const result = await sync(
          storedAccount({ historyRecheck: { reason: "confirm", minHeight: 43 } }),
        );

        expect(result).toHaveProperty("historyRecheck", undefined);
      });

      it("writes no mark key when none is stored", async () => {
        useBridge({ syncsHistoryOnStateChange: false });
        getBalanceMock.mockResolvedValue(nativeBalance(100n));

        const result = await sync(storedAccount());

        expect(result).not.toHaveProperty("historyRecheck");
      });
    });

    describe("a first read that turns out not to fit", () => {
      it("reads the balance again with the family's options when another asset shows", async () => {
        useBridge({ balanceOptions: {} });
        getBalanceMock
          .mockResolvedValueOnce([
            ...nativeBalance(100n),
            { asset: { type: "token", assetReference: "ref" }, value: 5n },
          ])
          .mockResolvedValue(nativeBalance(100n));

        await sync(storedAccount());

        expect(getBalanceMock).toHaveBeenCalledTimes(2);
        expect(getBalanceMock.mock.calls[0][2]).toEqual({
          knownValidatorIds: ["pool-a", "pool-b"],
          listValidators: false,
        });
        expect(getBalanceMock.mock.calls[1][2]).toEqual({});
      });
    });

    describe("candidate validators", () => {
      const pools = (extra: Record<string, unknown> = {}) => ({
        reason: "pools",
        validatorIds: ["pool-c"],
        validatorsSince: NOW,
        ...extra,
      });
      const withStake = (delegate: string) => [
        ...nativeBalance(100n),
        { asset: { type: "native" }, value: 7n, stake: { delegate, amount: 7n, state: "active" } },
      ];

      it("keeps a candidate that shows no position for an hour, reading no history and listing nothing", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        const account = storedAccount({ historyRecheck: pools() });

        now = NOW + 30 * MINUTE;
        const result = await sync(account);

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
        expect(getBalanceMock.mock.calls[0][2]).toEqual({
          knownValidatorIds: ["pool-a", "pool-b", "pool-c"],
          listValidators: false,
        });
        expect(listOperationsMock).not.toHaveBeenCalled();
        expect(result.historyRecheck).toEqual(pools());
      });

      it("drops the candidate once the hour has passed", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));

        now = NOW + 61 * MINUTE;
        const result = await sync(storedAccount({ historyRecheck: pools() }));

        expect(result).toHaveProperty("historyRecheck", undefined);
      });

      it("starts a fresh hour when a new pool joins a waiting candidate", async () => {
        useBridge({
          getStakingCallValidatorId: (op: any) => (op.hash === "h2" ? "pool-d" : undefined),
        });
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        const account = storedAccount({ historyRecheck: pools() });

        now = NOW + 59 * MINUTE;
        listOperationsMock.mockResolvedValueOnce({
          items: [{ ...coreOp("h2", 45), type: "OUT", date: new Date(now - MINUTE) }],
        });
        const joined = await sync(account);
        expect(joined.historyRecheck).toMatchObject({
          validatorIds: ["pool-d", "pool-c"],
          validatorsSince: NOW + 59 * MINUTE,
        });

        // Both are still read past the first candidate's hour.
        now = NOW + 61 * MINUTE;
        getBalanceMock.mockClear();
        const retried = await sync(persist(account, joined));
        expect(getBalanceMock.mock.calls[0][2].knownValidatorIds).toEqual(
          expect.arrayContaining(["pool-c", "pool-d"]),
        );
        expect(retried.historyRecheck).toMatchObject({
          validatorIds: expect.arrayContaining(["pool-c", "pool-d"]),
          validatorsSince: NOW + 59 * MINUTE,
        });
      });

      it("ends the mark when the candidate shows its position", async () => {
        getBalanceMock.mockResolvedValue(withStake("pool-c"));

        const result = await sync(storedAccount({ historyRecheck: pools() }));

        expect(listOperationsMock).not.toHaveBeenCalled();
        expect(result).toHaveProperty("historyRecheck", undefined);
      });

      it("does not take a call to a pool the account already holds as a candidate", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        listOperationsMock.mockResolvedValueOnce({
          items: [{ ...coreOp("h2", 45), type: "STAKE", recipients: ["pool-a"] }],
        });

        const result = await sync(storedAccount());

        expect(result.historyRecheck).toEqual({ reason: "confirm", minHeight: 43 });
      });

      it("reads a pool that is no longer held once, then stops reading it", async () => {
        useBridge({ usesStakingPositions: true });
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        const account = storedAccount();

        const first = await sync(account);
        expect((first as { stakingPositions?: unknown[] }).stakingPositions).toEqual([]);

        getBalanceMock.mockClear();
        await sync(persist(account, first));
        expect(getBalanceMock.mock.calls[0][2]).toEqual({
          knownValidatorIds: [],
          listValidators: false,
        });
      });

      it("updates the positions of a rewarded pool without listing or reading the history", async () => {
        useBridge({ usesStakingPositions: true });
        getBalanceMock.mockResolvedValue(withStake("pool-a"));

        const result = await sync(storedAccount());

        expect(getBalanceMock).toHaveBeenCalledTimes(1);
        expect(listOperationsMock).not.toHaveBeenCalled();
        expect(
          (result as { stakingPositions?: { amount: BigNumber }[] }).stakingPositions?.map(p =>
            p.amount.toString(),
          ),
        ).toEqual(["7"]);
      });
    });

    describe("a call relayed by another account", () => {
      it("owes one pool listing, which the next sync makes without reading the history", async () => {
        useBridge({ needsValidatorListing: (op: any) => op.hash === "h2" });
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
        const account = storedAccount();

        const first = await sync(account);
        expect(first.historyRecheck).toEqual({ reason: "confirm", minHeight: 43, listing: true });

        getBalanceMock.mockClear();
        listOperationsMock.mockClear();
        const second = await sync(
          persist(account, { ...first, historyRecheck: { reason: "pools", listing: true } }),
        );
        expect(getBalanceMock).toHaveBeenCalledTimes(2);
        expect(getBalanceMock.mock.calls[1][2].listValidators).toBe(true);
        expect(listOperationsMock).not.toHaveBeenCalled();
        expect(second).toHaveProperty("historyRecheck", undefined);
      });
    });

    describe("an operation read before its outcome is indexed", () => {
      const unsettled = (hash: string) => hash === "h2";

      it("is read again from the same range until its outcome shows", async () => {
        useBridge({ isOperationSettled: (op: any) => !unsettled(op.hash) });
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockResolvedValue({ items: [coreOp("h2", 45)] });
        const account = storedAccount({ historyRecheck: { reason: "confirm", minHeight: 43 } });

        const first = await sync(account);
        expect(first.historyRecheck).toEqual({
          reason: "confirm",
          minHeight: 43,
          unsettledSince: NOW,
        });

        now = NOW + 10 * MINUTE;
        listOperationsMock.mockClear();
        const second = await sync(persist(account, first));
        expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
        expect(second.historyRecheck).toEqual({
          reason: "confirm",
          minHeight: 43,
          unsettledSince: NOW,
        });

        useBridge({ isOperationSettled: () => true });
        const third = await sync(persist(account, second));
        expect(third).toHaveProperty("historyRecheck", undefined);
      });

      it("keeps when it first saw the missing outcome through a failed read", async () => {
        useBridge({ isOperationSettled: (op: any) => !unsettled(op.hash) });
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        // The operation was stored when it was first read without its outcome.
        const firstRead = storedAccount();
        const account = storedAccount({
          operations: [
            { ...firstRead.operations[0], id: "h2", hash: "h2", blockHeight: 45 },
            ...firstRead.operations,
          ],
          historyRecheck: { reason: "confirm", minHeight: 43, unsettledSince: NOW },
        });

        now = NOW + 30 * MINUTE;
        listOperationsMock.mockRejectedValueOnce(new Error("indexer down"));
        const failed = await sync(account);
        expect(failed.historyRecheck).toMatchObject({ reason: "failed", unsettledSince: NOW });

        now = NOW + 40 * MINUTE;
        listOperationsMock.mockResolvedValue({ items: [coreOp("h2", 45)] });
        const retried = await sync(persist(account, failed));
        expect(retried.historyRecheck).toMatchObject({ reason: "confirm", unsettledSince: NOW });

        now = NOW + 61 * MINUTE;
        const expired = await sync(persist(account, retried));
        expect(expired).toHaveProperty("historyRecheck", undefined);
      });

      it("is not read again once the hour has passed", async () => {
        useBridge({ isOperationSettled: () => false });
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockResolvedValue({ items: [coreOp("h1", 42)] });

        now = NOW + 61 * MINUTE;
        const result = await sync(
          storedAccount({
            historyRecheck: { reason: "confirm", minHeight: 43, unsettledSince: NOW },
          }),
        );

        expect(result).toHaveProperty("historyRecheck", undefined);
      });

      it("starts a fresh hour when another operation is read without its outcome", async () => {
        useBridge({ isOperationSettled: (op: any) => op.hash !== "h2" && op.hash !== "h3" });
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        const account = storedAccount({
          historyRecheck: { reason: "confirm", minHeight: 43, unsettledSince: NOW },
        });

        now = NOW + 59 * MINUTE;
        listOperationsMock.mockResolvedValue({ items: [coreOp("h3", 46), coreOp("h2", 45)] });
        const result = await sync(account);

        expect(result.historyRecheck).toMatchObject({
          reason: "confirm",
          unsettledSince: NOW + 59 * MINUTE,
        });
      });
    });

    describe("a confirmation read", () => {
      it("catches an operation indexed late at the watermark height", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(150n));
        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45)] });
        const account = storedAccount();

        const first = await sync(account);
        expect(first.historyRecheck).toEqual({ reason: "confirm", minHeight: 43 });

        listOperationsMock.mockClear();
        listOperationsMock.mockResolvedValueOnce({ items: [coreOp("h2", 45), coreOp("h3", 43)] });
        const second = await sync(persist(account, first));

        expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
        expect(second.operations?.map(op => op.hash)).toEqual(["h2", "h3", "h1"]);
      });

      it("replaces the stored history by the range it walked when the walk hits the bound", async () => {
        resolveOperationHistoryBoundMock.mockReturnValue({ maxOperations: 2 });
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockResolvedValueOnce({
          items: [coreOp("h5", 47), coreOp("h4", 46)],
          next: "c1",
        });

        const result = await sync(
          storedAccount({ historyRecheck: { reason: "confirm", minHeight: 43 } }),
        );

        expect(listOperationsMock.mock.calls[0][2].minHeight).toBe(43);
        expect(result.operations?.map(op => op.hash)).toContain("h5");
        expect(result.operations?.map(op => op.hash)).not.toContain("h1");
      });
    });

    describe("a history read that keeps failing", () => {
      const failing = { reason: "failed", failedSince: NOW };

      it("is tolerated inside the hour, keeping when it first failed", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockRejectedValue(new Error("indexer down"));

        now = NOW + 59 * MINUTE;
        const result = await sync(storedAccount({ historyRecheck: failing }));

        expect(result.operations?.map(op => op.hash)).toEqual(["h1"]);
        expect(result.historyRecheck).toEqual({ reason: "failed", failedSince: NOW });
      });

      it("fails the sync after the hour, leaving the stored account as it was", async () => {
        getBalanceMock.mockResolvedValue(nativeBalance(100n));
        listOperationsMock.mockRejectedValue(new Error("indexer down"));

        now = NOW + 61 * MINUTE;

        await expect(sync(storedAccount({ historyRecheck: failing }))).rejects.toThrow(
          "indexer down",
        );
      });
    });
  });
});
