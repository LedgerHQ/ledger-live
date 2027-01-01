import BigNumber from "bignumber.js";
import type { Account, Operation, TokenAccount } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { emptyHistoryCache } from "@ledgerhq/ledger-wallet-framework/account/index";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { SponsoredFeeAsset } from "../../../bridge/generic-coin-framework/sponsored";
import {
  amountSent,
  findFeeTokenAccount,
  sponsoredMaxAmount,
  tokenSpendableAfterPending,
} from "./feeAsset";
import {
  USDT_CONTRACT as TRON_USDT_CONTRACT,
  USDT_FEE_ASSET as TRON_USDT_FEE_ASSET,
} from "./fixtures/usdt";

const createMockTronUsdtAccount = (overrides: Partial<TokenAccount>): TokenAccount => ({
  type: "TokenAccount",
  id: "mock_tron_usdt_account_id",
  parentId: "mock_account_id",
  token: {
    type: "TokenCurrency",
    id: "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
    contractAddress: TRON_USDT_CONTRACT,
    parentCurrencyId: "tron",
    tokenType: "trc20",
    name: "Tether USD",
    ticker: "USDT",
    units: [{ name: "Tether USD", code: "USDT", magnitude: 6 }],
  },
  balance: new BigNumber(0),
  spendableBalance: new BigNumber(0),
  creationDate: new Date(0),
  operationsCount: 0,
  operations: [],
  pendingOperations: [],
  balanceHistoryCache: emptyHistoryCache,
  swapHistory: [],
  ...overrides,
});

const RENT = 3_200_000n;

const pendingOut = (value: number): Operation => ({
  id: `pending-out-${value}`,
  hash: `hash-${value}`,
  type: "OUT",
  value: new BigNumber(value),
  fee: new BigNumber(0),
  senders: ["TPayer"],
  recipients: ["TRecipient"],
  blockHeight: null,
  blockHash: null,
  accountId: "mock_tron_usdt_account_id",
  date: new Date(0),
  extra: {},
});

const usdtWith = (spendable: number, pendingOperations: Operation[] = []): TokenAccount =>
  createMockTronUsdtAccount({
    balance: new BigNumber(spendable),
    spendableBalance: new BigNumber(spendable),
    pendingOperations,
  });

const tronParent = (subAccounts: TokenAccount[]): Account => ({
  ...genAccount("mock_account", { currency: getCryptoCurrencyById("tron") }),
  subAccounts,
});

const send = (amount: number, useAllAmount = false) => ({
  amount: new BigNumber(amount),
  useAllAmount,
});

describe("findFeeTokenAccount", () => {
  it("returns the sub-account holding the fee asset's contract", () => {
    const usdt = usdtWith(10_000_000);

    expect(findFeeTokenAccount(tronParent([usdt]), TRON_USDT_FEE_ASSET)).toBe(usdt);
  });

  it.each<[string, Account | null, SponsoredFeeAsset | null]>([
    ["no main account", null, TRON_USDT_FEE_ASSET],
    ["no fee asset", tronParent([usdtWith(1)]), null],
    [
      "a native fee asset",
      tronParent([usdtWith(1)]),
      { type: "native", unit: { name: "TRX", code: "TRX", magnitude: 6 } },
    ],
    ["no matching sub-account", tronParent([]), TRON_USDT_FEE_ASSET],
    [
      "a contract that differs only in case",
      tronParent([usdtWith(1)]),
      { ...TRON_USDT_FEE_ASSET, assetReference: TRON_USDT_CONTRACT.toLowerCase() },
    ],
  ])("returns null for %s", (_label, mainAccount, feeAsset) => {
    expect(findFeeTokenAccount(mainAccount, feeAsset)).toBeNull();
  });
});

describe("tokenSpendableAfterPending", () => {
  it("subtracts unsynced outgoing ops from the spendable balance", () => {
    expect(
      tokenSpendableAfterPending(usdtWith(10_000_000, [pendingOut(3_200_000)])).toString(),
    ).toBe("6800000");
  });

  it("never goes below zero", () => {
    expect(tokenSpendableAfterPending(usdtWith(1_000, [pendingOut(3_200_000)])).toString()).toBe(
      "0",
    );
  });
});

describe("amountSent", () => {
  it.each([
    ["the typed amount", send(5_000_000), "5000000"],
    ["all the token has left after its pending sends on Max", send(0, true), "9000000"],
  ])("is %s", (_label, transaction, expected) => {
    const usdt = usdtWith(10_000_000, [pendingOut(1_000_000)]);

    expect(amountSent(usdt, transaction).toString()).toBe(expected);
  });
});

describe("sponsoredMaxAmount", () => {
  it("leaves the rent plus a 1% margin", () => {
    expect(sponsoredMaxAmount(usdtWith(10_000_000), RENT).toString()).toBe("6768000");
  });

  it("rounds the margin up", () => {
    expect(sponsoredMaxAmount(usdtWith(1_000), 150n).toString()).toBe("848");
  });

  it("counts unsynced outgoing ops against the balance", () => {
    expect(sponsoredMaxAmount(usdtWith(10_000_000, [pendingOut(1_000_000)]), RENT).toString()).toBe(
      "5768000",
    );
  });

  it("is zero when the balance covers exactly the rent and its margin", () => {
    expect(sponsoredMaxAmount(usdtWith(3_232_000), RENT).toString()).toBe("0");
  });

  it("is not positive when the balance can't cover the rent", () => {
    expect(sponsoredMaxAmount(usdtWith(3_000_000), RENT).lte(0)).toBe(true);
  });
});
