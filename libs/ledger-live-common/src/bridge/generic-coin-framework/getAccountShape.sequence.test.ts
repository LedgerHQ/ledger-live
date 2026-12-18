import { genericGetAccountShape } from "./getAccountShape";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";

// A listed currency: every step goes through the account module.
jest.mock("./account-module/config", () => ({
  ...jest.requireActual("./account-module/config"),
  isListedAccountModuleCurrency: () => true,
}));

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

// Keeps the account module off A4, so the dummy address never reaches the real indexer.
const resolveA4ChainConfigMock = jest.fn();
jest.mock("./a4/config", () => ({
  ...jest.requireActual("./a4/config"),
  resolveA4ChainConfig: (...a: any[]) => resolveA4ChainConfigMock(...a),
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
