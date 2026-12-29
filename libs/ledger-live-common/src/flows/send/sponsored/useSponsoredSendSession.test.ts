/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import type { Account, AccountLike, Operation, TokenAccount } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { buildGenericTransactionIntent } from "../../../bridge/generic-coin-framework/buildIntent";
import { getSponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import type { RentPayment } from "../../../bridge/generic-coin-framework/sponsored";
import type { Transaction } from "../../../generated/types";
import { TRX_FEE_ASSET } from "./fixtures/approvedOffer";
import { USDT_CONTRACT, USDT_RENT_PAYMENT as RENT_PAYMENT } from "./fixtures/usdt";
import type { SponsoredShortfall } from "./offerAffordability";
import {
  PENDING_RENT_EXPIRY_MARGIN_MS,
  markPendingRentDelivered,
  getPendingRent,
  recordPendingRent,
  resetPendingRentsForTests,
} from "./pendingRents";
import { SPONSORED_PHASE } from "./types";
import {
  useSponsoredSendOrchestration,
  type RentReservation,
} from "./useSponsoredSendOrchestration";
import { useSponsoredSendSession } from "./useSponsoredSendSession";

jest.mock("../../../bridge/generic-coin-framework/sponsored", () => ({
  getSponsoredCoinApi: jest.fn(),
}));
jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));
jest.mock("../../../bridge/generic-coin-framework/buildIntent", () => ({
  buildGenericTransactionIntent: jest.fn(),
}));
jest.mock("./useSponsoredSendOrchestration", () => ({
  useSponsoredSendOrchestration: jest.fn(),
}));

const mockLog = jest.mocked(log);
const mockGetSponsoredCoinApi = jest.mocked(getSponsoredCoinApi);
const mockBuildIntent = jest.mocked(buildGenericTransactionIntent);
const mockOrchestration = jest.mocked(useSponsoredSendOrchestration);

const usdtAccount = {
  type: "TokenAccount",
  id: "usdt-account",
  token: { contractAddress: USDT_CONTRACT, tokenType: "trc20" },
} as unknown as TokenAccount;

const tronAccount: Account = {
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  id: "tron-account",
  subAccounts: [usdtAccount],
};

const makeTransaction = (overrides: Record<string, unknown> = {}) =>
  ({
    family: "tron",
    recipient: "TRecipient",
    amount: new BigNumber(1_000_000),
    useAllAmount: false,
    subAccountId: usdtAccount.id,
    ...overrides,
  }) as unknown as Transaction;

const seam = {
  providerName: "Provider",
  reservationDedupKey: jest.fn().mockReturnValue("7.5"),
  isEnergyDelivered: jest.fn(),
  awaitEnergyDelivery: jest.fn(),
  checkEligibility: jest.fn(),
  paysFeeIn: jest.fn(),
};
const reset = jest.fn();

const BROADCAST = {
  paymentTxId: "txA",
  payerAddress: "TPayer",
  rentPayment: RENT_PAYMENT,
  orderId: "order-1",
  receiverAddress: "TReceiver",
  energyNeeded: 64_285n,
  paymentExpiresAt: Date.now() + 360_000,
};

const FOREIGN_FEE_ASSET = {
  rentPayment: { ...RENT_PAYMENT, asset: { ...RENT_PAYMENT.asset, assetReference: "TOther" } },
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => {
    resolve = res;
  });
  return { promise, resolve };
}

const setOrchestrationState = (state: Record<string, unknown>) =>
  mockOrchestration.mockReturnValue({ state, actions: { reset } } as never);

beforeEach(() => {
  jest.clearAllMocks();
  resetPendingRentsForTests();
  seam.isEnergyDelivered.mockResolvedValue(false);
  seam.awaitEnergyDelivery.mockReturnValue(new Promise<void>(() => {}));
  seam.checkEligibility.mockResolvedValue("allowed");
  seam.paysFeeIn.mockImplementation(
    (asset: { type: string; assetReference?: string }) => asset.assetReference === USDT_CONTRACT,
  );
  mockGetSponsoredCoinApi.mockResolvedValue(seam as never);
  mockBuildIntent.mockResolvedValue({ built: true } as never);
  mockOrchestration.mockReturnValue({ state: {}, actions: { reset } } as never);
});

const renderSession = (
  initial: { enabled?: boolean; transaction?: Transaction; account?: AccountLike } = {},
  reservePendingOperation = jest.fn(),
  releasePendingOperation = jest.fn(),
) =>
  renderHook(
    ({ enabled, transaction }) =>
      useSponsoredSendSession({
        enabled,
        account: initial.account ?? usdtAccount,
        parentAccount: tronAccount,
        transaction,
        reservePendingOperation,
        releasePendingOperation,
      }),
    {
      initialProps: {
        enabled: initial.enabled ?? true,
        transaction: initial.transaction ?? makeTransaction(),
      },
    },
  );

const lastOrchestrationParams = () => {
  const params = mockOrchestration.mock.calls.at(-1)?.[0];
  if (!params) throw new Error("no orchestration");
  return params;
};
const lastBroadcastCallback = () => {
  const { onRentPaymentBroadcast } = lastOrchestrationParams();
  if (!onRentPaymentBroadcast) throw new Error("no broadcast callback");
  return onRentPaymentBroadcast;
};

const RESERVATION: RentReservation = {
  paymentTxId: "txA",
  payerAddress: "TPayer",
  rentPayment: RENT_PAYMENT,
  networkFee: 268_000n,
  reservationSequence: "7.5",
};
const TRX_RESERVATION: RentReservation = {
  ...RESERVATION,
  rentPayment: { asset: TRX_FEE_ASSET, amount: 2_000_000n },
};

describe("useSponsoredSendSession", () => {
  it("loads nothing while sponsorship is off", () => {
    const { result } = renderSession({ enabled: false });

    expect(result.current.seam).toBeNull();
    expect(result.current.intent).toBeNull();
    expect(mockGetSponsoredCoinApi).not.toHaveBeenCalled();
  });

  it("resolves the main account's seam and builds the intent against the family", async () => {
    const transaction = makeTransaction();
    const { result } = renderSession({ transaction });

    await waitFor(() => expect(result.current.intent).toEqual({ built: true }));
    expect(result.current.mainAccount).toBe(tronAccount);
    expect(result.current.seam).toBe(seam);
    expect(mockGetSponsoredCoinApi).toHaveBeenCalledWith("tron", "local");
    expect(mockBuildIntent).toHaveBeenCalledWith("tron", "local", tronAccount, transaction);
    expect(mockOrchestration).toHaveBeenLastCalledWith(
      expect.objectContaining({
        network: "tron",
        kind: "local",
        intent: { built: true },
        mainAccountId: tronAccount.id,
      }),
    );
  });

  it("flags a failed build and leaves the intent null when the builder rejects", async () => {
    mockBuildIntent.mockRejectedValue(new Error("mid-edit"));
    const { result } = renderSession();

    await waitFor(() => expect(result.current.intentFailed).toBe(true));
    expect(result.current.intent).toBeNull();
    expect(result.current.intentPending).toBe(false);
  });

  it("marks the intent pending only while it is being rebuilt", async () => {
    const { result, rerender } = renderSession();
    await waitFor(() => expect(result.current.intent).toEqual({ built: true }));
    expect(result.current.intentPending).toBe(false);

    rerender({ enabled: true, transaction: makeTransaction({ recipient: "TOther" }) });
    expect(result.current.intentPending).toBe(true);

    await waitFor(() => expect(result.current.intent).toEqual({ built: true }));
    expect(result.current.intentPending).toBe(false);
  });

  it("has no pending intent once sponsorship turns off", async () => {
    const transaction = makeTransaction();
    const { result, rerender } = renderSession({ transaction });
    await waitFor(() => expect(result.current.intent).toEqual({ built: true }));

    rerender({ enabled: false, transaction });

    expect(result.current.intent).toBeNull();
    expect(result.current.intentPending).toBe(false);
  });

  it("keeps the intent when only the sponsored flag changes", async () => {
    const transaction = makeTransaction();
    const { result, rerender } = renderSession({ transaction });
    await waitFor(() => expect(result.current.intent).toEqual({ built: true }));

    rerender({ enabled: true, transaction: { ...transaction, sponsored: true } as Transaction });

    expect(result.current.intent).toEqual({ built: true });
    expect(mockBuildIntent).toHaveBeenCalledTimes(1);
  });

  it("rebuilds the intent when another field changes", async () => {
    const transaction = makeTransaction();
    const { result, rerender } = renderSession({ transaction });
    await waitFor(() => expect(result.current.intent).toEqual({ built: true }));

    rerender({ enabled: true, transaction: makeTransaction({ recipient: "TOther" }) });

    await waitFor(() => expect(mockBuildIntent).toHaveBeenCalledTimes(2));
  });

  it("has no seam when it fails to load", async () => {
    mockGetSponsoredCoinApi.mockRejectedValue(new Error("no module"));
    const { result } = renderSession();

    await waitFor(() => expect(mockGetSponsoredCoinApi).toHaveBeenCalled());
    expect(result.current.seam).toBeNull();
    expect(mockBuildIntent).not.toHaveBeenCalled();
  });

  describe("the rent's price check", () => {
    const pendingOut = (accountId: string, value: number) =>
      ({
        id: `${accountId}-pending`,
        type: "OUT",
        accountId,
        value: new BigNumber(value),
        fee: new BigNumber(0),
      }) as unknown as Operation;
    const NETWORK_FEES = { rentPayment: 268_000n, transfer: 132_000n };
    const usdtHolding = (spendable: number, pending: number) =>
      ({
        ...usdtAccount,
        spendableBalance: new BigNumber(spendable),
        pendingOperations: [pendingOut(usdtAccount.id, pending)],
      }) as TokenAccount;
    const tronHolding = (tokenAccount: TokenAccount, spendable: number, pending: number) =>
      ({
        ...tronAccount,
        spendableBalance: new BigNumber(spendable),
        pendingOperations: [pendingOut(tronAccount.id, pending)],
        subAccounts: [tokenAccount],
      }) as Account;
    const checkRent = (rent: RentPayment, token: TokenAccount, main: Account) => {
      renderHook(() =>
        useSponsoredSendSession({
          enabled: true,
          account: token,
          parentAccount: main,
          transaction: makeTransaction(),
          reservePendingOperation: jest.fn(),
          releasePendingOperation: jest.fn(),
        }),
      );
      return lastOrchestrationParams().getRentShortfall(rent, NETWORK_FEES);
    };

    it.each<[string, bigint, SponsoredShortfall | null]>([
      ["fits next to a pending send", 2_000_000n, null],
      ["fits the chain's balance but not next to a pending send", 2_100_000n, "native"],
    ])("reads the TRX balance when the price %s", (_label, amount, expected) => {
      const token = usdtHolding(10_000_000, 0);

      expect(
        checkRent({ asset: TRX_FEE_ASSET, amount }, token, tronHolding(token, 3_000_000, 600_000)),
      ).toBe(expected);
    });

    it.each<[string, bigint, SponsoredShortfall | null]>([
      ["fits next to the amount and a pending send", 3_200_000n, null],
      ["is one unit above what they leave", 3_200_001n, "feeToken"],
    ])("reads the USDT balance when the price %s", (_label, amount, expected) => {
      const token = usdtHolding(5_000_000, 800_000);

      expect(checkRent({ ...RENT_PAYMENT, amount }, token, tronHolding(token, 1_000_000, 0))).toBe(
        expected,
      );
    });

    it.each([
      ["fits next to a pending send", 4_200_000n, true],
      ["is one unit above what a pending send leaves", 4_200_001n, false],
    ])("covers the sent USDT when the amount %s", (_label, amount, expected) => {
      const { rerender } = renderHook(
        ({ token }) =>
          useSponsoredSendSession({
            enabled: true,
            account: token,
            parentAccount: tronHolding(token, 3_000_000, 0),
            transaction: makeTransaction(),
            reservePendingOperation: jest.fn(),
            releasePendingOperation: jest.fn(),
          }),
        { initialProps: { token: usdtHolding(9_000_000, 0) } },
      );
      const { isAmountCovered } = lastOrchestrationParams();

      rerender({ token: usdtHolding(5_000_000, 800_000) });

      expect(isAmountCovered(amount)).toBe(expected);
    });

    it("refuses a rent it can't check", () => {
      renderHook(() =>
        useSponsoredSendSession({
          enabled: true,
          account: usdtAccount,
          parentAccount: tronAccount,
          transaction: null,
          reservePendingOperation: jest.fn(),
          releasePendingOperation: jest.fn(),
        }),
      );

      expect(() => lastOrchestrationParams().getRentShortfall(RENT_PAYMENT, NETWORK_FEES)).toThrow(
        "unavailable",
      );
    });
  });

  describe("the rent reservation", () => {
    it.each([
      ["USDT", RESERVATION, usdtAccount.id, "3200000", "0"],
      ["TRX", TRX_RESERVATION, tronAccount.id, "2000000", "268000"],
    ])(
      "files a rent paid in %s as a pending OUT on the account that pays it",
      async (_, reservation, accountId, value, fee) => {
        const reservePendingOperation = jest.fn();
        renderSession({}, reservePendingOperation);

        act(() => lastOrchestrationParams().reserveRentPayment(reservation));

        expect(reservePendingOperation).toHaveBeenCalledTimes(1);
        const [mainAccountId, op] = reservePendingOperation.mock.calls[0];
        expect(mainAccountId).toBe(tronAccount.id);
        expect(op).toMatchObject({ type: "OUT", hash: "txA", accountId });
        expect(op.value.toString()).toBe(value);
        expect(op.fee.toString()).toBe(fee);
        expect(op.transactionSequenceNumber.toString()).toBe("7.5");
      },
    );

    it.each([
      ["the account doesn't hold the fee asset", FOREIGN_FEE_ASSET],
      ["the rent has no amount", { rentPayment: { ...RENT_PAYMENT, amount: 0n } }],
    ])("throws and files nothing when %s", (_label, overrides) => {
      const reservePendingOperation = jest.fn();
      renderSession({}, reservePendingOperation);

      expect(() =>
        lastOrchestrationParams().reserveRentPayment({ ...RESERVATION, ...overrides }),
      ).toThrow("couldn't be reserved");
      expect(reservePendingOperation).not.toHaveBeenCalled();
    });

    it("is released when the provider reports the payment failed, even once Send is closed", () => {
      const reservePendingOperation = jest.fn();
      const releasePendingOperation = jest.fn();
      const { unmount } = renderSession({}, reservePendingOperation, releasePendingOperation);
      const { reserveRentPayment } = lastOrchestrationParams();
      const onRentPaymentBroadcast = lastBroadcastCallback();
      act(() => reserveRentPayment(RESERVATION));

      unmount();
      onRentPaymentBroadcast({ ...BROADCAST, reportedFailed: true });

      const [, op] = reservePendingOperation.mock.calls[0];
      expect(releasePendingOperation).toHaveBeenCalledTimes(1);
      expect(releasePendingOperation).toHaveBeenCalledWith(tronAccount.id, op.id);
    });

    it("stays for a payment that may have landed", () => {
      const releasePendingOperation = jest.fn();
      renderSession({}, jest.fn(), releasePendingOperation);
      act(() => lastOrchestrationParams().reserveRentPayment(RESERVATION));

      act(() => lastBroadcastCallback()(BROADCAST));

      expect(releasePendingOperation).not.toHaveBeenCalled();
    });
  });

  describe("the pending rent", () => {
    it("remembers the paid rent for a reopened Send", async () => {
      const { result } = renderSession();
      await waitFor(() => expect(result.current.seam).toBe(seam));

      act(() => lastBroadcastCallback()(BROADCAST));

      expect(getPendingRent(tronAccount.id)).toMatchObject({
        mainAccountId: tronAccount.id,
        orderId: "order-1",
        payerAddress: "TPayer",
        paymentTxId: "txA",
        receiverAddress: "TReceiver",
        energyNeeded: 64_285n,
      });
    });

    it("should remember a payment the provider reported failed", async () => {
      const { result } = renderSession();
      await waitFor(() => expect(result.current.seam).toBe(seam));

      act(() => lastBroadcastCallback()({ ...BROADCAST, reportedFailed: true }));

      expect(getPendingRent(tronAccount.id)?.paymentTxId).toBe("txA");
    });

    it("remembers a payment once, so a repeat can't revive a cleared rent", async () => {
      const { result } = renderSession();
      await waitFor(() => expect(result.current.seam).toBe(seam));

      act(() => lastBroadcastCallback()(BROADCAST));
      markPendingRentDelivered(tronAccount.id);
      act(() => lastBroadcastCallback()(BROADCAST));

      expect(getPendingRent(tronAccount.id)).toBeNull();
    });

    it.each([
      ["no payment id", { paymentTxId: undefined }],
      ["no receiver", { receiverAddress: null }],
      ["no energy amount", { energyNeeded: null }],
    ])("remembers nothing for %s", async (_label, overrides) => {
      const { result } = renderSession();
      await waitFor(() => expect(result.current.seam).toBe(seam));

      act(() => lastBroadcastCallback()({ ...BROADCAST, ...overrides }));

      expect(getPendingRent(tronAccount.id)).toBeNull();
    });

    it("remembers the rent before releasing its lock, so a release that throws can't skip it", () => {
      const releasePendingOperation = jest.fn(() => {
        throw new Error("store down");
      });
      renderSession({}, jest.fn(), releasePendingOperation);
      act(() => lastOrchestrationParams().reserveRentPayment(RESERVATION));

      expect(() => lastBroadcastCallback()({ ...BROADCAST, reportedFailed: true })).toThrow(
        "store down",
      );

      expect(getPendingRent(tronAccount.id)?.paymentTxId).toBe("txA");
    });

    it("forgets the rent once its transfer is released", async () => {
      const { result, rerender } = renderSession();
      await waitFor(() => expect(result.current.seam).toBe(seam));
      act(() => lastBroadcastCallback()(BROADCAST));

      setOrchestrationState({ phase: SPONSORED_PHASE.TRANSFER, paymentTxId: "txOther" });
      rerender({ enabled: true, transaction: makeTransaction() });
      expect(getPendingRent(tronAccount.id)).not.toBeNull();

      setOrchestrationState({ phase: SPONSORED_PHASE.TRANSFER, paymentTxId: "txA" });
      rerender({ enabled: true, transaction: makeTransaction() });
      expect(getPendingRent(tronAccount.id)).toBeNull();
    });

    it("holds the offer when an edit sends a paid flow back to IDLE", async () => {
      const transaction = makeTransaction();
      setOrchestrationState({ phase: SPONSORED_PHASE.POLLING, paymentTxId: "txA" });
      const { result, rerender } = renderSession({ transaction });
      await waitFor(() => expect(result.current.seam).toBe(seam));

      act(() => lastBroadcastCallback()(BROADCAST));
      expect(result.current.rentArriving).toBe(false);

      setOrchestrationState({ phase: SPONSORED_PHASE.IDLE, paymentTxId: null });
      rerender({ enabled: true, transaction });

      await waitFor(() => expect(result.current.rentArriving).toBe(true));
      expect(result.current.rentDeliveredAt).toBeNull();
    });

    it("holds the offer when the broadcast lands after a reset already returned to IDLE", async () => {
      setOrchestrationState({ phase: SPONSORED_PHASE.IDLE, paymentTxId: null });
      const { result } = renderSession();
      await waitFor(() => expect(result.current.seam).toBe(seam));
      expect(result.current.rentArriving).toBe(false);

      act(() => lastBroadcastCallback()(BROADCAST));

      await waitFor(() => expect(result.current.rentArriving).toBe(true));
    });

    describe("a payment the provider reported failed", () => {
      const FAILED = {
        phase: SPONSORED_PHASE.FAILED,
        order: { orderId: "order-1", paymentExpiresAt: BROADCAST.paymentExpiresAt },
        paymentTxId: "txA",
        payerAddress: "TPayer",
        receiverAddress: "TReceiver",
        energyNeeded: 64_285n,
        retryLockedUntil: BROADCAST.paymentExpiresAt + 30_000,
      };

      it("is remembered, and holds the offer once the flow returns to IDLE", async () => {
        const reservePendingOperation = jest.fn();
        setOrchestrationState(FAILED);
        const { result, rerender } = renderSession({}, reservePendingOperation);
        await waitFor(() => expect(result.current.seam).toBe(seam));

        expect(getPendingRent(tronAccount.id)).toEqual({
          mainAccountId: tronAccount.id,
          orderId: "order-1",
          payerAddress: "TPayer",
          paymentTxId: "txA",
          receiverAddress: "TReceiver",
          energyNeeded: 64_285n,
          expiresAt: BROADCAST.paymentExpiresAt + PENDING_RENT_EXPIRY_MARGIN_MS,
        });
        expect(reservePendingOperation).not.toHaveBeenCalled();
        expect(result.current.rentArriving).toBe(false);

        setOrchestrationState({ phase: SPONSORED_PHASE.IDLE, paymentTxId: null });
        rerender({ enabled: true, transaction: makeTransaction() });

        await waitFor(() => expect(result.current.rentArriving).toBe(true));
      });

      it.each([
        ["no retry lock", { retryLockedUntil: null }],
        ["a phase other than FAILED", { phase: SPONSORED_PHASE.POLLING }],
        ["no order", { order: null }],
        ["no payment id", { paymentTxId: null }],
        ["no payer", { payerAddress: null }],
        ["no receiver", { receiverAddress: null }],
        ["no energy amount", { energyNeeded: null }],
      ])("is not remembered with %s", async (_label, overrides) => {
        setOrchestrationState({ ...FAILED, ...overrides });
        const { result } = renderSession();
        await waitFor(() => expect(result.current.seam).toBe(seam));

        expect(getPendingRent(tronAccount.id)).toBeNull();
      });

      it("shares its dedupe with the broadcast, so it can't revive a cleared rent", async () => {
        const { result, rerender } = renderSession();
        await waitFor(() => expect(result.current.seam).toBe(seam));
        act(() => lastBroadcastCallback()(BROADCAST));
        markPendingRentDelivered(tronAccount.id);

        setOrchestrationState(FAILED);
        rerender({ enabled: true, transaction: makeTransaction() });

        expect(getPendingRent(tronAccount.id)).toBeNull();
      });
    });

    it("surfaces a rent still pending when Send reopens, and when its energy lands", async () => {
      const { orderId, payerAddress, paymentTxId, receiverAddress, energyNeeded } = BROADCAST;
      recordPendingRent(
        {
          mainAccountId: tronAccount.id,
          orderId,
          payerAddress,
          paymentTxId,
          receiverAddress,
          energyNeeded,
        },
        BROADCAST.paymentExpiresAt,
      );
      setOrchestrationState({ phase: SPONSORED_PHASE.IDLE, paymentTxId: null });
      const delivery = deferred<void>();
      seam.awaitEnergyDelivery.mockReturnValue(delivery.promise);
      const { result } = renderSession();

      await waitFor(() => expect(seam.awaitEnergyDelivery).toHaveBeenCalled());
      expect(result.current.rentArriving).toBe(true);
      expect(result.current.rentDeliveredAt).toBeNull();

      act(() => delivery.resolve());

      await waitFor(() => expect(result.current.rentArriving).toBe(false));
      expect(result.current.rentDeliveredAt).toEqual(expect.any(Number));
    });
  });

  describe("the reset on a new send", () => {
    it("resets when the amount changes", async () => {
      const { result, rerender } = renderSession();
      await waitFor(() => expect(result.current.seam).toBe(seam));

      rerender({ enabled: true, transaction: makeTransaction({ amount: new BigNumber(2) }) });
      await waitFor(() => expect(result.current.intent).not.toBeNull());

      expect(reset).toHaveBeenCalledTimes(1);
    });

    it("ignores the sponsored flag and a max send's re-derived amount", async () => {
      const { result, rerender } = renderSession({
        transaction: makeTransaction({ useAllAmount: true }),
      });
      await waitFor(() => expect(result.current.seam).toBe(seam));

      rerender({
        enabled: true,
        transaction: makeTransaction({
          useAllAmount: true,
          amount: new BigNumber(42),
          sponsored: true,
        }),
      });
      await waitFor(() => expect(result.current.intent).not.toBeNull());

      expect(reset).not.toHaveBeenCalled();
    });
  });

  describe("the eligibility check", () => {
    it("is pending until the check answers, and does not call it without a seam", async () => {
      const check = deferred<"allowed" | "blocked">();
      seam.checkEligibility.mockReturnValue(check.promise);
      const { result } = renderSession();

      expect(result.current.eligibility).toBe("pending");
      await waitFor(() => expect(seam.checkEligibility).toHaveBeenCalledTimes(1));
      expect(result.current.eligibility).toBe("pending");

      await act(async () => check.resolve("allowed"));
      expect(result.current.eligibility).toBe("allowed");
    });

    it("stays pending and makes no call while sponsorship is off", () => {
      const { result } = renderSession({ enabled: false });

      expect(result.current.eligibility).toBe("pending");
      expect(seam.checkEligibility).not.toHaveBeenCalled();
    });

    it("is allowed when Tronify allows", async () => {
      const { result } = renderSession();

      await waitFor(() => expect(result.current.eligibility).toBe("allowed"));
    });

    it("is blocked when Tronify blocks", async () => {
      seam.checkEligibility.mockResolvedValue("blocked");
      const { result } = renderSession();

      await waitFor(() => expect(result.current.eligibility).toBe("blocked"));
    });

    it.each([
      ["errors", new Error("500")],
      [
        "times out",
        Object.assign(new Error("timeout of 5000ms exceeded"), { code: "ECONNABORTED" }),
      ],
    ])("fails closed and logs when the check %s", async (_name, failure) => {
      seam.checkEligibility.mockRejectedValue(failure);
      const { result } = renderSession();

      await waitFor(() => expect(result.current.eligibility).toBe("blocked"));
      expect(mockLog).toHaveBeenCalledWith(
        "sponsored-send",
        "sponsored eligibility check failed",
        expect.objectContaining({ network: "tron", errorName: "Error" }),
      );
    });

    it("logs no detail of a refusal that names the user's country", async () => {
      class LedgerAPI4xx extends Error {
        name = "LedgerAPI4xx";
        status = 403;
        msg = "Country FR";
      }
      seam.checkEligibility.mockRejectedValue(new LedgerAPI4xx("Country FR"));
      const { result } = renderSession();

      await waitFor(() => expect(result.current.eligibility).toBe("blocked"));
      expect(mockLog).toHaveBeenCalledWith("sponsored-send", "sponsored eligibility check failed", {
        network: "tron",
        provider: "Provider",
        errorName: "LedgerAPI4xx",
        status: 403,
      });
      expect(JSON.stringify(mockLog.mock.calls)).not.toContain("Country FR");
    });

    it("logs the rule and resCode of a coin-tron refusal", async () => {
      const refusal = Object.assign(new Error("Country FR"), {
        name: "TronifyRefused",
        rule: "geo",
        resCode: 403,
      });
      seam.checkEligibility.mockRejectedValueOnce(refusal);
      const { result } = renderSession();
      await waitFor(() => expect(result.current.eligibility).toBe("blocked"));

      expect(mockLog).toHaveBeenCalledWith("sponsored-send", "sponsored eligibility check failed", {
        network: "tron",
        provider: "Provider",
        errorName: "TronifyRefused",
        rule: "geo",
        resCode: 403,
      });
      expect(JSON.stringify(mockLog.mock.calls)).not.toContain("Country FR");
    });

    it("logs no rule or resCode that is not a string or a number", async () => {
      seam.checkEligibility.mockRejectedValueOnce(
        Object.assign(new Error("x"), { rule: { text: "Country FR" }, resCode: ["Country FR"] }),
      );
      const { result } = renderSession();
      await waitFor(() => expect(result.current.eligibility).toBe("blocked"));

      expect(mockLog).toHaveBeenCalledWith("sponsored-send", "sponsored eligibility check failed", {
        network: "tron",
        provider: "Provider",
        errorName: "Error",
      });
    });

    it("fails closed on an answer that is neither allowed nor blocked", async () => {
      seam.checkEligibility.mockResolvedValue(undefined);
      const { result } = renderSession();

      await waitFor(() => expect(result.current.eligibility).toBe("blocked"));
    });

    it("checks once per session: editing the recipient or the amount asks nothing new", async () => {
      const { result, rerender } = renderSession();
      await waitFor(() => expect(result.current.eligibility).toBe("allowed"));

      rerender({ enabled: true, transaction: makeTransaction({ recipient: "TOther" }) });
      rerender({ enabled: true, transaction: makeTransaction({ amount: new BigNumber(7) }) });
      await waitFor(() => expect(mockBuildIntent).toHaveBeenCalledTimes(3));

      expect(seam.checkEligibility).toHaveBeenCalledTimes(1);
      expect(result.current.eligibility).toBe("allowed");
    });

    it("asks again for a re-created seam, and the older answer cannot win", async () => {
      const first = deferred<"allowed" | "blocked">();
      const seamA = { ...seam, checkEligibility: jest.fn().mockReturnValue(first.promise) };
      const seamB = { ...seam, checkEligibility: jest.fn().mockResolvedValue("blocked") };
      mockGetSponsoredCoinApi.mockResolvedValueOnce(seamA as never);
      const { result, rerender } = renderSession();
      await waitFor(() => expect(seamA.checkEligibility).toHaveBeenCalledTimes(1));

      rerender({ enabled: false, transaction: makeTransaction() });
      mockGetSponsoredCoinApi.mockResolvedValueOnce(seamB as never);
      rerender({ enabled: true, transaction: makeTransaction() });
      await waitFor(() => expect(result.current.eligibility).toBe("blocked"));
      await act(async () => first.resolve("allowed"));

      expect(seamB.checkEligibility).toHaveBeenCalledTimes(1);
      expect(result.current.eligibility).toBe("blocked");
    });

    it("drops a late answer once the session is gone", async () => {
      const check = deferred<"allowed" | "blocked">();
      seam.checkEligibility.mockReturnValue(check.promise);
      const { result, rerender } = renderSession();
      await waitFor(() => expect(seam.checkEligibility).toHaveBeenCalledTimes(1));

      rerender({ enabled: false, transaction: makeTransaction() });
      await act(async () => check.resolve("allowed"));

      expect(result.current.eligibility).toBe("pending");
    });

    describe("an asset the provider does not take as payment", () => {
      const trc20Other = {
        type: "TokenAccount",
        id: "other-trc20",
        token: { contractAddress: "TOther", tokenType: "trc20" },
      } as unknown as TokenAccount;
      const trc10 = {
        type: "TokenAccount",
        id: "trc10",
        token: { contractAddress: "TIssuer", tokenType: "trc10" },
      } as unknown as TokenAccount;

      it.each([
        ["TRX", tronAccount],
        ["another TRC20", trc20Other],
        ["a TRC10", trc10],
      ])("is not applicable for %s, with no call to the provider", async (_name, account) => {
        const { result } = renderSession({ account });

        await waitFor(() => expect(result.current.seam).not.toBeNull());
        await waitFor(() => expect(result.current.eligibility).toBe("notApplicable"));
        expect(seam.checkEligibility).not.toHaveBeenCalled();
      });

      it("asks the seam about the selected asset", async () => {
        renderSession({ account: trc20Other });

        await waitFor(() =>
          expect(seam.paysFeeIn).toHaveBeenCalledWith({ type: "trc20", assetReference: "TOther" }),
        );
      });

      it("is never pending on a send that does not pay the fee, even in the render that loads the seam", async () => {
        const seen: { seam: unknown; eligibility: string }[] = [];
        const { result } = renderHook(() => {
          const session = useSponsoredSendSession({
            enabled: true,
            account: tronAccount,
            parentAccount: tronAccount,
            transaction: makeTransaction(),
            reservePendingOperation: jest.fn(),
            releasePendingOperation: jest.fn(),
          });
          seen.push({ seam: session.seam, eligibility: session.eligibility });
          return session;
        });
        await waitFor(() => expect(result.current.eligibility).toBe("notApplicable"));

        expect(seen.filter(frame => frame.seam && frame.eligibility === "pending")).toEqual([]);
      });

      describe("the verdict belongs to the seam, not to the asset", () => {
        const renderSwitching = () =>
          renderHook(
            ({ account }: { account: AccountLike }) =>
              useSponsoredSendSession({
                enabled: true,
                account,
                parentAccount: tronAccount,
                transaction: makeTransaction(),
                reservePendingOperation: jest.fn(),
                releasePendingOperation: jest.fn(),
              }),
            { initialProps: { account: usdtAccount as AccountLike } },
          );

        it("asks once across USDT, TRX and USDT again", async () => {
          const { result, rerender } = renderSwitching();
          await waitFor(() => expect(result.current.eligibility).toBe("allowed"));

          rerender({ account: tronAccount });
          expect(result.current.eligibility).toBe("notApplicable");
          rerender({ account: usdtAccount });

          expect(result.current.eligibility).toBe("allowed");
          expect(seam.checkEligibility).toHaveBeenCalledTimes(1);
        });

        it("keeps a blocked verdict after switching away and back", async () => {
          seam.checkEligibility.mockResolvedValue("blocked");
          const { result, rerender } = renderSwitching();
          await waitFor(() => expect(result.current.eligibility).toBe("blocked"));

          rerender({ account: tronAccount });
          rerender({ account: usdtAccount });

          expect(result.current.eligibility).toBe("blocked");
          expect(seam.checkEligibility).toHaveBeenCalledTimes(1);
        });

        it("keeps an answer that lands while another asset is selected", async () => {
          const check = deferred<"allowed" | "blocked">();
          seam.checkEligibility.mockReturnValue(check.promise);
          const { result, rerender } = renderSwitching();
          await waitFor(() => expect(seam.checkEligibility).toHaveBeenCalledTimes(1));

          rerender({ account: tronAccount });
          await act(async () => check.resolve("blocked"));
          expect(result.current.eligibility).toBe("notApplicable");
          rerender({ account: usdtAccount });

          expect(result.current.eligibility).toBe("blocked");
          expect(seam.checkEligibility).toHaveBeenCalledTimes(1);
        });
      });

      it("asks once the user switches to USDT, and not before", async () => {
        const { result, rerender } = renderHook(
          ({ account }: { account: AccountLike }) =>
            useSponsoredSendSession({
              enabled: true,
              account,
              parentAccount: tronAccount,
              transaction: makeTransaction(),
              reservePendingOperation: jest.fn(),
              releasePendingOperation: jest.fn(),
            }),
          { initialProps: { account: tronAccount as AccountLike } },
        );
        await waitFor(() => expect(result.current.eligibility).toBe("notApplicable"));
        expect(seam.checkEligibility).not.toHaveBeenCalled();

        rerender({ account: usdtAccount });
        await waitFor(() => expect(result.current.eligibility).toBe("allowed"));
        expect(seam.checkEligibility).toHaveBeenCalledTimes(1);
      });
    });
  });
});
