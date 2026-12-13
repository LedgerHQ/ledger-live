import { log } from "@ledgerhq/logs";
import { A4HttpError } from "./a4/client/errors";
import { adaptA4OperationToLiveOperation } from "./a4/client/operations";
import { PaginationIntegrityError } from "../../errors";
import { toA4Network } from "./a4/client/utils";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { genericGetAccountShape } from "./getAccountShape";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";

import { DEFAULT_MAX_OPERATIONS, DEFAULT_PAGE_SIZE_BY_FAMILY } from "./operationHistoryBound";

jest.mock("@ledgerhq/logs");

const getSyncHashMock = jest.fn();
jest.mock("@ledgerhq/ledger-wallet-framework/account/index", () => ({
  encodeAccountId: jest.fn(() => "js:1:ethereum:0xabc:"),
  getSyncHash: (...args: any[]) => getSyncHashMock(...args),
}));

const mergeOpsMock = jest.fn();
jest.mock("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers", () => ({
  mergeOps: (...args: any[]) => mergeOpsMock(...args),
  mergeOpsKeepingOlder: (...args: any[]) => mergeOpsMock(...args),
}));

const listOperationsMock = jest.fn();
const getBalanceMock = jest.fn();
const lastBlockMock = jest.fn();
const getAccountInfoMock = jest.fn();
const getNextSequenceMock = jest.fn();
jest.mock("./api", () => ({
  getCoinModuleApi: () => ({
    getNextSequence: (...a: any[]) => getNextSequenceMock(...a),
    lastBlock: (...a: any[]) => lastBlockMock(...a),
    getBalance: (...a: any[]) => getBalanceMock(...a),
    listOperations: (...a: any[]) => listOperationsMock(...a),
    getAccountInfo: (...a: any[]) => getAccountInfoMock(...a),
  }),
}));

const getBridgeApiMock = jest.fn();
jest.mock("./bridge", () => ({
  getBridgeApi: (...a: any[]) => getBridgeApiMock(...a),
}));

const adaptCoreOperationToLiveOperationMock = jest.fn();
const extractBalanceMock = jest.fn();
const cleanedOperationMock = jest.fn();
jest.mock("./utils", () => ({
  ...jest.requireActual("./utils"),
  adaptCoreOperationToLiveOperation: (...a: any[]) => adaptCoreOperationToLiveOperationMock(...a),
  extractBalance: (...a: any[]) => extractBalanceMock(...a),
  cleanedOperation: (...a: any[]) => cleanedOperationMock(...a),
}));

const getAccountRawAssignHooksMock = jest.fn(async () => ({}) as Record<string, unknown>);
jest.mock("./accountRawAssign", () => ({
  getAccountRawAssignHooks: (...a: any[]) => getAccountRawAssignHooksMock(...(a as [])),
}));

const inferSubOperationsMock = jest.fn();
const buildSubOperationIndexMock = jest.fn();
jest.mock("@ledgerhq/ledger-wallet-framework/serialization", () => ({
  inferSubOperations: (...a: any[]) => inferSubOperationsMock(...a),
  buildSubOperationIndex: (...a: any[]) => buildSubOperationIndexMock(...a),
}));

const buildSubAccountsMock = jest.fn();
const mergeSubAccountsMock = jest.fn();
jest.mock("./buildSubAccounts", () => ({
  buildSubAccounts: (...a: any[]) => buildSubAccountsMock(...a),
  mergeSubAccounts: (...a: any[]) => mergeSubAccountsMock(...a),
}));

// Prevents fire-and-forget ensureA4Registered from reaching the real A4 indexer
jest.mock("./a4/client/registration", () => ({
  ensureA4Registered: jest.fn(),
  clearA4RegistrationCache: jest.fn(),
}));

const resolveA4ChainConfigMock = jest.fn();
jest.mock("./a4/config", () => ({
  ...jest.requireActual("./a4/config"),
  resolveA4ChainConfig: (...a: any[]) => resolveA4ChainConfigMock(...a),
}));

const fetchA4BalancesMock = jest.fn();
jest.mock("./a4/client/balance", () => ({
  fetchA4Balances: (...a: any[]) => fetchA4BalancesMock(...a),
}));

const fetchA4OperationsMock = jest.fn();
jest.mock("./a4/client/operations", () => ({
  ...jest.requireActual("./a4/client/operations"),
  fetchA4Operations: (...a: any[]) => fetchA4OperationsMock(...a),
}));

// resolveA4BaseUrl calls getEnv() which would throw with no env vars in tests
const resolveA4BaseUrlMock = jest.fn();
jest.mock("./a4/client/utils", () => ({
  ...jest.requireActual("./a4/client/utils"),
  toA4Network: jest.fn().mockReturnValue("ethereum"),
  resolveA4BaseUrl: (...a: any[]) => resolveA4BaseUrlMock(...a),
}));

// The real A4Client opens HTTP connections; fetchA4Operations is mocked so the instance is never used
jest.mock("./a4/client/index", () => ({
  A4Client: jest.fn().mockImplementation(() => ({})),
}));

jest.mock("./a4/client/accountId", () => ({
  deriveA4AccountId: jest.fn().mockReturnValue("a4-account-id"),
}));

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

const currency = { id: "ethereum", name: "Ethereum" };
const network = "mainnet";

const defaultBridgeApi = () => ({
  getTokenFromAsset: jest.fn(),
  getChainSpecificRules: { getAccountShape: jest.fn() },
  refreshOperations: jest.fn(),
});

describe("genericGetAccountShape - A4 read branch", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getSyncHashMock.mockReturnValue("sync-hash");
    getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
    extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
    lastBlockMock.mockResolvedValue({ height: 0 });
    mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
    cleanedOperationMock.mockImplementation((op: any) => op);
    inferSubOperationsMock.mockReturnValue([]);
    // Parent operations look their sub-operations up in this index instead of rescanning the
    // sub-accounts per hash; an empty index is this suite's "no sub-operations" case, the same
    // thing `inferSubOperations` returning [] used to express.
    buildSubOperationIndexMock.mockReturnValue(new Map());
    buildSubAccountsMock.mockReturnValue([]);
    mergeSubAccountsMock.mockImplementation((_old: any[], subs: any[]) => subs ?? []);
    listOperationsMock.mockResolvedValue({ items: [], next: undefined });
    getBridgeApiMock.mockImplementation(defaultBridgeApi);
    resolveA4BaseUrlMock.mockReturnValue("https://a4.test");
    resolveA4ChainConfigMock.mockReturnValue({
      read: true,
      register: true,
      environment: "stg",
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
    });
    fetchA4OperationsMock.mockResolvedValue({ operations: [], bounded: false });
    fetchA4BalancesMock.mockResolvedValue([{ asset: { type: "native" }, value: 7n, locked: 0n }]);
  });

  const call = () =>
    genericGetAccountShape(network, currency.id)(
      { address: "0xabc", initialAccount: undefined, currency, derivationMode: "" } as any,
      { paginationConfig: {} as any },
    );

  it("calls fetchA4Operations and skips the coin-module delegate when read=true and A4 succeeds", async () => {
    const a4Op = { id: "a4-op-id", hash: "0xtx-a4", type: "IN", accountId: "js:1:ethereum:0xabc:" };
    fetchA4OperationsMock.mockResolvedValue({ operations: [a4Op], bounded: false });

    await call();

    expect(fetchA4OperationsMock).toHaveBeenCalledTimes(1);
    expect(listOperationsMock).not.toHaveBeenCalled();
  });

  it("passes the walk bound to the A4 pagination, not only to the coin-module delegate", async () => {
    fetchA4OperationsMock.mockResolvedValue({ operations: [], bounded: false });

    await call();

    // Named, not counted: the options object this now goes through (see `fetchA4Operations`) is
    // exactly what makes this assertion drift-proof -- both fields keep the same name regardless
    // of where else the signature changes. Without them this path paginates unbounded and
    // materialises a whole history before the store bound below it ever runs -- and A4 read is
    // enabled for Ethereum, so the account that produced the out-of-memory report reaches it.
    const options = fetchA4OperationsMock.mock.calls[0][2];
    expect(options.maxOperations).toBe(DEFAULT_MAX_OPERATIONS);
    // This suite drives the `mainnet` family, which has no shipped page size, so none is sent --
    // the same rule the delegate path follows.
    expect(options.pageSize).toBeUndefined();
  });

  it("passes the token standards the chain supports to the A4 pagination", async () => {
    resolveA4ChainConfigMock.mockReturnValue({
      read: true,
      register: true,
      environment: "stg",
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
    });

    await call();

    expect(fetchA4OperationsMock.mock.calls[0][2].supportedTokens).toEqual(["erc20"]);
  });

  it("sends the page size too for a family that has one", async () => {
    // `size` bounds one A4 response the way `limit` bounds one explorer page; without it a single
    // response can materialise in full before the walk bound applies.
    fetchA4OperationsMock.mockResolvedValue({ operations: [], bounded: false });

    await genericGetAccountShape("evm", currency.id)(
      { address: "0xabc", initialAccount: undefined, currency, derivationMode: "" } as any,
      { paginationConfig: {} as any },
    );

    expect(fetchA4OperationsMock.mock.calls[0][2].pageSize).toBe(DEFAULT_PAGE_SIZE_BY_FAMILY.evm);
  });

  it("falls back to the coin-module delegate when fetchA4Operations throws with status 5xx", async () => {
    fetchA4OperationsMock.mockRejectedValue(new A4HttpError("server error", 500));

    await call();

    expect(fetchA4OperationsMock).toHaveBeenCalledTimes(1);
    expect(listOperationsMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the coin-module delegate when fetchA4Operations throws with status 422", async () => {
    fetchA4OperationsMock.mockRejectedValue(new A4HttpError("not indexed", 422));

    await call();

    expect(fetchA4OperationsMock).toHaveBeenCalledTimes(1);
    expect(listOperationsMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the coin-module delegate and logs a malformed history, not a network blip, on a PaginationIntegrityError", async () => {
    // A stalled A4 cursor is a defect in A4, not a transport failure -- the only other fallback
    // tests reject with `A4HttpError`, which never exercises the `integrity` branch that picks
    // `read_failover_integrity` over `read_failover_to_delegate` and the "malformed history"
    // wording over "read failed".
    fetchA4OperationsMock.mockRejectedValue(
      new PaginationIntegrityError("cursor c1 was served twice"),
    );

    await call();

    expect(fetchA4OperationsMock).toHaveBeenCalledTimes(1);
    expect(listOperationsMock).toHaveBeenCalledTimes(1);
    expect(jest.mocked(log)).toHaveBeenCalledWith(
      "a4",
      expect.stringContaining("A4 returned a malformed history"),
      expect.objectContaining({ decision: "read_failover_integrity" }),
    );
  });

  it("skips fetchA4Operations and uses the coin-module delegate when read=false", async () => {
    resolveA4ChainConfigMock.mockReturnValue({
      read: false,
      register: true,
      environment: "stg",
      maxDcRoamRetries: 5,
    });

    await call();

    expect(fetchA4OperationsMock).not.toHaveBeenCalled();
    expect(listOperationsMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the coin-module delegate when resolveA4BaseUrl throws (misconfigured env)", async () => {
    resolveA4BaseUrlMock.mockReturnValueOnce("https://a4.test").mockImplementation(() => {
      throw new Error("A4_BASE_URL not set");
    });

    await call();

    expect(fetchA4OperationsMock).not.toHaveBeenCalled();
    expect(fetchA4BalancesMock).not.toHaveBeenCalled();
    expect(listOperationsMock).toHaveBeenCalledTimes(1);
    expect(getBalanceMock).toHaveBeenCalledTimes(1);
  });

  it("reads the balance from A4 and skips the coin-module delegate balance when read=true and A4 succeeds", async () => {
    await call();

    expect(fetchA4BalancesMock).toHaveBeenCalledTimes(1);
    expect(getBalanceMock).not.toHaveBeenCalled();
  });

  it("reads the balance of the synced address on the A4 network of the currency", async () => {
    await call();

    expect(fetchA4BalancesMock).toHaveBeenCalledWith(expect.anything(), "a4-account-id", {
      address: "0xabc",
      chain: "ethereum",
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
    });
  });

  it("falls back to the coin-module delegate balance when fetchA4Balances throws", async () => {
    fetchA4BalancesMock.mockRejectedValue(new A4HttpError("still syncing", 422));

    await call();

    expect(fetchA4BalancesMock).toHaveBeenCalledTimes(1);
    expect(getBalanceMock).toHaveBeenCalledTimes(1);
    expect(jest.mocked(log)).toHaveBeenCalledWith(
      "a4",
      expect.stringContaining("A4 balance read failed"),
      expect.objectContaining({ decision: "balance_failover_to_delegate", status: 422 }),
    );
  });

  it("uses the coin-module delegate balance when read=false", async () => {
    resolveA4ChainConfigMock.mockReturnValue({
      read: false,
      register: true,
      environment: "stg",
      maxDcRoamRetries: 5,
    });

    await call();

    expect(fetchA4BalancesMock).not.toHaveBeenCalled();
    expect(getBalanceMock).toHaveBeenCalledTimes(1);
  });

  /*
   * Both adapters call encodeOperationId(accountId, hash, type) with identical arguments,
   * so mergeOps naturally deduplicates the same transaction when the backend switches
   * mid-user-session (e.g. A4 was off on sync N, enabled on sync N+1).
   * This test verifies the A4 adapter's side of that contract.
   */
  it("produces the same op id as encodeOperationId(accountId, hash, type), matching the coin-module adapter contract", () => {
    const accountId = "js:1:ethereum:0xabc:";
    const hash = "0xtx123";

    const a4RawOp = {
      block: { hash: "0xblock", height: 100, time: "2024-01-01T00:00:00Z" },
      tx: { hash },
      assets: { native: "500" },
      events: {},
      failed: false,
      fees: "0",
      feeAsset: "native",
    };

    const [liveOp] = adaptA4OperationToLiveOperation(accountId, "0xabc", a4RawOp);

    expect(liveOp.id).toEqual(encodeOperationId(accountId, hash, liveOp.type));
  });

  it("logs read_served_by_a4 and balance_served_by_a4 only once across repeated syncs for the same chain", async () => {
    // loggedReadDecisions is a module-level Set in getAccountShape.ts that survives across it()
    // blocks in this file, and earlier tests above already trigger it for "ethereum" (the mocked
    // toA4Network default). Using a chain name unique to this test avoids colliding with that
    // already-consumed dedupe key from prior tests. toA4Network is called twice per call() (once
    // in registerWithA4, once in the read/delegate block), so mockReturnValue (not Once) is used
    // to cover every call in both invocations rather than under-counting.
    jest.mocked(toA4Network).mockReturnValue("dedup-test-chain");

    await call();
    await call();

    // Every other module that could log here (registration, config, fetchA4Operations) is fully
    // mocked out in this file, so this is the only log() call reachable across both syncs.
    expect(jest.mocked(log).mock.calls).toEqual([
      [
        "a4",
        "A4 is serving balances for this chain",
        {
          level: "info",
          decision: "balance_served_by_a4",
          chain: "dedup-test-chain",
        },
      ],
      [
        "a4",
        "A4 is serving reads for this chain",
        {
          level: "info",
          decision: "read_served_by_a4",
          chain: "dedup-test-chain",
        },
      ],
    ]);
  });

  it("logs register_off_intentional only once across repeated syncs for the same chain", async () => {
    // Same dedupe reasoning as read_served_by_a4 above, but for registerWithA4's own
    // loggedRegisterOffChains set. A unique chain name avoids colliding with dedupe keys
    // already consumed by other tests in this file.
    jest.mocked(toA4Network).mockReturnValue("register-off-test-chain");
    resolveA4ChainConfigMock.mockReturnValue({
      read: false,
      register: false,
      environment: "stg",
      maxDcRoamRetries: 5,
    });

    await call();
    await call();

    const registerOffCalls = jest
      .mocked(log)
      .mock.calls.filter(([, message]) => message === "A4 registration is off for this chain");

    expect(registerOffCalls).toEqual([
      [
        "a4",
        "A4 registration is off for this chain",
        {
          level: "info",
          decision: "register_off_intentional",
          chain: "register-off-test-chain",
        },
      ],
    ]);
  });
});

describe("genericGetAccountShape - account sequence", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getSyncHashMock.mockReturnValue("sync-hash");
    getBalanceMock.mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]);
    extractBalanceMock.mockReturnValue({ value: 0n, locked: 0n });
    lastBlockMock.mockResolvedValue({ height: 0 });
    mergeOpsMock.mockImplementation((_old: any[], newOps: any[]) => newOps ?? []);
    cleanedOperationMock.mockImplementation((op: any) => op);
    inferSubOperationsMock.mockReturnValue([]);
    buildSubAccountsMock.mockReturnValue([]);
    mergeSubAccountsMock.mockImplementation((_old: any[], subs: any[]) => subs ?? []);
    listOperationsMock.mockResolvedValue({ items: [], next: undefined });
    resolveA4ChainConfigMock.mockReturnValue({ read: false, register: false });
  });

  const call = () =>
    genericGetAccountShape(network, currency.id)(
      { address: "0xabc", initialAccount: undefined, currency, derivationMode: "" } as any,
      { paginationConfig: {} as any },
    );

  it("stores the next sequence of the address when the chain supports it", async () => {
    getBridgeApiMock.mockImplementation(() => ({
      ...defaultBridgeApi(),
      accountSequenceSupported: true,
    }));
    getNextSequenceMock.mockResolvedValue(42n);

    const shape = await call();

    expect(getNextSequenceMock).toHaveBeenCalledWith(expect.anything(), "0xabc");
    expect(shape).toMatchObject({ sequence: 42 });
  });

  it("does not fetch nor store a sequence when the chain does not support it", async () => {
    getBridgeApiMock.mockImplementation(defaultBridgeApi);

    const shape = await call();

    expect(getNextSequenceMock).not.toHaveBeenCalled();
    expect(shape).not.toHaveProperty("sequence");
  });
});
