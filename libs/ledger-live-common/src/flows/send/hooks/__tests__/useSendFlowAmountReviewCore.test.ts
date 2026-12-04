/**
 * @jest-environment jsdom
 */
/* eslint-disable @typescript-eslint/consistent-type-assertions */
import BigNumber from "bignumber.js";
import { renderHook } from "@testing-library/react";
import { useSendFlowAmountReviewCore } from "../useSendFlowAmountReviewCore";
import type { Transaction, TransactionStatus } from "../../../../coin-modules/transaction-types";
import type { AccountLike } from "@ledgerhq/types-live";

const mockCurrency = { id: "bitcoin", ticker: "BTC", type: "CryptoCurrency" as const };

const mockIsCurrencyAvailable = jest.fn((_currencyId: string, _mode: string) => true);

jest.mock("../../../../bridge/impl");
jest.mock("../../../../platform/providers/RampCatalogProvider/useRampCatalog", () => ({
  useRampCatalog: () => ({
    isCurrencyAvailable: mockIsCurrencyAvailable,
    getSupportedCryptoCurrencyIds: () => null,
  }),
}));
jest.mock("@ledgerhq/ledger-wallet-framework/account/helpers", () => ({
  getMainAccount: jest.fn((acc: AccountLike) => acc),
  getAccountCurrency: jest.fn(() => mockCurrency),
}));

const createAccount = (): AccountLike =>
  ({
    type: "Account",
    id: "bitcoin-account",
    name: "Bitcoin",
    currency: mockCurrency,
    balance: new BigNumber(1000),
    spendableBalance: new BigNumber(900),
    blockHeight: 800000,
    lastSyncDate: new Date(),
  }) as unknown as AccountLike;

const createTokenAccount = (): AccountLike =>
  ({
    type: "TokenAccount",
    id: "token-account",
    balance: new BigNumber(10),
    spendableBalance: new BigNumber(10),
  }) as unknown as AccountLike;

const createTransaction = (overrides?: Partial<Transaction>): Transaction =>
  ({
    family: "bitcoin",
    amount: new BigNumber(100),
    recipient: "0xrecipient",
    useAllAmount: false,
    ...overrides,
  }) as unknown as Transaction;

const createStatus = (
  overrides?: Partial<{ errors: Record<string, Error>; estimatedFees: BigNumber }>,
): TransactionStatus =>
  ({
    errors: overrides?.errors ?? {},
    warnings: {},
    estimatedFees: overrides?.estimatedFees ?? new BigNumber(10),
    amount: new BigNumber(0),
    totalSpent: new BigNumber(0),
    txInputs: [],
  }) as TransactionStatus;

const mockLabels = {
  reviewCta: "Review",
  getCtaLabel: (currency: string) => `Get ${currency}`,
};

describe("useSendFlowAmountReviewCore", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsCurrencyAvailable.mockReturnValue(true);
    const getAccountBridge = jest.requireMock("../../../../bridge/impl").getAccountBridge;
    getAccountBridge.mockResolvedValue({
      updateTransaction: (tx: Transaction, patch: Partial<Transaction>) => ({
        ...tx,
        ...patch,
      }),
    });
  });

  it("returns mainAccount and accountCurrency", () => {
    const account = createAccount();
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account,
        parentAccount: null,
        transaction: createTransaction(),
        status: createStatus(),
        bridgePending: false,
        transactionActions: {
          updateTransaction: jest.fn((fn: (tx: Transaction) => Transaction) =>
            fn(createTransaction()),
          ),
        } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.mainAccount).toBe(account);
    expect(result.current.accountCurrency).toBeDefined();
  });

  it("calls updateTransaction when updateTransactionWithPatch is invoked", async () => {
    const account = createAccount();
    const transaction = createTransaction();
    const updateTransaction = jest.fn((fn: (tx: Transaction) => Transaction) => fn(transaction));
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account,
        parentAccount: null,
        transaction,
        status: createStatus(),
        bridgePending: false,
        transactionActions: { updateTransaction } as never,
        labels: mockLabels,
      }),
    );

    await result.current.updateTransactionWithPatch({ amount: new BigNumber(200) });
    expect(updateTransaction).toHaveBeenCalledTimes(1);
    const updater = updateTransaction.mock.calls[0][0];
    const nextTx = updater(transaction);
    expect(nextTx).toMatchObject({ amount: new BigNumber(200) });
  });

  it("computes maxAvailable from spendable minus estimatedFees", () => {
    const account = createAccount();
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account,
        parentAccount: null,
        transaction: createTransaction(),
        status: createStatus({ estimatedFees: new BigNumber(50) }),
        bridgePending: false,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.maxAvailable.toNumber()).toBe(850);
  });

  it("sets hasInsufficientFundsError when status has NotEnoughBalance amount error", () => {
    const account = createAccount();
    const status = createStatus();
    (status as { errors?: Record<string, Error> }).errors = {
      amount: { name: "NotEnoughBalance" } as Error,
    };
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account,
        parentAccount: null,
        transaction: createTransaction(),
        status,
        bridgePending: false,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.hasInsufficientFundsError).toBe(true);
    expect(result.current.showGetFundsCta).toBe(true);
    expect(result.current.reviewLabel).toBe("Get BTC");
    expect(result.current.reviewShowIcon).toBe(false);
    expect(result.current.reviewDisabled).toBe(false);
    expect(mockIsCurrencyAvailable).toHaveBeenCalledWith("bitcoin", "onRamp");
  });

  it("keeps a disabled Review CTA on insufficient funds when Buy is unavailable for the currency", () => {
    mockIsCurrencyAvailable.mockReturnValue(false);
    const status = createStatus();
    (status as { errors?: Record<string, Error> }).errors = {
      amount: { name: "NotEnoughBalance" } as Error,
    };
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account: createAccount(),
        parentAccount: null,
        transaction: createTransaction(),
        status,
        bridgePending: false,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(mockIsCurrencyAvailable).toHaveBeenCalledWith("bitcoin", "onRamp");
    expect(result.current.hasInsufficientFundsError).toBe(true);
    expect(result.current.showGetFundsCta).toBe(false);
    expect(result.current.reviewLabel).toBe("Review");
    expect(result.current.reviewShowIcon).toBe(true);
    expect(result.current.reviewDisabled).toBe(true);
  });

  it("keeps a disabled Review CTA when a token account lacks the token itself", () => {
    const status = createStatus({ errors: { amount: { name: "NotEnoughBalance" } as Error } });
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account: createTokenAccount(),
        parentAccount: null,
        transaction: createTransaction(),
        status,
        bridgePending: false,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.hasInsufficientFundsError).toBe(true);
    expect(result.current.showGetFundsCta).toBe(false);
    expect(result.current.reviewLabel).toBe("Review");
    expect(result.current.reviewDisabled).toBe(true);
  });

  it("keeps a disabled Review CTA when the token's transfer fee takes it over the balance", () => {
    const status = {
      ...createStatus({ errors: { amount: { name: "NotEnoughBalance" } as Error } }),
      totalSpent: new BigNumber(11),
    };
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account: createTokenAccount(),
        parentAccount: null,
        transaction: createTransaction({ amount: new BigNumber(10) }),
        status,
        bridgePending: false,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.showGetFundsCta).toBe(false);
    expect(result.current.reviewDisabled).toBe(true);
  });

  it("offers Get funds when a token account holds the amount, so its parent's coin is short", () => {
    const status = createStatus({ errors: { amount: { name: "NotEnoughBalance" } as Error } });
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account: createTokenAccount(),
        parentAccount: null,
        transaction: createTransaction({ amount: new BigNumber(5) }),
        status,
        bridgePending: false,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.showGetFundsCta).toBe(true);
    expect(result.current.reviewLabel).toBe("Get BTC");
  });

  it("sets reviewLabel to reviewCta when no insufficient funds error", () => {
    const account = createAccount();
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account,
        parentAccount: null,
        transaction: createTransaction(),
        status: createStatus(),
        bridgePending: false,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.hasInsufficientFundsError).toBe(false);
    expect(result.current.showGetFundsCta).toBe(false);
    expect(result.current.reviewLabel).toBe("Review");
    expect(result.current.reviewShowIcon).toBe(true);
  });

  it("sets reviewDisabled when there are errors and no amount", () => {
    const account = createAccount();
    const status = createStatus();
    (status as { errors?: Record<string, Error> }).errors = {
      recipient: new Error("Invalid"),
    };
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account,
        parentAccount: null,
        transaction: createTransaction({ amount: new BigNumber(0), recipient: "" }),
        status,
        bridgePending: false,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.hasAmount).toBe(false);
    expect(result.current.reviewDisabled).toBe(true);
  });

  it("sets hasRawAmount and shouldPrepare from transaction", () => {
    const account = createAccount();
    const transaction = createTransaction({
      amount: new BigNumber(50),
      recipient: "0xrec",
    });
    const { result } = renderHook(() =>
      useSendFlowAmountReviewCore({
        account,
        parentAccount: null,
        transaction,
        status: createStatus(),
        bridgePending: true,
        transactionActions: { updateTransaction: jest.fn() } as never,
        labels: mockLabels,
      }),
    );

    expect(result.current.hasRawAmount).toBe(true);
    expect(result.current.shouldPrepare).toBe(true);
    expect(result.current.amountComputationPending).toBe(true);
  });
});
