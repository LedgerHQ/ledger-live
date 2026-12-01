import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import type { Operation } from "@ledgerhq/types-live";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { genericGetAccountShape } from "./getAccountShape";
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

type ComparedOperation = Pick<Operation, "hash" | "type" | "value" | "fee" | "hasFailed">;

const syncWith = async (
  read: boolean,
  transactions: CoreOperation[][],
): Promise<{ operations: ComparedOperation[]; tokenOperations: ComparedOperation[] }> => {
  resolveA4ChainConfigMock.mockReturnValue({
    read,
    register: false,
    environment: "stg",
    maxDcRoamRetries: 0,
  });
  buildSubAccountsMock.mockReset().mockReturnValue([]);
  listOperationsMock.mockResolvedValue({ items: transactions.flat(), next: undefined });
  a4ListOperationsMock.mockResolvedValue({
    data: { items: transactions.map(a4Transaction), nextToken: undefined },
    version: undefined,
  });
  const shape = await genericGetAccountShape("evm", currency.id)(
    { address: ME, initialAccount: undefined, currency, derivationMode: "" } as never,
    { paginationConfig: {} } as never,
  );
  const compared = (operations: Operation[]): ComparedOperation[] =>
    operations
      .map(({ hash, type, value, fee, hasFailed }) => ({
        hash,
        type,
        value: value.toString() as never,
        fee: fee.toString() as never,
        hasFailed,
      }))
      .sort((a, b) => `${a.hash}${a.type}`.localeCompare(`${b.hash}${b.type}`));
  return {
    operations: compared(shape.operations ?? []),
    tokenOperations: compared(buildSubAccountsMock.mock.calls[0][0].operations),
  };
};

describe("account operations: A4 event against the coin-module delegate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const histories: [string, CoreOperation[][]][] = [
    ["a native send", [[coreOperation("0x01", 10)]]],
    [
      "a native receive",
      [
        [
          coreOperation("0x02", 11, {
            type: "IN",
            senders: [PEER],
            recipients: [ME],
            tx: { feesPayer: PEER },
          }),
        ],
      ],
    ],
    [
      "a failed send",
      [
        [
          coreOperation("0x03", 12, {
            type: "FEES",
            value: 0n,
            recipients: [],
            tx: { failed: true },
          }),
        ],
      ],
    ],
    [
      "a send that pays its fee in a token",
      [
        [
          coreOperation("0x04", 13, {
            tx: { fees: 50n, feesAsset: mockFeeTokenAsset },
          }),
        ],
      ],
    ],
    [
      "a mixed history",
      [
        [coreOperation("0x05", 14)],
        [coreOperation("0x06", 15, { type: "FEES", value: 0n, recipients: [] })],
        [
          coreOperation("0x07", 16, {
            type: "IN",
            senders: [PEER],
            recipients: [ME],
            tx: { feesPayer: PEER },
          }),
        ],
      ],
    ],
  ];

  const failedWithOutAndFees = (order: "out first" | "fees first"): CoreOperation[][] => {
    const out = coreOperation("0x08", 17, { value: 0n, tx: { failed: true } });
    const fees = coreOperation("0x08", 17, {
      type: "FEES",
      value: 0n,
      recipients: [],
      tx: { failed: true },
    });
    return [order === "out first" ? [out, fees] : [fees, out]];
  };

  it("keeps one fee debit for a failed transaction with two delegations, as the delegate does", async () => {
    const delegation = () =>
      coreOperation("0x09", 18, { type: "DELEGATE", value: 0n, tx: { failed: true } });
    const transactions = [[delegation(), delegation()]];

    const fromDelegate = await syncWith(false, transactions);
    const fromEvent = await syncWith(true, transactions);

    expect(fromDelegate.operations.map(op => op.value)).toEqual(["21"]);
    expect(fromEvent.operations.map(op => op.value)).toEqual(["21", "0"]);
  });

  it("keeps one fee debit for a failed transaction with a FEES then an OUT of value 1", async () => {
    const fees = coreOperation("0x0a", 19, {
      type: "FEES",
      value: 0n,
      recipients: [],
      tx: { failed: true },
    });
    const out = coreOperation("0x0a", 19, { value: 1n, tx: { failed: true } });

    const { operations } = await syncWith(true, [[fees, out]]);

    expect(operations.filter(op => op.type === "FEES").map(op => op.value)).toEqual(["21"]);
  });

  it("keeps one fee debit for a failed transaction with a NONE then a FEES", async () => {
    const none = coreOperation("0x0b", 20, { type: "NONE", value: 0n, tx: { failed: true } });
    const fees = coreOperation("0x0b", 20, {
      type: "FEES",
      value: 0n,
      recipients: [],
      tx: { failed: true },
    });

    const { operations } = await syncWith(true, [[none, fees]]);

    expect(operations.filter(op => op.type === "FEES").map(op => op.value)).toEqual(["21"]);
  });

  it.each(["out first", "fees first"] as const)(
    "keeps one fee debit for a failed transaction with an OUT and a FEES (%s)",
    async order => {
      const { operations } = await syncWith(true, failedWithOutAndFees(order));

      expect(operations.filter(op => op.type === "FEES")).toEqual([
        { hash: "0x08", type: "FEES", value: "21", fee: "21", hasFailed: true },
      ]);
    },
  );

  it("charges a fee paid in a token once, as a FEES operation of that token, on both paths", async () => {
    const transactions = [
      [coreOperation("0x04", 13, { tx: { fees: 50n, feesAsset: mockFeeTokenAsset } })],
    ];

    const fromDelegate = await syncWith(false, transactions);
    const fromEvent = await syncWith(true, transactions);

    const tokenFees = [{ hash: "0x04", type: "FEES", value: "50", fee: "50", hasFailed: false }];
    expect(fromDelegate.tokenOperations).toEqual(tokenFees);
    expect(fromEvent.tokenOperations).toEqual(tokenFees);
  });

  it.each(histories)("gives the same operations for %s", async (_name, transactions) => {
    const fromDelegate = await syncWith(false, transactions);
    const fromEvent = await syncWith(true, transactions);

    expect(fromEvent).toEqual(fromDelegate);
    expect(fromEvent.operations.length).toBeGreaterThan(0);
    expect(listOperationsMock).toHaveBeenCalledTimes(1);
    expect(a4ListOperationsMock).toHaveBeenCalledTimes(1);
  });
});
