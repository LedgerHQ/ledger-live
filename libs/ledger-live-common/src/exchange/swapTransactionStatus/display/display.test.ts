import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import type { AccountLike, Operation } from "@ledgerhq/types-live";
import {
  findSwapSendOperation,
  formatSwapTransactionStatusAmount,
  formatSwapTransactionStatusCreatedAt,
  formatSwapTransactionStatusFeesAmount,
  getSwapTransactionStatusDisplayStatus,
  getSwapTransactionStatusDetailsViewModel,
  getSwapTransactionStatusExplorerUrl,
  getSwapTransactionStatusLabelKey,
  getSwapTransactionStatusReceiveDisplayStatus,
  getSwapTransactionStatusSectionItems,
  getSwapTransactionStatusTitleKey,
  getSwapTransactionStatusVisualTokens,
  isSwapPayoutOperation,
  isPerpsWithdrawSwap,
  joinSwapTransactionStatusFees,
  resolveSwapTransactionStatusAccountLike,
  truncateSwapTransactionStatusIdentifier,
  getPerpsWithdrawStatusNoticeKey,
} from "./index";

jest.mock("@domain/entity-currency-crypto", () => ({
  ...jest.requireActual("@domain/entity-currency-crypto"),
  getDefaultExplorerView: jest.fn(currency => ({ currencyId: currency.id })),
  getTransactionExplorer: jest.fn((_explorerView, operationHash) => {
    return `https://explorer.test/tx/${operationHash}`;
  }),
}));

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");
const polygon = getCryptoCurrencyById("polygon");
const ton = getCryptoCurrencyById("ton");
const hedera = getCryptoCurrencyById("hedera");
const usdcPolygon: TokenCurrency = {
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse("polygon/erc20/usd_coin"),
  parentCurrencyId: polygon.id,
  tokenType: "erc20",
  contractAddress: "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359",
  ticker: "USDC",
  name: "USD Coin",
  units: [
    {
      name: "USD Coin",
      code: "USDC",
      magnitude: 6,
    },
  ],
};

function normalizeSpaces(value: string | undefined): string | undefined {
  return value?.replace(/\u00a0/g, " ");
}

describe("resolveSwapTransactionStatusAccountLike", () => {
  it("should resolve a parent account directly", () => {
    const account = genAccount("bitcoin-account", { currency: bitcoin });

    expect(resolveSwapTransactionStatusAccountLike([account], account.id)).toEqual({ account });
  });

  it("should resolve token accounts with their parent account", () => {
    const parentAccount = genAccount("polygon-account", { currency: polygon });
    const tokenAccount = genTokenAccount(0, parentAccount, usdcPolygon);

    expect(
      resolveSwapTransactionStatusAccountLike([parentAccount, tokenAccount], tokenAccount.id),
    ).toEqual({
      account: tokenAccount,
      parentAccount,
    });
  });

  it("should return undefined when the account cannot be resolved", () => {
    expect(resolveSwapTransactionStatusAccountLike([], "missing-account")).toBeUndefined();
    expect(resolveSwapTransactionStatusAccountLike([], undefined)).toBeUndefined();
  });
});

describe("findSwapSendOperation", () => {
  const makeAccount = (
    id: string,
    operations: Partial<Operation>[],
    pendingOperations: Partial<Operation>[] = [],
  ): AccountLike =>
    ({
      id,
      operations: operations as Operation[],
      pendingOperations: pendingOperations as Operation[],
    }) as AccountLike;

  it("should find a confirmed operation matching the hash", () => {
    const accounts = [
      makeAccount("account-1", [{ hash: "hash-a", extra: { transactionId: "tx-a" } }]),
      makeAccount("account-2", [{ hash: "hash-b", extra: { transactionId: "tx-b" } }]),
    ];

    expect(findSwapSendOperation(accounts, "hash-b")?.extra).toEqual({ transactionId: "tx-b" });
  });

  it("should find a pending operation matching the hash", () => {
    const accounts = [
      makeAccount("account-1", [], [{ hash: "pending-hash", extra: { transactionId: "tx-p" } }]),
    ];

    expect(findSwapSendOperation(accounts, "pending-hash")?.extra).toEqual({
      transactionId: "tx-p",
    });
  });

  it("should return undefined when the hash is missing or unknown", () => {
    const accounts = [makeAccount("account-1", [{ hash: "hash-a" }])];

    expect(findSwapSendOperation(accounts, undefined)).toBeUndefined();
    expect(findSwapSendOperation(accounts, "unknown")).toBeUndefined();
    expect(findSwapSendOperation([], "hash-a")).toBeUndefined();
  });

  describe("isSwapPayoutOperation", () => {
    const sender = { account: makeAccount("hypercore", []) };
    const receiver = { account: makeAccount("eth", [{ hash: "payout-hash" }]) };

    it("should be true for an operation made on the receiving account only (perps withdraw)", () => {
      expect(isSwapPayoutOperation(sender, receiver, "payout-hash")).toBe(true);
    });

    it("should be false for the sender's own operation, even when it also credits the receiver", () => {
      const sameTx = { account: makeAccount("eth-sender", [{ hash: "payout-hash" }]) };

      expect(isSwapPayoutOperation(sameTx, receiver, "payout-hash")).toBe(false);
    });

    it("should be false without an operation hash or receiving account", () => {
      expect(isSwapPayoutOperation(sender, receiver, undefined)).toBe(false);
      expect(isSwapPayoutOperation(sender, undefined, "payout-hash")).toBe(false);
    });
  });
});

describe("isPerpsWithdrawSwap", () => {
  const hypercore = getCryptoCurrencyById("hypercore");

  it("should be true for a swap from HyperCore through the perps SwapKit provider", () => {
    expect(isPerpsWithdrawSwap("swapkit_hyperliquid", hypercore)).toBe(true);
  });

  it("should be false for a perps deposit, which goes the other way", () => {
    expect(isPerpsWithdrawSwap("swapkit_hyperliquid", ethereum)).toBe(false);
  });

  it("should be false for a swap from HyperCore through another provider", () => {
    expect(isPerpsWithdrawSwap("lifi", hypercore)).toBe(false);
    expect(isPerpsWithdrawSwap(undefined, hypercore)).toBe(false);
  });
});

describe("amount formatting", () => {
  it("should format raw atomic amounts with at most eight displayed decimals", () => {
    expect(
      normalizeSpaces(formatSwapTransactionStatusAmount(ethereum, "123456789123456789", "en-US")),
    ).toBe("0.12345678 ETH");
  });

  it("should format fees from the resolved main account currency", () => {
    const account = genAccount("bitcoin-account", { currency: bitcoin });

    expect(
      normalizeSpaces(formatSwapTransactionStatusFeesAmount({ account }, "123456789", "en-US")),
    ).toBe("1.23456789 BTC");
  });

  it("should return undefined when amount inputs are missing", () => {
    expect(formatSwapTransactionStatusAmount(undefined, "123", "en-US")).toBeUndefined();
    expect(formatSwapTransactionStatusAmount(bitcoin, undefined, "en-US")).toBeUndefined();
    expect(formatSwapTransactionStatusFeesAmount(undefined, "123", "en-US")).toBeUndefined();
  });

  it("should join fees in different currencies, payout fees first", () => {
    expect(joinSwapTransactionStatusFees(["0.0004 ETH", "1 USDC"])).toBe("0.0004 ETH + 1 USDC");
    expect(joinSwapTransactionStatusFees([undefined, "1 USDC"])).toBe("1 USDC");
    expect(joinSwapTransactionStatusFees([undefined, undefined])).toBeUndefined();
  });
});

describe("getPerpsWithdrawStatusNoticeKey", () => {
  it.each([
    ["refunded", "prefix.withdrawRefunded"],
    ["expired", "prefix.withdrawExpired"],
    ["pending", undefined],
    ["finished", undefined],
  ] as const)("returns the %s withdraw notice", (receiveStatus, expected) => {
    expect(
      getPerpsWithdrawStatusNoticeKey({ isPerpsWithdraw: true, receiveStatus }, "prefix"),
    ).toBe(expected);
  });

  it("returns none for a swap", () => {
    expect(
      getPerpsWithdrawStatusNoticeKey(
        { isPerpsWithdraw: false, receiveStatus: "refunded" },
        "prefix",
      ),
    ).toBeUndefined();
  });
});

describe("date and identifier formatting", () => {
  it("should format creation dates with the requested locale", () => {
    const createdAt = new Date(2024, 0, 2, 15, 4).getTime();

    expect(formatSwapTransactionStatusCreatedAt(createdAt, "en-US")).toBe(
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(createdAt)),
    );
  });

  it("should truncate long identifiers without changing short identifiers", () => {
    expect(truncateSwapTransactionStatusIdentifier("1234567890abcdef")).toBe("12345678…abcdef");
    expect(truncateSwapTransactionStatusIdentifier("swap-1")).toBe("swap-1");
  });
});

describe("getSwapTransactionStatusDetailsViewModel", () => {
  it("should resolve provider display metadata and truncate the swap id", () => {
    expect(
      getSwapTransactionStatusDetailsViewModel({
        provider: "changelly",
        providerData: {
          displayName: "Changelly",
          mainUrl: "https://changelly.test",
          needsKYC: false,
          supportUrl: "https://changelly.test/support",
          termsOfUseUrl: "https://changelly.test/terms",
          type: "CEX",
          useInExchangeApp: true,
        },
        swapId: "1234567890abcdef",
      }),
    ).toEqual({
      providerName: "Changelly",
      providerMainUrl: "https://changelly.test",
      shouldShowProvider: true,
      truncatedSwapId: "12345678…abcdef",
    });
  });

  it("should hide the provider row when provider metadata is missing", () => {
    expect(
      getSwapTransactionStatusDetailsViewModel({
        provider: undefined,
        providerData: undefined,
        swapId: "swap-1",
      }),
    ).toEqual({
      providerName: undefined,
      providerMainUrl: undefined,
      shouldShowProvider: false,
      truncatedSwapId: "swap-1",
    });
  });
});

describe("getSwapTransactionStatusExplorerUrl", () => {
  it.each([
    ["lifi", "https://scan.li.fi/tx/hash-1"],
    ["lifi_intents", "https://scan.li.fi/tx/hash-1"],
    ["thorswap", "https://runescan.io/tx/hash-1"],
    ["nearintents", "https://track.swapkit.dev/tx/hash-1"],
  ])("should return the provider operation explorer URL for %s", (provider, expectedUrl) => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider,
        swapId: "swap-1",
        operationHash: "hash-1",
        fromCurrency: bitcoin,
      }),
    ).toBe(expectedUrl);
  });

  it.each(["swapsxyz", "moonpay_trade"])(
    "should return the Swaps.xyz scan URL for %s without requiring an operation hash",
    provider => {
      expect(
        getSwapTransactionStatusExplorerUrl({
          provider,
          swapId: "swap-1",
          operationHash: undefined,
          fromCurrency: undefined,
        }),
      ).toBe("https://scan.swaps.xyz/transactions/swap-1");
    },
  );

  it("should return the OKX explorer URL for the parent currency of a token swap", () => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: "okx",
        swapId: "swap-1",
        operationHash: "hash-1",
        fromCurrency: usdcPolygon,
      }),
    ).toBe("https://web3.okx.com/fi/explorer/polygon/tx/hash-1");
  });

  it("should return undefined for OKX when the currency is missing", () => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: "okx",
        swapId: "swap-1",
        operationHash: "hash-1",
        fromCurrency: undefined,
      }),
    ).toBeUndefined();
  });

  it("should fall back to the currency transaction explorer for unknown providers", () => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: "custom-provider",
        swapId: "swap-1",
        operationHash: "hash-1",
        fromCurrency: bitcoin,
      }),
    ).toBe("https://explorer.test/tx/hash-1");
  });

  it("should link the payin on the Hyperliquid explorer until the payout is known (perps withdraw)", () => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: "swapkit_hyperliquid",
        swapId: "swap-1",
        operationHash: undefined,
        payinTxHash: "0xpayin",
        fromCurrency: bitcoin,
      }),
    ).toBe("https://app.hyperliquid.xyz/explorer/tx/0xpayin");
  });

  it("should link the payout once known, even with a payin hash (perps withdraw)", () => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: "swapkit_hyperliquid",
        swapId: "swap-1",
        operationHash: "0xpayout",
        payinTxHash: "0xpayin",
        fromCurrency: bitcoin,
      }),
    ).toBe("https://explorer.test/tx/0xpayout");
  });

  it("should use the family transaction explorer override for unknown TON providers", () => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: "changelly_v2",
        swapId: "swap-1",
        operationHash: "ton-hash-1",
        fromCurrency: ton,
        getTransactionExplorer: (_explorerView, operation) =>
          `https://tonviewer.com/transaction/by-msg-hash/${operation.hash}`,
      }),
    ).toBe("https://tonviewer.com/transaction/by-msg-hash/ton-hash-1");
  });

  it("should pass the resolved operation (with its extra) to the family transaction explorer", () => {
    // Simulates Hedera: the explorer URL is derived from `operation.extra`, not the hash.
    const hederaGetTransactionExplorer = (_explorerView: unknown, operation: Operation) =>
      `https://hashscan.io/mainnet/transaction/${
        (operation.extra as { consensusTimestamp?: string; transactionId?: string })
          ?.consensusTimestamp ??
        (operation.extra as { transactionId?: string })?.transactionId ??
        "0"
      }`;

    const operation = {
      hash: "base64-tx-hash",
      extra: { transactionId: "0.0.1234567-123-123" },
    } as unknown as Operation;

    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: "custom-provider",
        swapId: "swap-1",
        operationHash: "base64-tx-hash",
        operation,
        fromCurrency: hedera,
        getTransactionExplorer: hederaGetTransactionExplorer,
      }),
    ).toBe("https://hashscan.io/mainnet/transaction/0.0.1234567-123-123");
  });

  it("should fall back to a synthetic operation when no operation is resolved", () => {
    const captured: Operation[] = [];
    getSwapTransactionStatusExplorerUrl({
      provider: "custom-provider",
      swapId: "swap-1",
      operationHash: "base64-tx-hash",
      operation: undefined,
      fromCurrency: hedera,
      getTransactionExplorer: (_explorerView, operation) => {
        captured.push(operation);
        return `https://explorer.test/tx/${operation.hash}`;
      },
    });

    expect(captured).toHaveLength(1);
    expect(captured[0].hash).toBe("base64-tx-hash");
    expect(captured[0].extra).toEqual({});
  });

  it("should not build provider hash URLs when the operation hash is missing", () => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: "lifi",
        swapId: "swap-1",
        operationHash: undefined,
        fromCurrency: undefined,
      }),
    ).toBeUndefined();
  });

  it("should return undefined when provider data is missing", () => {
    expect(
      getSwapTransactionStatusExplorerUrl({
        provider: undefined,
        swapId: "swap-1",
        operationHash: "hash-1",
        fromCurrency: bitcoin,
      }),
    ).toBeUndefined();
  });
});

describe("status display helpers", () => {
  it("should normalize receive unknown to finished when the swap or send leg is finished", () => {
    expect(getSwapTransactionStatusReceiveDisplayStatus("unknown", "finished", "pending")).toBe(
      "finished",
    );
    expect(getSwapTransactionStatusReceiveDisplayStatus("unknown", "pending", "finished")).toBe(
      "finished",
    );
  });

  it("should keep receive unknown when the swap and send leg are not finished", () => {
    expect(getSwapTransactionStatusReceiveDisplayStatus("unknown", "pending", "pending")).toBe(
      "unknown",
    );
  });

  it.each([
    ["finished", "success"],
    ["expired", "error"],
    ["refunded", "error"],
    ["unknown", "unknown"],
    ["pending", "pending"],
  ] as const)("should map %s to %s display status", (status, displayStatus) => {
    expect(getSwapTransactionStatusDisplayStatus(status)).toBe(displayStatus);
  });

  it("should build status title keys from the given translation prefix", () => {
    expect(
      getSwapTransactionStatusTitleKey("send", "finished", "swap2.modals.transactionStatus"),
    ).toBe("swap2.modals.transactionStatus.sections.status.sendCompleted");
    expect(
      getSwapTransactionStatusTitleKey(
        "receive",
        "pending",
        "transfer.swap2.modals.transactionStatus",
      ),
    ).toBe("transfer.swap2.modals.transactionStatus.sections.status.receivePending");
  });

  it("should build status label keys and use cancelled for refunded receive statuses", () => {
    expect(
      getSwapTransactionStatusLabelKey("send", "refunded", "swap2.modals.transactionStatus"),
    ).toBe("swap2.modals.transactionStatus.statusLabels.refunded");
    expect(
      getSwapTransactionStatusLabelKey(
        "receive",
        "refunded",
        "transfer.swap2.modals.transactionStatus",
      ),
    ).toBe("transfer.swap2.modals.transactionStatus.statusLabels.cancelled");
  });

  it("should build status section items from statuses, tickers, and translation prefix", () => {
    expect(
      getSwapTransactionStatusSectionItems({
        sendStatus: "finished",
        receiveStatus: "refunded",
        sendTicker: "BTC",
        receiveTicker: "ETH",
        translationPrefix: "swap2.modals.transactionStatus",
      }),
    ).toEqual({
      send: {
        displayStatus: "success",
        titleKey: "swap2.modals.transactionStatus.sections.status.sendCompleted",
        titleValues: { ticker: "BTC" },
        labelKey: "swap2.modals.transactionStatus.statusLabels.finished",
      },
      receive: {
        displayStatus: "error",
        titleKey: "swap2.modals.transactionStatus.sections.status.receivePending",
        titleValues: { ticker: "ETH" },
        labelKey: "swap2.modals.transactionStatus.statusLabels.cancelled",
      },
    });
  });

  it.each([
    ["success", { icon: "success", tone: "success" }],
    ["error", { icon: "error", tone: "error" }],
    ["pending", { icon: "pending", tone: "muted" }],
    ["unknown", { icon: "pending", tone: "muted" }],
  ] as const)("should build visual tokens for %s display statuses", (status, visualTokens) => {
    expect(getSwapTransactionStatusVisualTokens(status)).toEqual(visualTokens);
  });
});
