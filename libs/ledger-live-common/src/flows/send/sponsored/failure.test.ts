import BigNumber from "bignumber.js";
import type { Account, TokenAccount } from "@ledgerhq/types-live";
import type {
  RentOrderRejection,
  SponsoredTransferBlock,
} from "../../../bridge/generic-coin-framework/sponsored";
import type { SignedTransfer } from "../../../bridge/generic-coin-framework/sponsoredRents";
import type { Transaction } from "../../../generated/types";
import {
  SPONSORED_FAILURE_MESSAGE,
  SPONSORED_RETRY,
  formatSponsoredOfferedFee,
  getRefusedOrderShortfall,
  getSponsoredFailureFeeTicker,
  getSponsoredFailureMessage,
  getSponsoredFailureTxId,
  getSponsoredRentPaymentTxId,
  getSponsoredRetry,
  getSponsoredRetryShortfall,
  type SponsoredFailureMessage,
  type SponsoredRetry,
} from "./failure";
import { SponsoredRentShortfallError, SponsoredTransferFailedError } from "./errors";
import { TRX_APPROVED_OFFER, TRX_FEE_ASSET, USDT_APPROVED_OFFER } from "./fixtures/approvedOffer";
import { USDT_CONTRACT, USDT_RENT_PAYMENT as RENT } from "./fixtures/usdt";
import { SPONSORED_FAILURE_KIND, type SponsoredFailureKind } from "./types";

const PRICE_ROSE: RentOrderRejection = {
  reason: "priceAboveApproved",
  offered: { ...RENT, amount: 3_500_000n },
};

const failed = (failureKind: SponsoredFailureKind | null) => ({
  failureKind,
  failureError: null,
  rentOrderRejection: null,
  transferBlock: null,
  paymentTxId: "txA",
  unresolvedTransfer: null,
});

describe("getSponsoredFailureMessage", () => {
  it.each<[SponsoredFailureKind | null, RentOrderRejection | null, string | null]>([
    [SPONSORED_FAILURE_KIND.RENT_PAYMENT, null, SPONSORED_FAILURE_MESSAGE.RENT_PAYMENT],
    [
      SPONSORED_FAILURE_KIND.RENT_PAYMENT,
      { reason: "insufficientBalance" },
      SPONSORED_FAILURE_MESSAGE.INSUFFICIENT_FUNDS,
    ],
    [SPONSORED_FAILURE_KIND.RENT_PAYMENT, PRICE_ROSE, SPONSORED_FAILURE_MESSAGE.PRICE_INCREASED],
    [
      SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED,
      null,
      SPONSORED_FAILURE_MESSAGE.PAYMENT_UNCONFIRMED,
    ],
    [SPONSORED_FAILURE_KIND.PAYMENT_FAILED, null, SPONSORED_FAILURE_MESSAGE.PAYMENT_FAILED],
    [SPONSORED_FAILURE_KIND.DELIVERY_FAILED, null, SPONSORED_FAILURE_MESSAGE.DELIVERY_FAILED],
    [SPONSORED_FAILURE_KIND.TRANSFER, null, SPONSORED_FAILURE_MESSAGE.TRANSFER],
    [
      SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED,
      null,
      SPONSORED_FAILURE_MESSAGE.TRANSFER_UNCONFIRMED,
    ],
    [null, null, null],
  ])("maps %s (%o) to %s", (failureKind, rentOrderRejection, expected) => {
    expect(getSponsoredFailureMessage({ ...failed(failureKind), rentOrderRejection })).toBe(
      expected,
    );
  });

  it.each<[SponsoredTransferBlock | null, SponsoredFailureMessage]>([
    ["energy", SPONSORED_FAILURE_MESSAGE.BLOCKED_ENERGY],
    ["fee", SPONSORED_FAILURE_MESSAGE.BLOCKED_FEE],
    ["trx", SPONSORED_FAILURE_MESSAGE.BLOCKED_TRX],
    ["token", SPONSORED_FAILURE_MESSAGE.BLOCKED_TOKEN],
    ["unreadable", SPONSORED_FAILURE_MESSAGE.BLOCKED_UNREADABLE],
    [null, SPONSORED_FAILURE_MESSAGE.BLOCKED_UNREADABLE],
  ])("says what blocks the transfer: %s", (transferBlock, expected) => {
    const state = { ...failed(SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED), transferBlock };

    expect(getSponsoredFailureMessage(state)).toBe(expected);
  });

  it("tells a transfer that failed on-chain from one that was never sent", () => {
    const failureError = new SponsoredTransferFailedError();

    expect(
      getSponsoredFailureMessage({ ...failed(SPONSORED_FAILURE_KIND.TRANSFER), failureError }),
    ).toBe(SPONSORED_FAILURE_MESSAGE.TRANSFER_FAILED);
  });
});

describe("getSponsoredRetry", () => {
  it.each<[SponsoredFailureKind, RentOrderRejection | null, SponsoredRetry]>([
    [SPONSORED_FAILURE_KIND.RENT_PAYMENT, null, SPONSORED_RETRY.RETRY],
    [SPONSORED_FAILURE_KIND.RENT_PAYMENT, PRICE_ROSE, SPONSORED_RETRY.ACCEPT_PRICE],
    [SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED, null, SPONSORED_RETRY.CHECK_AGAIN],
    [SPONSORED_FAILURE_KIND.PAYMENT_FAILED, null, SPONSORED_RETRY.START_AGAIN],
    [SPONSORED_FAILURE_KIND.DELIVERY_FAILED, null, SPONSORED_RETRY.CHECK_AGAIN],
    [SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED, null, SPONSORED_RETRY.CHECK_AGAIN],
    [SPONSORED_FAILURE_KIND.TRANSFER, null, SPONSORED_RETRY.RETRY],
    [SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED, null, SPONSORED_RETRY.CHECK_AGAIN],
  ])("offers after %s (%o): %s", (failureKind, rentOrderRejection, expected) => {
    expect(getSponsoredRetry({ failureKind, rentOrderRejection })).toBe(expected);
  });
});

describe("getSponsoredFailureTxId", () => {
  const unresolvedTransfer = { txId: "txC" } as SignedTransfer;

  it.each<[SponsoredFailureKind | null, string | null]>([
    [null, null],
    [SPONSORED_FAILURE_KIND.RENT_PAYMENT, null],
    [SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED, "txA"],
    [SPONSORED_FAILURE_KIND.PAYMENT_FAILED, "txA"],
    [SPONSORED_FAILURE_KIND.DELIVERY_FAILED, "txA"],
    [SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED, "txA"],
    [SPONSORED_FAILURE_KIND.TRANSFER, "txA"],
    [SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED, "txC"],
  ])("names for %s: %s", (failureKind, expected) => {
    expect(getSponsoredFailureTxId({ ...failed(failureKind), unresolvedTransfer })).toBe(expected);
  });
});

describe("getSponsoredRentPaymentTxId", () => {
  it.each<[SponsoredFailureKind | null, string | null]>([
    [null, null],
    [SPONSORED_FAILURE_KIND.RENT_PAYMENT, null],
    [SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED, null],
    [SPONSORED_FAILURE_KIND.PAYMENT_FAILED, null],
    [SPONSORED_FAILURE_KIND.DELIVERY_FAILED, "txA"],
    [SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED, "txA"],
    [SPONSORED_FAILURE_KIND.TRANSFER, "txA"],
    [SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED, "txA"],
  ])("names the confirmed rent payment for %s: %s", (failureKind, expected) => {
    expect(getSponsoredRentPaymentTxId(failed(failureKind))).toBe(expected);
  });
});

describe("formatSponsoredOfferedFee", () => {
  it("formats the price an order above the approved fee asks", () => {
    expect(formatSponsoredOfferedFee({ rentOrderRejection: PRICE_ROSE }, "en")).toMatch(
      /^3\.5\sUSDT$/,
    );
  });

  it.each<[string, RentOrderRejection | null]>([
    ["no rejection", null],
    ["a short balance", { reason: "insufficientBalance" }],
  ])("is null after %s", (_label, rentOrderRejection) => {
    expect(formatSponsoredOfferedFee({ rentOrderRejection }, "en")).toBeNull();
  });
});

describe("getSponsoredRetryShortfall", () => {
  const usdt = (spendable: number) =>
    ({
      id: "usdt",
      token: { contractAddress: USDT_CONTRACT },
      spendableBalance: new BigNumber(spendable),
      pendingOperations: [],
    }) as unknown as TokenAccount;
  const tronHolding = (tokenAccount: TokenAccount, spendable = 0) =>
    ({
      id: "tron",
      spendableBalance: new BigNumber(spendable),
      pendingOperations: [],
      subAccounts: [tokenAccount],
    }) as unknown as Account;
  const transaction = { amount: new BigNumber(1_000_000) } as Transaction;
  const priceRose = { rentOrderRejection: PRICE_ROSE, boundOffer: USDT_APPROVED_OFFER };

  it("blocks accepting a price rise the balance can't pay, though the Review fee would fit", () => {
    const tokenAccount = usdt(4_400_000);

    expect(
      getSponsoredRetryShortfall({
        state: priceRose,
        mainAccount: tronHolding(tokenAccount),
        account: tokenAccount,
        transaction,
      }),
    ).toBe("feeToken");
  });

  it("allows accepting a price rise the fee token covers", () => {
    const tokenAccount = usdt(4_500_000);

    expect(
      getSponsoredRetryShortfall({
        state: priceRose,
        mainAccount: tronHolding(tokenAccount),
        account: tokenAccount,
        transaction,
      }),
    ).toBeNull();
  });

  it.each<[string, number, "native" | null]>([
    ["covers the risen TRX rent and both network fees exactly", 2_900_000, null],
    ["is one sun short of them", 2_899_999, "native"],
  ])("checks the TRX balance, not the token's, when it %s", (_label, trx, expected) => {
    const tokenAccount = usdt(0);

    expect(
      getSponsoredRetryShortfall({
        state: {
          rentOrderRejection: {
            reason: "priceAboveApproved",
            offered: { asset: TRX_FEE_ASSET, amount: 2_500_000n },
          },
          boundOffer: TRX_APPROVED_OFFER,
        },
        mainAccount: tronHolding(tokenAccount, trx),
        account: tokenAccount,
        transaction,
      }),
    ).toBe(expected);
  });

  it("counts the TRX a rent paid in USDT still burns", () => {
    const tokenAccount = usdt(10_000_000);
    const { networkFees } = TRX_APPROVED_OFFER;

    expect(
      getSponsoredRetryShortfall({
        state: { ...priceRose, boundOffer: { ...USDT_APPROVED_OFFER, networkFees } },
        mainAccount: tronHolding(tokenAccount, 399_999),
        account: tokenAccount,
        transaction,
      }),
    ).toBe("native");
  });

  it("finds the fee token from the offered rent's asset", () => {
    const tokenAccount = usdt(10_000_000);
    const otherToken = {
      ...usdt(0),
      id: "other",
      token: { contractAddress: "TOther" },
    } as TokenAccount;
    const mainAccount = { ...tronHolding(tokenAccount), subAccounts: [otherToken, tokenAccount] };

    expect(
      getSponsoredRetryShortfall({
        state: priceRose,
        mainAccount,
        account: tokenAccount,
        transaction,
      }),
    ).toBeNull();
  });

  it.each<[string, RentOrderRejection | null, Transaction | null]>([
    ["a Retry that accepts no new price", null, transaction],
    ["a refusal for the balance", { reason: "insufficientBalance" }, transaction],
    ["a price rise without a transaction", PRICE_ROSE, null],
  ])("never blocks %s", (_label, rentOrderRejection, tx) => {
    const tokenAccount = usdt(0);

    expect(
      getSponsoredRetryShortfall({
        state: { rentOrderRejection, boundOffer: USDT_APPROVED_OFFER },
        mainAccount: tronHolding(tokenAccount),
        account: tokenAccount,
        transaction: tx,
      }),
    ).toBeNull();
  });
});

describe("getRefusedOrderShortfall", () => {
  it.each([
    ["USDT", USDT_APPROVED_OFFER, "feeToken"],
    ["TRX", TRX_APPROVED_OFFER, "native"],
  ])("names what a refused rent in %s is paid with", (_label, boundOffer, expected) => {
    expect(getRefusedOrderShortfall({ boundOffer, failureError: new Error("refused") })).toBe(
      expected,
    );
  });

  it("names TRX when a rent in USDT is short of the TRX it burns", () => {
    expect(
      getRefusedOrderShortfall({
        boundOffer: USDT_APPROVED_OFFER,
        failureError: new SponsoredRentShortfallError("native"),
      }),
    ).toBe("native");
  });
});

describe("getSponsoredFailureFeeTicker", () => {
  it("prefers the paid rent's ticker over the quote's", () => {
    expect(
      getSponsoredFailureFeeTicker({ rentPayment: RENT, boundOffer: TRX_APPROVED_OFFER }, ""),
    ).toBe("USDT");
  });

  it("names the approved option's asset when its build failed with no offer left", () => {
    expect(
      getSponsoredFailureFeeTicker({ rentPayment: null, boundOffer: TRX_APPROVED_OFFER }, ""),
    ).toBe("TRX");
  });

  it("falls back to the quote's ticker before anything is approved", () => {
    expect(getSponsoredFailureFeeTicker({ rentPayment: null, boundOffer: null }, "USDT")).toBe(
      "USDT",
    );
  });
});
