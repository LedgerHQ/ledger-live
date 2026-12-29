import BigNumber from "bignumber.js";
import { CryptoCurrencyIdSchema, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { TokenCurrencyIdSchema, type TokenCurrency } from "@domain/entity-currency-token";
import type { Account, SwapOperation } from "@ledgerhq/types-live";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { accountPersistedStateChanged, accountsPersistedStateChanged } from "./persistence";

const Ethereum = getCryptoCurrencyById("ethereum");
const usdcToken: TokenCurrency = {
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin"),
  name: "USD Coin",
  ticker: "USDC",
  contractAddress: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
  tokenType: "erc20",
  units: [{ name: "USDC", code: "USDC", magnitude: 6 }],
};
type PrivateInfoTestShape = {
  ufvk: string;
  balance: Account["balance"];
  birthday: number;
  lastSyncTimestamp: number;
  lastSyncBlock: number;
  syncState: string;
  lastProcessedBlock: number;
  currentSync?: {
    state?: string;
    lastBlockDownloaded?: number;
    lastProcessedBlock?: number;
  };
  transactions?: unknown[];
};

type AccountWithPrivateInfo = Account & { privateInfo?: PrivateInfoTestShape };

const createPrivateInfo = (balance: Account["balance"]): PrivateInfoTestShape => ({
  ufvk: "ufvk-1",
  balance,
  birthday: 10,
  lastSyncTimestamp: 20,
  lastSyncBlock: 30,
  syncState: "synced",
  lastProcessedBlock: 40,
  currentSync: {
    state: "idle",
    lastBlockDownloaded: 41,
    lastProcessedBlock: 40,
  },
  transactions: [{ hash: "tx1" }],
});

describe("account persistence predicates", () => {
  describe("accountPersistedStateChanged", () => {
    it("returns false when only lastSyncDate changed", () => {
      const account = genAccount("seed", { currency: Ethereum });
      const sameWithNewLastSync = {
        ...account,
        lastSyncDate: new Date(account.lastSyncDate.getTime() + 60000),
      };
      expect(accountPersistedStateChanged(account, sameWithNewLastSync)).toBe(false);
    });

    it("returns true when balance changed", () => {
      const account = genAccount("seed", { currency: Ethereum });
      const withDifferentBalance = {
        ...account,
        balance: account.balance.plus(1),
        spendableBalance: account.spendableBalance.plus(1),
      };
      expect(accountPersistedStateChanged(account, withDifferentBalance)).toBe(true);
    });

    it("returns true when operationsCount changed", () => {
      const account = genAccount("seed", { currency: Ethereum, operationsSize: 2 });
      const withDifferentOpsCount = { ...account, operationsCount: account.operationsCount + 1 };
      expect(accountPersistedStateChanged(account, withDifferentOpsCount)).toBe(true);
    });

    it("returns true when an operation is re-read with a new fee or outcome, counts unchanged", () => {
      const account = genAccount("seed", { currency: Ethereum, operationsSize: 2 });
      const reread = (patch: Partial<Account["operations"][number]>): Account => ({
        ...account,
        operations: account.operations.map((op, index) => (index === 1 ? { ...op, ...patch } : op)),
      });

      expect(accountPersistedStateChanged(account, reread({}))).toBe(false);
      expect(
        accountPersistedStateChanged(account, reread({ fee: account.operations[1].fee.plus(1) })),
      ).toBe(true);
      expect(
        accountPersistedStateChanged(
          account,
          reread({ hasFailed: !account.operations[1].hasFailed }),
        ),
      ).toBe(true);
    });

    it("returns true when an operation is replaced by another, counts unchanged", () => {
      const account = genAccount("seed", { currency: Ethereum, operationsSize: 2 });
      const replaced = {
        ...account,
        operations: account.operations.map((op, index) =>
          index === 1 ? { ...op, id: `${op.id}-other`, hash: `${op.hash}-other` } : op,
        ),
      };

      expect(accountPersistedStateChanged(account, replaced)).toBe(true);
    });

    it("does not walk the operations when the list is the same", () => {
      const account = genAccount("seed", { currency: Ethereum, operationsSize: 2 });
      const walked = jest.spyOn(account.operations, "some");

      expect(accountPersistedStateChanged(account, { ...account })).toBe(false);
      expect(walked).not.toHaveBeenCalled();
    });

    it("returns false when only blockHeight changed (not a persistence trigger)", () => {
      const account = genAccount("seed", { currency: Ethereum });
      const withDifferentBlockHeight = { ...account, blockHeight: account.blockHeight + 1 };
      expect(accountPersistedStateChanged(account, withDifferentBlockHeight)).toBe(false);
    });

    it("returns false when only a sync mark changed: an older one only costs one more read", () => {
      const account = genAccount("seed", { currency: Ethereum });
      const confirm = { ...account, historyRecheck: { reason: "confirm" as const, minHeight: 43 } };

      expect(accountPersistedStateChanged(confirm, account)).toBe(false);
    });

    it("returns true when a sell operation was recorded", () => {
      const account = genAccount("seed", { currency: Ethereum });
      const withSellOperation = { ...account, sellOperationIds: ["op-1"] };
      expect(accountPersistedStateChanged(account, withSellOperation)).toBe(true);
    });

    it("returns true when subAccounts length changed", () => {
      const account = genAccount("seed", { currency: Ethereum, subAccountsCount: 0 });
      const withOneSub = { ...account, subAccounts: account.subAccounts ?? [] };
      const withExtraSub = {
        ...account,
        subAccounts: [...(account.subAccounts ?? []), { ...account, id: account.id + "+token" }],
      };
      expect(accountPersistedStateChanged(withOneSub, withExtraSub as Account)).toBe(true);
    });

    it("returns true when a token account's swap history grew (e.g. a perps withdraw)", () => {
      const parent = genAccount("seed-swap", { currency: Ethereum, operationsSize: 0 });
      const token = genTokenAccount(0, parent, usdcToken);
      const account: Account = { ...parent, subAccounts: [token] };
      const swap: SwapOperation = {
        provider: "swapkit_hyperliquid",
        swapId: "withdraw-1",
        status: "pending",
        receiverAccountId: token.id,
        operationId: "",
        fromAmount: new BigNumber(5_000_000),
        toAmount: new BigNumber(4_000_000),
      };
      const withSwap: Account = {
        ...account,
        subAccounts: [{ ...token, swapHistory: [...token.swapHistory, swap] }],
      };

      expect(accountPersistedStateChanged(account, withSwap)).toBe(true);
    });

    describe("pending operations", () => {
      const parent = genAccount("seed-pending", { currency: Ethereum, operationsSize: 2 });
      const token = { ...genTokenAccount(0, parent, usdcToken), pendingOperations: [] };
      const [first, second] = parent.operations;
      const withToken = (pendingOperations: Account["pendingOperations"]): Account => ({
        ...parent,
        pendingOperations: [],
        subAccounts: [{ ...token, pendingOperations }],
      });

      it("saves when a token account gains or replaces a pending operation", () => {
        expect(accountPersistedStateChanged(withToken([]), withToken([first]))).toBe(true);
        expect(accountPersistedStateChanged(withToken([first]), withToken([second]))).toBe(true);
      });

      it("saves when a main account's pending operation is replaced", () => {
        const before = { ...parent, pendingOperations: [first] };
        const after = { ...parent, pendingOperations: [second] };
        expect(accountPersistedStateChanged(before, after)).toBe(true);
      });

      it("saves when a resent pending operation keeps its id but burns another amount", () => {
        const sponsored = (sponsoredBurn: string) => ({
          ...first,
          transactionRaw: {
            sponsored: true,
            sponsoredBurn,
          } as unknown as typeof first.transactionRaw,
        });
        expect(
          accountPersistedStateChanged(withToken([sponsored("10")]), withToken([sponsored("20")])),
        ).toBe(true);
        expect(
          accountPersistedStateChanged(
            { ...parent, pendingOperations: [sponsored("10")] },
            { ...parent, pendingOperations: [sponsored("20")] },
          ),
        ).toBe(true);
      });

      it("doesn't save when the pending operations are the same", () => {
        expect(accountPersistedStateChanged(withToken([first]), withToken([{ ...first }]))).toBe(
          false,
        );
      });
    });

    it("returns true when an existing swap got anchored or changed status, false otherwise", () => {
      const swap: SwapOperation = {
        provider: "swapkit_hyperliquid",
        swapId: "withdraw-1",
        status: "pending",
        receiverAccountId: "receiver",
        operationId: "",
        fromAmount: new BigNumber(5_000_000),
        toAmount: new BigNumber(4_000_000),
      };
      const account: Account = {
        ...genAccount("seed-anchor", { currency: Ethereum, operationsSize: 0 }),
        swapHistory: [swap],
      };
      const withSwap = (changes: Partial<SwapOperation>): Account => ({
        ...account,
        swapHistory: [{ ...swap, ...changes }],
      });

      expect(accountPersistedStateChanged(account, withSwap({ operationId: "0xpayout" }))).toBe(
        true,
      );
      expect(accountPersistedStateChanged(account, withSwap({ status: "finished" }))).toBe(true);
      expect(
        accountPersistedStateChanged(account, withSwap({ finalAmount: new BigNumber("0.0019") })),
      ).toBe(true);
      expect(accountPersistedStateChanged(account, withSwap({}))).toBe(false);
    });

    it("returns false when same account (reference equality)", () => {
      const account = genAccount("seed", { currency: Ethereum });
      expect(accountPersistedStateChanged(account, account)).toBe(false);
    });

    it("returns true when ids differ (different accounts)", () => {
      const a = genAccount("seed1", { currency: Ethereum });
      const b = genAccount("seed2", { currency: Ethereum });
      expect(accountPersistedStateChanged(a, b)).toBe(true);
    });

    it("returns true when privateInfo exists only on one account", () => {
      const base = genAccount("seed", { currency: Ethereum }) as AccountWithPrivateInfo;
      const withPrivateInfo: AccountWithPrivateInfo = {
        ...base,
        privateInfo: createPrivateInfo(base.balance),
      };
      const withoutPrivateInfo: AccountWithPrivateInfo = { ...base, privateInfo: undefined };
      expect(accountPersistedStateChanged(withPrivateInfo, withoutPrivateInfo)).toBe(true);
      expect(accountPersistedStateChanged(withoutPrivateInfo, withPrivateInfo)).toBe(true);
    });

    it("returns false when privateInfo fields are identical", () => {
      const base = genAccount("seed", { currency: Ethereum }) as AccountWithPrivateInfo;
      const privateInfo = createPrivateInfo(base.balance);
      const prev: AccountWithPrivateInfo = { ...base, privateInfo };
      const next: AccountWithPrivateInfo = {
        ...base,
        privateInfo: {
          ...privateInfo,
          currentSync: { ...privateInfo.currentSync },
          transactions: [...(privateInfo.transactions ?? [])],
        },
      };
      expect(accountPersistedStateChanged(prev, next)).toBe(false);
    });

    it("returns true when sync first stores the Canton DSO party, false once it is unchanged", () => {
      const base = genAccount("seed", { currency: Ethereum });
      const resources = {
        isOnboarded: true,
        instrumentUtxoCounts: {},
        pendingTransferProposals: [],
      };
      const before = { ...base, cantonResources: resources };
      const after = {
        ...base,
        cantonResources: { ...resources, nativeInstrumentAdmin: "DSO::1220" },
      };
      const resynced = { ...after, cantonResources: { ...after.cantonResources } };

      expect(accountPersistedStateChanged(before, after)).toBe(true);
      expect(accountPersistedStateChanged(after, resynced)).toBe(false);
    });

    it.each([
      ["scanCheckpoint", { hash: "a", height: 5 }, { hash: "b", height: 9 }],
      ["replayTransactions", [{ hash: "a", height: 5 }], [{ hash: "b", height: 9 }]],
    ])("returns true when only the Canton %s is set, moved or removed", (field, value, moved) => {
      const base = genAccount("seed", { currency: Ethereum });
      const withResources = (resources: Record<string, unknown>) => ({
        ...base,
        cantonResources: {
          isOnboarded: true,
          instrumentUtxoCounts: {},
          pendingTransferProposals: [],
          ...resources,
        },
      });
      const without = withResources({});
      const before = withResources({ [field]: value });

      expect(accountPersistedStateChanged(without, before)).toBe(true);
      expect(accountPersistedStateChanged(before, withResources({ [field]: moved }))).toBe(true);
      expect(accountPersistedStateChanged(before, without)).toBe(true);
      expect(
        accountPersistedStateChanged(before, withResources({ [field]: structuredClone(value) })),
      ).toBe(false);
    });

    describe("Cardano", () => {
      const delegation = {
        dRepHex: "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab",
        dRepRetired: false,
        dRepRegisteredAt: "2026-08-11T12:33:00.000Z",
      };
      const base = genAccount("seed", { currency: Ethereum });
      const withResources = (resources: Record<string, unknown> = {}) => ({
        ...base,
        cardanoResources: { utxos: [], delegation, utxoModelVersion: 2, ...resources },
      });

      it.each([
        ["the DRep retired", { delegation: { ...delegation, dRepRetired: true } }],
        [
          "the DRep registered again",
          { delegation: { ...delegation, dRepRegisteredAt: "2026-12-01T00:00:00.000Z" } },
        ],
        ["the vote delegation moved", { delegation: { ...delegation, dRepHex: "2" } }],
        ["the delegation ended", { delegation: undefined }],
        ["the history was replayed", { utxoModelVersion: 3 }],
      ])("returns true when only %s", (_name, change) => {
        expect(accountPersistedStateChanged(withResources(), withResources(change))).toBe(true);
      });

      it("returns false when a sync brings the same delegation", () => {
        const resynced = withResources({ delegation: { ...delegation } });

        expect(accountPersistedStateChanged(withResources(), resynced)).toBe(false);
      });
    });
  });

  describe("accountsPersistedStateChanged", () => {
    it("returns false when lists are same and no persisted state changed", () => {
      const account = genAccount("seed", { currency: Ethereum });
      const list = [account];
      const sameList = [{ ...account, lastSyncDate: new Date() }];
      expect(accountsPersistedStateChanged(list, sameList)).toBe(false);
    });

    it("returns true when list length differs (new account)", () => {
      const a = genAccount("seed1", { currency: Ethereum });
      const b = genAccount("seed2", { currency: Ethereum });
      expect(accountsPersistedStateChanged([a], [a, b])).toBe(true);
    });

    it("returns true when list length differs (removed account)", () => {
      const a = genAccount("seed1", { currency: Ethereum });
      const b = genAccount("seed2", { currency: Ethereum });
      expect(accountsPersistedStateChanged([a, b], [a])).toBe(true);
    });

    it("returns true when an account has persisted state changed", () => {
      const a = genAccount("seed1", { currency: Ethereum });
      const b = genAccount("seed2", { currency: Ethereum });
      const bWithNewBalance = { ...b, balance: b.balance.plus(1) };
      expect(accountsPersistedStateChanged([a, b], [a, bWithNewBalance])).toBe(true);
    });

    it("returns true when account id is new (not in old list)", () => {
      const a = genAccount("seed1", { currency: Ethereum });
      const b = genAccount("seed2", { currency: Ethereum });
      const c = genAccount("seed3", { currency: Ethereum });
      expect(accountsPersistedStateChanged([a, b], [a, c])).toBe(true);
    });
  });
});
