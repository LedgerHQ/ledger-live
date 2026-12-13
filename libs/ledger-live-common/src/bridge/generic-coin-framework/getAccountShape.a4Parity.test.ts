import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import type { Operation } from "@ledgerhq/types-live";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { genericGetAccountShape } from "./getAccountShape";
import { getAccountRawAssignHooks } from "./accountRawAssign";
import type { A4OperationView } from "./a4/client/types";

jest.mock("@ledgerhq/logs");

jest.mock("@ledgerhq/ledger-wallet-framework/account/index", () => ({
  encodeAccountId: jest.fn(() => "js:2:ethereum_sepolia:0xme:"),
  getSyncHash: jest.fn(() => "sync-hash"),
}));

const listOperationsMock = jest.fn();
jest.mock("./api", () => ({
  getCoinModuleApi: () => ({
    getNextSequence: jest.fn(),
    lastBlock: jest.fn().mockResolvedValue({ height: 1000 }),
    getBalance: jest.fn().mockResolvedValue([{ asset: { type: "native" }, value: 0n, locked: 0n }]),
    listOperations: (...a: unknown[]) => listOperationsMock(...a),
  }),
}));

const mockFeeTokenAsset = {
  type: "erc20",
  assetReference: "0xtoken",
  assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
};
jest.mock("./bridge", () => ({
  getBridgeApi: () => ({
    getTokenFromAsset: jest.fn().mockResolvedValue({ id: "ethereum/erc20/fee_token" }),
    getAssetFromToken: jest.fn().mockReturnValue(mockFeeTokenAsset),
    refreshOperations: jest.fn(),
    excludesFeesPaidByOthers: true,
  }),
}));

const buildSubAccountsMock = jest.fn();
jest.mock("./buildSubAccounts", () => ({
  ...jest.requireActual("./buildSubAccounts"),
  buildSubAccounts: (...a: unknown[]) => buildSubAccountsMock(...a),
  mergeSubAccounts: (...a: unknown[]) => a[1] ?? [],
}));

jest.mock("./accountRawAssign", () => ({
  getAccountRawAssignHooks: jest.fn(async () => ({})),
}));

jest.mock("./a4/client/registration", () => ({
  ensureA4Registered: jest.fn(),
  clearA4RegistrationCache: jest.fn(),
}));

const resolveA4ChainConfigMock = jest.fn();
jest.mock("./a4/config", () => ({
  ...jest.requireActual("./a4/config"),
  resolveA4ChainConfig: (...a: unknown[]) => resolveA4ChainConfigMock(...a),
}));

jest.mock("./a4/client/utils", () => ({
  ...jest.requireActual("./a4/client/utils"),
  toA4Network: jest.fn().mockReturnValue("ethereum_sepolia"),
  resolveA4BaseUrl: jest.fn().mockReturnValue("https://a4.test"),
}));

jest.mock("./a4/client/accountId", () => ({
  deriveA4AccountId: jest.fn().mockReturnValue("a4-account-id"),
}));

const a4ListOperationsMock = jest.fn();
jest.mock("./a4/client/index", () => ({
  A4Client: jest.fn().mockImplementation(() => ({
    listOperations: (...a: unknown[]) => a4ListOperationsMock(...a),
  })),
}));

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

const ME = "0xBE999727A7DEA74ceeAd95cd52801f974b844C54";
const PEER = "0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f";
const currency = { id: "ethereum_sepolia", name: "Ethereum Sepolia" };

function coreOperation(
  hash: string,
  height: number,
  overrides: Partial<Omit<CoreOperation, "tx">> & { tx?: Partial<CoreOperation["tx"]> } = {},
): CoreOperation {
  const { tx, ...rest } = overrides;
  const time = new Date(Date.UTC(2026, 10, 30, 0, height % 60));
  return {
    id: hash,
    type: "OUT",
    value: 1000n,
    asset: { type: "native" },
    senders: [ME],
    recipients: [PEER],
    tx: {
      hash,
      block: { height, hash: `0xblock${height}`, time },
      fees: 21n,
      date: time,
      failed: false,
      feesPayer: ME,
      ...tx,
    },
    ...rest,
  };
}

function a4Transaction(operations: CoreOperation[]): A4OperationView {
  const first = operations[0];
  return {
    block: {
      hash: first.tx.block.hash,
      height: first.tx.block.height,
      time: first.tx.block.time.toISOString(),
    },
    tx: { hash: first.tx.hash },
    assets: {},
    events: {},
    failed: first.tx.failed ?? false,
    fees: first.tx.fees.toString(),
    feeAsset: "native",
    feePayer: first.tx.feesPayer,
    parts: [
      {
        type: "event",
        address: ME.toLowerCase(),
        eventPath: "coin-framework.operations.v0",
        eventData: {
          operations: operations.map(op => ({
            type: op.type,
            value: op.value.toString(),
            asset: op.asset,
            senders: op.senders,
            recipients: op.recipients,
            ...(op.details ? { details: op.details } : {}),
            fees: op.tx.fees.toString(),
            ...(op.tx.feesAsset ? { feesAsset: op.tx.feesAsset } : {}),
            failed: op.tx.failed ?? false,
            ...(op.tx.feesPayer ? { feesPayer: op.tx.feesPayer } : {}),
          })),
        },
      },
    ],
  };
}

type ComparedOperation = Pick<Operation, "hash" | "type" | "hasFailed"> & {
  value: string;
  fee: string;
};

const compared = (operations: Operation[]): ComparedOperation[] =>
  operations
    .map(({ hash, type, value, fee, hasFailed }) => ({
      hash,
      type,
      value: value.toString(),
      fee: fee.toString(),
      hasFailed,
    }))
    .sort((a, b) => `${a.hash}${a.type}`.localeCompare(`${b.hash}${b.type}`));

const syncShape = async (read: boolean, transactions: CoreOperation[][]) => {
  resolveA4ChainConfigMock.mockReturnValue({
    read,
    register: false,
    environment: "stg",
    maxDcRoamRetries: 0,
    supportedTokens: ["erc20"],
  });
  buildSubAccountsMock.mockReset().mockReturnValue([]);
  listOperationsMock.mockResolvedValue({ items: transactions.flat(), next: undefined });
  a4ListOperationsMock.mockResolvedValue({
    data: { items: transactions.map(a4Transaction), nextToken: undefined },
    version: undefined,
  });
  return genericGetAccountShape("evm", currency.id)(
    { address: ME, initialAccount: undefined, currency, derivationMode: "" } as never,
    { paginationConfig: {} } as never,
  );
};

const syncWith = async (
  read: boolean,
  transactions: CoreOperation[][],
): Promise<{ operations: ComparedOperation[]; tokenOperations: ComparedOperation[] }> => {
  const shape = await syncShape(read, transactions);
  return {
    operations: compared(shape.operations ?? []),
    tokenOperations: compared(buildSubAccountsMock.mock.calls[0][0].operations),
  };
};

const receive = (hash: string, height: number) =>
  coreOperation(hash, height, {
    type: "IN",
    senders: [PEER],
    recipients: [ME],
    tx: { feesPayer: PEER },
  });

const feesOnly = (hash: string, height: number, failed = false) =>
  coreOperation(hash, height, { type: "FEES", value: 0n, recipients: [], tx: { failed } });

describe("account operations: A4 event against the coin-module delegate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const failedOut = (hash: string, height: number) =>
    coreOperation(hash, height, { value: 0n, tx: { failed: true } });

  const histories: [string, CoreOperation[][]][] = [
    ["a native send", [[coreOperation("0x01", 10)]]],
    ["a native receive", [[receive("0x02", 11)]]],
    ["a failed send", [[feesOnly("0x03", 12, true)]]],
    [
      "a send that pays its fee in a token",
      [[coreOperation("0x04", 13, { tx: { fees: 50n, feesAsset: mockFeeTokenAsset } })]],
    ],
    [
      "a mixed history",
      [[coreOperation("0x05", 14)], [feesOnly("0x06", 15)], [receive("0x07", 16)]],
    ],
    ["a failed OUT then FEES", [[failedOut("0x08", 17), feesOnly("0x08", 17, true)]]],
    ["a failed FEES then OUT", [[feesOnly("0x09", 18, true), failedOut("0x09", 18)]]],
  ];

  it.each(histories)("gives the same operations for %s", async (_name, transactions) => {
    const fromDelegate = await syncWith(false, transactions);
    const fromEvent = await syncWith(true, transactions);

    expect(fromEvent).toEqual(fromDelegate);
    expect(fromEvent.operations.length).toBeGreaterThan(0);
    expect(listOperationsMock).toHaveBeenCalledTimes(1);
    expect(a4ListOperationsMock).toHaveBeenCalledTimes(1);
  });

  it("charges once the token fee of an unsupported transfer when the fee token is listed", async () => {
    const nftTransfer = coreOperation("0x0d", 22, {
      asset: { type: "erc721", assetReference: "0xnft", assetOwner: ME },
      tx: { fees: 50n, feesAsset: mockFeeTokenAsset },
    });

    const synced = await syncWith(true, [[nftTransfer]]);

    expect(synced.operations).toEqual([
      { hash: "0x0d", type: "NONE", value: "0", fee: "0", hasFailed: false },
    ]);
    expect(synced.tokenOperations).toEqual([
      { hash: "0x0d", type: "FEES", value: "50", fee: "50", hasFailed: false },
    ]);
  });

  it("gives the family hook to the operations of the event", async () => {
    jest.mocked(getAccountRawAssignHooks).mockResolvedValueOnce({
      fromOperationExtraRaw: () => ({ revived: true }),
    });
    const transactions = [
      [coreOperation("0x0c", 21, { details: { familyExtra: { shard: "3" } } })],
    ];

    const shape = await syncShape(true, transactions);

    expect(shape.operations?.[0].extra).toEqual(expect.objectContaining({ revived: true }));
  });
});
