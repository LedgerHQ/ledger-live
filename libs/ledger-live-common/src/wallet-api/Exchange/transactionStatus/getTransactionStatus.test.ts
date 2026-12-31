import BigNumber from "bignumber.js";
import type { Account, Operation, SwapOperation, TokenAccount } from "@ledgerhq/types-live";
import type { MappedSwapOperation } from "../../../exchange/swap/types";
import getCompleteSwapHistory from "../../../exchange/swap/getCompleteSwapHistory";
import { fetchTransactionSwapStatus } from "../../../exchange/swapTransactionStatus/transactionStatus";
import { getTransactionStatus } from "./getTransactionStatus";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { encodeTokenAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import type { TokenCurrency } from "@domain/entity-currency-token";

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  getCryptoAssetsStore: jest.fn(),
}));

jest.mock("../../../exchange/swap/getCompleteSwapHistory", () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock("../../../exchange/swapTransactionStatus/transactionStatus", () => {
  const actual = jest.requireActual("../../../exchange/swapTransactionStatus/transactionStatus");
  return {
    ...actual,
    fetchTransactionSwapStatus: jest.fn(),
  };
});

const mockedGetCompleteSwapHistory = jest.mocked(getCompleteSwapHistory);
const mockedFetchTransactionSwapStatus = jest.mocked(fetchTransactionSwapStatus);
const mockedFindTokenById = jest.fn();
jest.mocked(getCryptoAssetsStore).mockReturnValue({
  findTokenById: mockedFindTokenById,
} as unknown as ReturnType<typeof getCryptoAssetsStore>);

function makeAccount(id: string): Account {
  return {
    type: "Account",
    id,
    subAccounts: [],
    operations: [],
    pendingOperations: [],
    currency: {
      type: "CryptoCurrency",
      id: `${id}-currency`,
      units: [{ code: "TEST", magnitude: 8, name: "TEST" }],
    },
  } as unknown as Account;
}

function makeAccountWithOperation(operation: Operation): Account {
  return {
    ...makeAccount("from"),
    operations: [operation],
  };
}

function makeOperation(overrides: Partial<Operation> = {}): Operation {
  return {
    id: "operation-id",
    hash: "0xhash",
    fee: new BigNumber("21000"),
    date: new Date("2026-01-02T03:04:05.000Z"),
    ...overrides,
  } as unknown as Operation;
}

function makeSwapOperation(overrides: Partial<MappedSwapOperation> = {}): MappedSwapOperation {
  const operation = makeOperation();

  return {
    provider: "lifi",
    swapId: "swap-1",
    status: "pending",
    // The swap operation is the sender's own, as in the swap history.
    fromAccount: makeAccountWithOperation(operation),
    toAccount: makeAccount("to"),
    toExists: true,
    operation,
    date: operation.date,
    fromAmount: new BigNumber("-100000"),
    toAmount: new BigNumber("200000"),
    finalAmount: new BigNumber("250000"),
    ...overrides,
  };
}

describe("getTransactionStatus", () => {
  beforeEach(() => {
    mockedGetCompleteSwapHistory.mockReset();
    mockedFetchTransactionSwapStatus.mockReset();
    mockedFindTokenById.mockReset();
  });

  it("resolves provider and display details from wallet swap history, normalizing remote final amount", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([
      { day: new Date("2026-01-02"), data: [makeSwapOperation()] },
    ]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
      provider: "lifi",
      swapId: "swap-1",
      status: "finished",
      finalAmount: "0.003",
    });

    await expect(
      getTransactionStatus({ swapId: "swap-1" }, { accounts: [makeAccount("from")] }),
    ).resolves.toEqual({
      swapId: "swap-1",
      provider: "lifi",
      status: "finished",
      sendStatus: "finished",
      receiveStatus: "finished",
      finalAmount: "300000",
      fromAccountId: "from",
      toAccountId: "to",
      sentAmount: "100000",
      receivedAmount: "250000",
      feesAmount: "21000",
      operationHash: "0xhash",
      createdAt: new Date("2026-01-02T03:04:05.000Z").getTime(),
    });
    expect(mockedFetchTransactionSwapStatus).toHaveBeenCalledWith(
      {
        provider: "lifi",
        swapId: "swap-1",
        transactionId: "0xhash",
        operationId: "0xhash",
      },
      expect.any(String),
    );
  });

  it("uses provider fallback when swap history cannot resolve the swap", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
      provider: "changelly_v2",
      swapId: "swap-1",
      status: "pending",
    });

    await expect(
      getTransactionStatus(
        { swapId: "swap-1", provider: "changelly_v2" },
        { accounts: [makeAccount("from")] },
      ),
    ).resolves.toEqual({
      swapId: "swap-1",
      provider: "changelly_v2",
      status: "pending",
      sendStatus: "pending",
      receiveStatus: "pending",
      finalAmount: undefined,
    });
    expect(mockedFetchTransactionSwapStatus).toHaveBeenCalledWith(
      {
        provider: "changelly_v2",
        swapId: "swap-1",
        transactionId: undefined,
      },
      undefined,
    );
  });

  it("sends the network of the swap entry's account before its operation is synced", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);
    const account = {
      ...makeAccount("from"),
      swapHistory: [
        {
          provider: "oneinchfusion",
          swapId: "swap-1",
          fromAmount: new BigNumber("100000"),
          toAmount: new BigNumber("200000"),
        },
      ],
    } as unknown as Account;

    await getTransactionStatus(
      { swapId: "swap-1", provider: "oneinchfusion" },
      { accounts: [account] },
    );

    expect(mockedFetchTransactionSwapStatus).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "oneinchfusion", swapId: "swap-1" }),
      "from-currency",
    );
  });

  it("sends the transaction hash as operation id for MoonPay trade status requests", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([
      {
        day: new Date("2026-01-02"),
        data: [makeSwapOperation({ provider: "moonpay_trade" })],
      },
    ]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
      provider: "moonpay_trade",
      swapId: "swap-1",
      status: "pending",
    });

    await getTransactionStatus({ swapId: "swap-1" }, { accounts: [makeAccount("from")] });

    expect(mockedFetchTransactionSwapStatus).toHaveBeenCalledWith(
      {
        provider: "moonpay_trade",
        swapId: "swap-1",
        transactionId: "0xhash",
        operationId: "0xhash",
      },
      expect.any(String),
    );
  });

  it("sends no operation id when the operation has no transaction hash", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([
      {
        day: new Date("2026-01-02"),
        data: [makeSwapOperation({ operation: makeOperation({ hash: "" }) })],
      },
    ]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);

    await getTransactionStatus({ swapId: "swap-1" }, { accounts: [makeAccount("from")] });

    const [request] = mockedFetchTransactionSwapStatus.mock.calls[0];
    expect(request).not.toHaveProperty("operationId");
  });

  it("keeps unknown remote status as a first-class status", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([
      { day: new Date("2026-01-02"), data: [makeSwapOperation({ provider: "uniswap" })] },
    ]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
      provider: "uniswap",
      swapId: "swap-1",
      status: "unknown",
    });

    await expect(
      getTransactionStatus({ swapId: "swap-1" }, { accounts: [makeAccount("from")] }),
    ).resolves.toMatchObject({
      swapId: "swap-1",
      provider: "uniswap",
      status: "unknown",
    });
  });

  it("returns providerRequired when neither args nor history provide a provider", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([]);

    await expect(
      getTransactionStatus({ swapId: "swap-1" }, { accounts: [makeAccount("from")] }),
    ).resolves.toEqual({
      swapId: "swap-1",
      providerRequired: true,
    });
    expect(mockedFetchTransactionSwapStatus).not.toHaveBeenCalled();
  });

  it("keeps local history details when the remote status request fails", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([
      { day: new Date("2026-01-02"), data: [makeSwapOperation()] },
    ]);
    mockedFetchTransactionSwapStatus.mockRejectedValueOnce(new Error("HTTP 429"));

    await expect(
      getTransactionStatus({ swapId: "swap-1" }, { accounts: [makeAccount("from")] }),
    ).resolves.toEqual({
      swapId: "swap-1",
      provider: "lifi",
      status: "pending",
      sendStatus: "pending",
      receiveStatus: "pending",
      finalAmount: "250000",
      fromAccountId: "from",
      toAccountId: "to",
      sentAmount: "100000",
      receivedAmount: "250000",
      feesAmount: "21000",
      operationHash: "0xhash",
      createdAt: new Date("2026-01-02T03:04:05.000Z").getTime(),
    });
  });

  it("ignores zero remote final amount so history receive amount remains visible", async () => {
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([
      {
        day: new Date("2026-01-02"),
        data: [
          makeSwapOperation({ finalAmount: new BigNumber(0), toAmount: new BigNumber("200000") }),
        ],
      },
    ]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
      provider: "lifi",
      swapId: "swap-1",
      status: "finished",
      finalAmount: "0",
    });

    await expect(
      getTransactionStatus({ swapId: "swap-1" }, { accounts: [makeAccount("from")] }),
    ).resolves.toMatchObject({
      status: "finished",
      finalAmount: undefined,
      receivedAmount: "200000",
    });
  });

  it("keeps backend status but exposes failed local send status for row rendering", async () => {
    const failedOperation = makeOperation({ blockHeight: 123, hasFailed: true });
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([
      {
        day: new Date("2026-01-02"),
        data: [
          makeSwapOperation({
            provider: "uniswap",
            operation: failedOperation,
          }),
        ],
      },
    ]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
      provider: "uniswap",
      swapId: "swap-1",
      status: "unknown",
    });

    await expect(
      getTransactionStatus(
        { swapId: "swap-1" },
        { accounts: [makeAccountWithOperation(failedOperation)] },
      ),
    ).resolves.toMatchObject({
      provider: "uniswap",
      status: "unknown",
      sendStatus: "refunded",
      receiveStatus: "refunded",
    });
  });

  it("shows the fees of the swap history entry, not of a payout the sender did not make (perps withdraw)", async () => {
    // The payout lands on the receiving account, so the sender has no operation of its own.
    mockedGetCompleteSwapHistory.mockResolvedValueOnce([
      {
        day: new Date("2026-01-02"),
        data: [
          makeSwapOperation({
            provider: "swapkit_hyperliquid",
            fromAccount: makeAccount("from"),
            feesAmount: "1000000",
            payoutFeesAmount: "400000000000000",
          }),
        ],
      },
    ]);
    mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);

    const response = await getTransactionStatus(
      { swapId: "swap-1" },
      { accounts: [makeAccount("from")] },
    );

    expect(response).toMatchObject({ feesAmount: "1000000", payoutFeesAmount: "400000000000000" });
    expect(response.operationHash).toBe("0xhash");
  });

  describe("a perps withdraw not anchored to its payout yet", () => {
    // Held by the receiving account, with the HyperCore account as its sender.
    const receiverWithEntry = (): Account => ({
      ...makeAccount("to"),
      swapHistory: [
        {
          provider: "swapkit_hyperliquid",
          swapId: "withdraw-1",
          status: "pending",
          receiverAccountId: "to",
          fromAccountId: "from",
          operationId: "",
          fromAmount: new BigNumber("5000000"),
          toAmount: new BigNumber("190000"),
          feesAmount: "1000000",
          payoutFeesAmount: "3500",
          createdAt: 1_767_323_045_000,
        },
      ],
    });

    beforeEach(() => mockedGetCompleteSwapHistory.mockResolvedValueOnce([]));

    it("shows its details from the entry, e.g. right after signing", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
        provider: "swapkit_hyperliquid",
        swapId: "withdraw-1",
        status: "pending",
      });

      const response = await getTransactionStatus(
        { swapId: "withdraw-1" },
        { accounts: [makeAccount("from"), receiverWithEntry()] },
      );

      expect(response).toMatchObject({
        provider: "swapkit_hyperliquid",
        status: "pending",
        fromAccountId: "from",
        toAccountId: "to",
        sentAmount: "5000000",
        receivedAmount: "190000",
        feesAmount: "1000000",
        payoutFeesAmount: "3500",
        createdAt: 1_767_323_045_000,
      });
      expect(response.operationHash).toBeUndefined();
    });

    it("shows its details from the entry while the swap history lists it without an operation", async () => {
      mockedGetCompleteSwapHistory.mockReset();
      const { operation: _operation, ...listedWithoutOperation } = makeSwapOperation({
        provider: "swapkit_hyperliquid",
        swapId: "withdraw-1",
        status: "refunded",
      });
      mockedGetCompleteSwapHistory.mockResolvedValueOnce([
        { day: new Date(), data: [listedWithoutOperation] },
      ]);
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
        provider: "swapkit_hyperliquid",
        swapId: "withdraw-1",
        status: "refunded",
        payinTxHash: "0xpayin",
      });

      const response = await getTransactionStatus(
        { swapId: "withdraw-1" },
        { accounts: [makeAccount("from"), receiverWithEntry()] },
      );

      expect(response).toMatchObject({
        status: "refunded",
        payinTxHash: "0xpayin",
        sentAmount: "5000000",
        createdAt: 1_767_323_045_000,
      });
      expect(response.operationHash).toBeUndefined();
    });

    it("returns the payin tx hash from the swap status, before the payout is known", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
        provider: "swapkit_hyperliquid",
        swapId: "withdraw-1",
        status: "pending",
        payinTxHash: "0xpayin",
      });

      const response = await getTransactionStatus(
        { swapId: "withdraw-1" },
        { accounts: [makeAccount("from"), receiverWithEntry()] },
      );

      expect(response).toMatchObject({ status: "pending", payinTxHash: "0xpayin" });
      expect(response.operationHash).toBeUndefined();
    });

    it("takes the payout tx hash and final amount from the swap status once finished", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
        provider: "swapkit_hyperliquid",
        swapId: "withdraw-1",
        status: "finished",
        finalAmount: "0.0019",
        txHash: "0xpayout",
      });

      const response = await getTransactionStatus(
        { swapId: "withdraw-1" },
        { accounts: [makeAccount("from"), receiverWithEntry()] },
      );

      expect(response).toMatchObject({
        status: "finished",
        finalAmount: "190000",
        receivedAmount: "190000",
        operationHash: "0xpayout",
      });
    });

    it("keeps its details once anchored, until the payout operation is synced", async () => {
      const anchored = receiverWithEntry();
      anchored.swapHistory[0] = { ...anchored.swapHistory[0], operationId: "0xpayout" };
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
        provider: "swapkit_hyperliquid",
        swapId: "withdraw-1",
        status: "finished",
      });

      const response = await getTransactionStatus(
        { swapId: "withdraw-1" },
        { accounts: [makeAccount("from"), anchored] },
      );

      expect(response).toMatchObject({
        fromAccountId: "from",
        toAccountId: "to",
        sentAmount: "5000000",
        operationHash: "0xpayout",
      });
    });

    it("uses the final amount stored on the entry when the swap status has none", async () => {
      const finished = receiverWithEntry();
      finished.swapHistory[0] = {
        ...finished.swapHistory[0],
        status: "finished",
        operationId: "0xpayout",
        finalAmount: new BigNumber("0.0019"),
      };
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);

      const response = await getTransactionStatus(
        { swapId: "withdraw-1" },
        { accounts: [makeAccount("from"), finished] },
      );

      expect(response).toMatchObject({
        status: "finished",
        finalAmount: "190000",
        receivedAmount: "190000",
      });
    });

    it("ignores it when its HyperCore sender is gone", async () => {
      const response = await getTransactionStatus(
        { swapId: "withdraw-1" },
        { accounts: [receiverWithEntry()] },
      );

      expect(response).toEqual({ swapId: "withdraw-1", providerRequired: true });
    });
  });

  describe("a swap whose provider sends the transaction (1inch Fusion), before it is synced", () => {
    const senderWithEntry = (entry: Partial<SwapOperation> = {}): Account => ({
      ...makeAccount("from"),
      swapHistory: [
        {
          provider: "oneinchfusion",
          swapId: "fusion-1",
          status: "pending",
          receiverAccountId: "to",
          operationId: "from-0xsettlement-OUT",
          fromAmount: new BigNumber("20000000"),
          toAmount: new BigNumber("19900000"),
          ...entry,
        },
      ],
    });

    beforeEach(() => mockedGetCompleteSwapHistory.mockResolvedValueOnce([]));

    it("shows its details from the entry held by the sender", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
        provider: "oneinchfusion",
        swapId: "fusion-1",
        status: "pending",
      });

      const response = await getTransactionStatus(
        { swapId: "fusion-1" },
        { accounts: [senderWithEntry(), makeAccount("to")] },
      );

      expect(response).toMatchObject({
        provider: "oneinchfusion",
        status: "pending",
        fromAccountId: "from",
        toAccountId: "to",
        sentAmount: "20000000",
        receivedAmount: "19900000",
      });
    });

    it("takes the tx hash from the operation id, not the payout hash of the swap status", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
        provider: "oneinchfusion",
        swapId: "fusion-1",
        status: "finished",
        txHash: "0xpayout",
      });

      const response = await getTransactionStatus(
        { swapId: "fusion-1" },
        { accounts: [senderWithEntry(), makeAccount("to")] },
      );

      expect(response).toMatchObject({ status: "finished", operationHash: "0xsettlement" });
    });

    it("never looks up a token by account id for an entry saved with its receiving account id as token id", async () => {
      mockedFindTokenById.mockResolvedValue(undefined);
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);

      const response = await getTransactionStatus(
        { swapId: "fusion-1" },
        { accounts: [senderWithEntry({ tokenId: "to" }), makeAccount("to")] },
      );

      expect(response).toMatchObject({ toAccountId: "to", receivedAmount: "19900000" });
      expect(mockedFindTokenById).not.toHaveBeenCalled();
    });

    describe("when the entry holds the main account and the received token", () => {
      const usdc = {
        type: "TokenCurrency",
        id: "usdc-token",
        parentCurrencyId: "to-currency",
        units: [{ code: "USDC", magnitude: 6, name: "USDC" }],
      } as unknown as TokenCurrency;
      const usdcAccountId = encodeTokenAccountId("to", usdc);

      beforeEach(() => {
        mockedFindTokenById.mockResolvedValue(usdc);
        mockedFetchTransactionSwapStatus.mockResolvedValueOnce({
          provider: "oneinchfusion",
          swapId: "fusion-1",
          status: "finished",
          finalAmount: "19.95",
        });
      });

      it("receives on the token account", async () => {
        const tokenAccount = {
          type: "TokenAccount",
          id: usdcAccountId,
          parentId: "to",
          token: usdc,
          swapHistory: [],
          operations: [],
          pendingOperations: [],
        } as unknown as TokenAccount;
        const receiverWithToken = { ...makeAccount("to"), subAccounts: [tokenAccount] };

        const response = await getTransactionStatus(
          { swapId: "fusion-1" },
          { accounts: [senderWithEntry({ tokenId: "usdc-token" }), receiverWithToken] },
        );

        expect(response).toMatchObject({ toAccountId: usdcAccountId, finalAmount: "19950000" });
      });

      it("keeps the saved receiver when the token store fails", async () => {
        mockedFindTokenById.mockRejectedValueOnce(new Error("token store unavailable"));

        const response = await getTransactionStatus(
          { swapId: "fusion-1" },
          { accounts: [senderWithEntry({ tokenId: "usdc-token" }), makeAccount("to")] },
        );

        expect(response).toMatchObject({ status: "finished", toAccountId: "to" });
      });

      it("receives on the existing token account even when the token store fails", async () => {
        mockedFindTokenById.mockRejectedValueOnce(new Error("token store unavailable"));
        const tokenAccount = {
          type: "TokenAccount",
          id: usdcAccountId,
          parentId: "to",
          token: usdc,
          swapHistory: [],
          operations: [],
          pendingOperations: [],
        } as unknown as TokenAccount;

        const response = await getTransactionStatus(
          { swapId: "fusion-1" },
          {
            accounts: [
              senderWithEntry({ tokenId: "usdc-token" }),
              { ...makeAccount("to"), subAccounts: [tokenAccount] },
            ],
          },
        );

        expect(response).toMatchObject({ toAccountId: usdcAccountId, finalAmount: "19950000" });
      });

      it("receives on the token account even before it exists, as the swap history list does", async () => {
        const response = await getTransactionStatus(
          { swapId: "fusion-1" },
          { accounts: [senderWithEntry({ tokenId: "usdc-token" }), makeAccount("to")] },
        );

        expect(response).toMatchObject({ toAccountId: usdcAccountId, finalAmount: "19950000" });
      });
    });

    it.each([
      ["a sub-operation", "from-0xsettlement-OUT-i0"],
      [
        "a token account with a hyphen",
        "js:2:ethereum:0xa:+ethereum%2Ferc20%2Fwrapped-btc-0xsettlement-OUT",
      ],
    ])("takes the tx hash from the operation id of %s", async (_, operationId) => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);

      const response = await getTransactionStatus(
        { swapId: "fusion-1" },
        { accounts: [senderWithEntry({ operationId }), makeAccount("to")] },
      );

      expect(response.operationHash).toBe("0xsettlement");
    });

    it("returns the full tx hash when it contains hyphens", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);

      const response = await getTransactionStatus(
        { swapId: "fusion-1" },
        { accounts: [senderWithEntry({ operationId: "from-ab_cd-ef-OUT" }), makeAccount("to")] },
      );

      expect(response.operationHash).toBe("ab_cd-ef");
    });

    it("finds a valid entry after a duplicate swap id whose receiving account is gone", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);
      const staleHolder = {
        ...makeAccount("stale"),
        swapHistory: senderWithEntry({ receiverAccountId: "removed" }).swapHistory,
      };

      const response = await getTransactionStatus(
        { swapId: "fusion-1" },
        { accounts: [staleHolder, senderWithEntry(), makeAccount("to")] },
      );

      expect(response).toMatchObject({ fromAccountId: "from", toAccountId: "to" });
    });

    it("sends the saved transaction hash, never the account id, for providers that require it (LiFi)", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);

      await getTransactionStatus(
        { swapId: "fusion-1" },
        { accounts: [senderWithEntry({ provider: "lifi" }), makeAccount("to")] },
      );

      expect(mockedFetchTransactionSwapStatus).toHaveBeenCalledWith(
        {
          provider: "lifi",
          swapId: "fusion-1",
          transactionId: "0xsettlement",
          operationId: "0xsettlement",
        },
        expect.any(String),
      );
    });

    it("sends the full transaction hash when it contains hyphens", async () => {
      mockedFetchTransactionSwapStatus.mockResolvedValueOnce(undefined);

      await getTransactionStatus(
        { swapId: "fusion-1" },
        {
          accounts: [
            senderWithEntry({ provider: "lifi", operationId: "from-ab_cd-ef-OUT" }),
            makeAccount("to"),
          ],
        },
      );

      expect(mockedFetchTransactionSwapStatus).toHaveBeenCalledWith(
        {
          provider: "lifi",
          swapId: "fusion-1",
          transactionId: "ab_cd-ef",
          operationId: "ab_cd-ef",
        },
        expect.any(String),
      );
    });

    it("ignores the entry when its receiving account is gone", async () => {
      const response = await getTransactionStatus(
        { swapId: "fusion-1" },
        { accounts: [senderWithEntry()] },
      );

      expect(response).toEqual({ swapId: "fusion-1", providerRequired: true });
    });
  });
});
