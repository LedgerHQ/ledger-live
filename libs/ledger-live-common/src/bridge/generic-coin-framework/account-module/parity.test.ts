import type {
  Balance,
  Operation as CoreOperation,
  Stake,
} from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { Account } from "@ledgerhq/types-live";
import {
  expectSameAccounts,
  scriptedChain,
  syncOnBothPaths,
  type BothPaths,
  type KnownDifference,
  type Stage,
} from "./parity.fixtures";
import { ME, NATIVE, OTHER, USDT, coreOperation, newAccount } from "./storage.fixtures";

const usdtAsset = { type: "erc20", assetReference: USDT, assetOwner: ME };
const mockUsdt = {
  type: "TokenCurrency",
  id: "ethereum/erc20/usdt",
  contractAddress: USDT,
  parentCurrencyId: "ethereum",
  tokenType: "erc20",
  units: [{ name: "USDT", code: "USDT", magnitude: 6 }],
};
const mockChain = scriptedChain();
const mockMaxOperations = jest.fn<number | undefined, []>();
let mockStakingSupported = false;

jest.mock("../api", () => ({ getCoinModuleApi: async () => mockChain.coinModule }));
jest.mock("../bridge", () => ({
  getBridgeApi: async () => ({
    stakingSupported: mockStakingSupported,
    getTokenFromAsset: async (asset: { assetReference?: string }) =>
      asset.assetReference === mockUsdt.contractAddress ? mockUsdt : undefined,
    getAssetFromToken: () => usdtAsset,
  }),
}));
jest.mock("../signer", () => ({ getSigner: async () => ({}) }));
jest.mock("../api/context", () => ({ buildContext: () => ({ config: async () => ({}) }) }));
jest.mock("../operationHistoryBound", () => ({
  resolveOperationHistoryBound: () => ({ maxOperations: mockMaxOperations() }),
}));
jest.mock("../a4/client/registration", () => ({ ensureA4Registered: jest.fn() }));
jest.mock("../a4/config", () => ({
  ...jest.requireActual("../a4/config"),
  resolveA4ChainConfig: () => ({ read: false, register: false }),
}));

setCryptoAssetsStore({
  findTokenById: async () => mockUsdt,
  findTokenByAddressInCurrency: async () => mockUsdt,
  getTokensSyncHash: async () => "tokens",
} as never);

const native: Balance = { value: 1000n, asset: NATIVE };
const usdt = { value: 40n, asset: usdtAsset } as Balance;
const stake = {
  uid: "stake",
  address: ME,
  delegate: "validator",
  state: "active",
  asset: NATIVE,
  amount: 30n,
  actions: [],
  details: { shares: 12n },
} as Stake;

const incoming = { from: OTHER, to: ME };
const received = coreOperation({ hash: "in", height: 11, type: "IN", value: 9n, ...incoming });
const sent = coreOperation({ hash: "out", height: 10, type: "OUT", value: 7n });
const tokenReceived = coreOperation({
  hash: "token-in",
  height: 12,
  type: "IN",
  value: 40n,
  asset: usdtAsset,
  ...incoming,
});
const tokenSend = { hash: "token-out", height: 14 };
const tokenSent = [
  coreOperation({ ...tokenSend, type: "FEES", value: 0n, to: USDT }),
  coreOperation({ ...tokenSend, type: "OUT", value: 2n, asset: usdtAsset }, 1),
];
const laterSend = coreOperation({ hash: "later-out", height: 95, type: "OUT", value: 1n });

type Scenario = {
  balances?: Balance[];
  stakes?: Stake[];
  operations: CoreOperation[];
  later?: { balances?: Balance[]; operations: CoreOperation[] };
};

function syncScenario({
  balances = [native],
  stakes,
  operations,
  later = { operations: [laterSend] },
}: Scenario): Promise<BothPaths> {
  return syncOnBothPaths({
    chain: mockChain,
    account: newAccount({
      overrides: {
        id: `js:2:ethereum:${ME}:`,
        currency: getCryptoCurrencyById("ethereum"),
        freshAddress: ME,
        freshAddressPath: "44'/60'/0'/0/0",
      },
    }),
    first: { height: 90, balances, stakes, operations },
    second: {
      height: 100,
      balances: later.balances ?? balances,
      stakes,
      operations: [...later.operations, ...operations],
    },
  });
}

const BEFORE_SECOND_SYNC: Stage[] = ["first sync", "restart"];

/** The later send shifts the rows of the account by one, not those of its token accounts. */
function knownAtEachStage(reason: string, differencesAt: (row: number) => string[]) {
  return [
    { reason, at: BEFORE_SECOND_SYNC, differences: differencesAt(0) },
    { reason, at: ["second sync"], differences: differencesAt(1) },
  ] satisfies KnownDifference[];
}

const noFeeOn = (at: Stage[], rows: string[]): KnownDifference => ({
  reason: "no fee on a row the account is not charged for",
  at,
  differences: rows.map(row => `${row}.fee: BigNumber(5) -> BigNumber(0)`),
});
const feesOfOthers = (rowsAt: (row: number) => string[]) => [
  noFeeOn(BEFORE_SECOND_SYNC, rowsAt(0)),
  noFeeOn(["second sync"], rowsAt(1)),
];
const tokenRows = (row: number) => [
  `operations.${row}.subOperations.0`,
  "subAccounts.0.operations.0",
];

beforeEach(() => {
  mockStakingSupported = false;
  mockMaxOperations.mockReturnValue(undefined);
});

describe("a listed currency gives the same account as an unlisted one", () => {
  const cases: [string, Scenario, KnownDifference[]][] = [
    ["no operation", { balances: [{ value: 0n, asset: NATIVE }], operations: [] }, []],
    ["a native send", { operations: [sent] }, []],
    ["a native receive", { operations: [received] }, feesOfOthers(row => [`operations.${row}`])],
    [
      "a native send to itself",
      {
        operations: [
          coreOperation({ hash: "self", height: 13, type: "OUT", value: 3n, to: ME }),
          coreOperation({ hash: "self", height: 13, type: "IN", value: 3n, to: ME }, 1),
        ],
      },
      feesOfOthers(row => [`operations.${row + 1}`]),
    ],
    [
      "a memo and a sequence number",
      {
        operations: [
          coreOperation({
            hash: "memo",
            height: 13,
            type: "OUT",
            value: 3n,
            memo: { type: "text", value: "hello" },
            details: { sequence: 4n },
          }),
        ],
      },
      [],
    ],
    [
      "a failed native send",
      {
        operations: [
          coreOperation({ hash: "failed", height: 9, type: "OUT", value: 0n, failed: true }),
        ],
      },
      [],
    ],
    [
      "a failed incoming transfer",
      {
        operations: [
          coreOperation({
            hash: "failed-in",
            height: 9,
            type: "IN",
            value: 4n,
            failed: true,
            ...incoming,
          }),
        ],
      },
      [],
    ],
    [
      "a failed send listed with a fee operation",
      {
        operations: [
          coreOperation({ hash: "failed", height: 9, type: "OUT", value: 0n, failed: true }),
          coreOperation({ hash: "failed", height: 9, type: "FEES", value: 0n, failed: true }, 1),
        ],
      },
      [
        {
          reason: "the fee is charged on the send, and the row kept is the fee operation",
          at: BEFORE_SECOND_SYNC,
          differences: [
            "operations.0.value: BigNumber(5) -> BigNumber(0)",
            "operations.0.fee: BigNumber(5) -> BigNumber(0)",
          ],
        },
      ],
    ],
    [
      "a token receive",
      { balances: [native, usdt], operations: [tokenReceived] },
      feesOfOthers(row => [`operations.${row}`, ...tokenRows(row)]),
    ],
    ["a token send", { balances: [native, usdt], operations: tokenSent }, feesOfOthers(tokenRows)],
    [
      "an internal receive",
      {
        operations: [
          coreOperation({
            hash: "internal",
            height: 15,
            type: "IN",
            value: 6n,
            details: { internal: true },
            ...incoming,
          }),
        ],
      },
      feesOfOthers(row => [`operations.${row}`, `operations.${row}.internalOperations.0`]),
    ],
    [
      "a native send whose fee is paid in a token",
      {
        balances: [native, usdt],
        operations: [
          coreOperation({
            hash: "token-fee",
            height: 16,
            type: "OUT",
            value: 7n,
            fees: 3n,
            feesAsset: usdtAsset,
          }),
        ],
      },
      knownAtEachStage("the token fee is charged on a row of its own", row => [
        `operations.${row}.extra.feeAmount: "3" -> "0"`,
      ]),
    ],
    [
      "a token send whose fee is paid in the token",
      {
        balances: [native, usdt],
        operations: [
          coreOperation({
            hash: "token-fee",
            height: 16,
            type: "OUT",
            value: 7n,
            asset: usdtAsset,
            fees: 3n,
            feesAsset: usdtAsset,
          }),
        ],
      },
      [],
    ],
    [
      "a send whose payer is not named",
      {
        operations: [
          coreOperation({ hash: "payer", height: 17, type: "OUT", value: 7n, feesPayer: null }),
        ],
      },
      knownAtEachStage("no fee is charged without a named payer", row => [
        `operations.${row}.value: BigNumber(12) -> BigNumber(7)`,
        `operations.${row}.fee: BigNumber(5) -> BigNumber(0)`,
      ]),
    ],
    [
      "two native sends in one transaction",
      {
        operations: [
          coreOperation({ hash: "batch", height: 18, type: "OUT", value: 7n }),
          coreOperation({ hash: "batch", height: 18, type: "OUT", value: 8n }, 1),
        ],
      },
      [
        {
          reason: "the send kept for the transaction depends on the order of the ids",
          at: BEFORE_SECOND_SYNC,
          differences: ["operations.0.value: BigNumber(13) -> BigNumber(12)"],
        },
        {
          reason: "the send kept for the transaction changes when it is read again",
          at: ["second sync"],
          differences: [
            "operations.1.value: BigNumber(13) -> BigNumber(8)",
            "operations.1.fee: BigNumber(5) -> BigNumber(0)",
          ],
        },
      ],
    ],
    [
      "two native receives in one transaction",
      {
        operations: [
          coreOperation({ hash: "batch", height: 18, type: "IN", value: 7n, ...incoming }),
          coreOperation({ hash: "batch", height: 18, type: "IN", value: 8n, ...incoming }, 1),
        ],
      },
      [
        ...feesOfOthers(row => [`operations.${row}`]),
        {
          reason: "the receive kept for the transaction depends on the order of the ids",
          at: BEFORE_SECOND_SYNC,
          differences: ["operations.0.value: BigNumber(8) -> BigNumber(7)"],
        },
      ],
    ],
    [
      "two token sends in one transaction",
      {
        balances: [native, usdt],
        operations: [
          ...tokenSent,
          coreOperation({ ...tokenSend, type: "OUT", value: 3n, asset: usdtAsset }, 2),
        ],
      },
      [
        ...feesOfOthers(row => [
          ...tokenRows(row),
          `operations.${row}.subOperations.1`,
          "subAccounts.0.operations.1",
        ]),
        ...knownAtEachStage("the token rows of one transaction are in the reverse order", row =>
          [`operations.${row}.subOperations`, "subAccounts.0.operations"].flatMap(rows => [
            `${rows}.0.value: BigNumber(2) -> BigNumber(3)`,
            `${rows}.1.value: BigNumber(3) -> BigNumber(2)`,
          ]),
        ),
      ],
    ],
  ];

  it.each(cases)("with %s", async (_, scenario, known) => {
    expectSameAccounts(await syncScenario(scenario), known);
  });

  it("with a stake", async () => {
    mockStakingSupported = true;
    const accounts = await syncScenario({
      balances: [native, { value: 30n, asset: NATIVE, stake }],
      stakes: [stake],
      operations: [coreOperation({ hash: "stake", height: 17, type: "DELEGATE", value: 30n })],
    });

    expect(accounts.current["first sync"]).toHaveProperty("stakingResources.delegations.length", 1);
    expectSameAccounts(accounts);
  });

  it("with a receive after a restart", async () => {
    const laterReceive = { hash: "later-in", height: 96, type: "IN", value: 2n, ...incoming };
    const accounts = await syncScenario({
      operations: [sent],
      later: { operations: [coreOperation(laterReceive), laterSend] },
    });

    expect(accounts.module["second sync"].operations).toHaveLength(3);
    expectSameAccounts(accounts, [noFeeOn(["second sync"], ["operations.0"])]);
  });

  it("with a token that left the balance after a restart", async () => {
    const sweep = { hash: "sweep", height: 95, asset: usdtAsset };
    const accounts = await syncScenario({
      balances: [native, usdt],
      operations: [tokenReceived],
      later: {
        balances: [native],
        operations: [coreOperation({ ...sweep, type: "OUT", value: 40n })],
      },
    });

    const [tokenAccount] = accounts.module["second sync"].subAccounts ?? [];
    expect(tokenAccount.balance.toFixed()).toBe("0");
    expect(tokenAccount.operations).toHaveLength(2);
    expectSameAccounts(accounts, [
      noFeeOn(BEFORE_SECOND_SYNC, ["operations.0", ...tokenRows(0)]),
      noFeeOn(
        ["second sync"],
        [
          "operations.0.subOperations.0",
          "operations.1",
          "operations.1.subOperations.0",
          "subAccounts.0.operations.0",
          "subAccounts.0.operations.1",
        ],
      ),
    ]);
  });

  it("with a bounded history", async () => {
    mockMaxOperations.mockReturnValue(1);
    const accounts = await syncScenario({ operations: [sent, received] });

    expect(accounts.module["first sync"].operations.map(({ hash }) => hash)).toEqual(["in"]);
    expectSameAccounts(accounts, [noFeeOn(BEFORE_SECOND_SYNC, ["operations.0"])]);
  });
});

describe("the comparison of both paths", () => {
  let accounts: BothPaths;
  let restarted: Account;
  beforeEach(async () => {
    accounts = await syncScenario({ balances: [native, usdt], operations: [...tokenSent, sent] });
    restarted = accounts.module.restart;
  });
  const known = feesOfOthers(tokenRows);
  const compare = () => expectSameAccounts(accounts, known);

  it("passes when only the declared differences are there", () => {
    expect(compare).not.toThrow();
  });

  it("names an amount that differs", () => {
    restarted.balance = restarted.balance.plus(1);
    expect(compare).toThrow("restart, unexpected: balance: BigNumber(1000) -> BigNumber(1001)");
  });

  it("names a field that differs in a nested row", () => {
    restarted.operations[0].subOperations![0].hasFailed = true;
    expect(compare).toThrow("operations.0.subOperations.0.hasFailed: false -> true");
  });

  it("names a field that only one path returns", () => {
    Object.assign(restarted, { evmResources: {} });
    expect(compare).toThrow("restart, unexpected: evmResources: undefined -> object");
  });

  it("names a row that only one path returns", () => {
    restarted.operations.push(restarted.operations[0]);
    expect(compare).toThrow("restart, unexpected: operations.2: undefined -> object");
  });

  it("names an amount that is no longer of the same type", () => {
    Object.assign(restarted, { balance: "1000" });
    expect(compare).toThrow('balance: BigNumber(1000) -> "1000"');
  });

  it("names a declared difference that is no longer there", () => {
    restarted.operations[0].subOperations![0].fee = accounts.current.restart.operations[0].fee;
    expect(compare).toThrow("restart, no longer there: operations.0.subOperations.0.fee");
  });

  it("names a declared difference that has another value", () => {
    restarted.subAccounts![0].operations[0].fee = restarted.balance;
    expect(compare).toThrow("subAccounts.0.operations.0.fee: BigNumber(5) -> BigNumber(1000)");
  });

  it("refuses two accounts that took the same path", () => {
    accounts.module = accounts.current;
    expect(compare).toThrow("Both syncs took the same path");
  });
});
