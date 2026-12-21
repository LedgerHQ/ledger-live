import BigNumber from "bignumber.js";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import type { SponsoredFeeAsset } from "../../../bridge/generic-coin-framework/sponsored";
import { TRX_APPROVED_OFFER, TRX_FEE_ASSET, USDT_APPROVED_OFFER } from "./fixtures/approvedOffer";
import { IDLE_SPONSORED_STATE } from "./fixtures/state";
import { USDT_FEE_ASSET, USDT_RENT_PAYMENT } from "./fixtures/usdt";
import {
  getSponsoredOrderStatus,
  getSponsoredSendEvent,
  getSponsoredSendTrackingProperties,
} from "./tracking";
import {
  SPONSORED_FAILURE_KIND,
  SPONSORED_ORDER_STATUS,
  SPONSORED_PHASE,
  SPONSORED_SEND_EVENT,
  type ApprovedSponsoredOffer,
  type SponsoredPhase,
  type SponsoredState,
} from "./types";

const ORDER = {
  orderId: "order-1",
  transaction: {},
  payCoinCode: "USDT",
  payCoinAmt: "3.2",
  paymentExpiresAt: Date.now() + 6 * 60_000,
};

const stateWith = (overrides: Partial<SponsoredState> = {}): SponsoredState => ({
  ...IDLE_SPONSORED_STATE,
  ...overrides,
});

const withOrder = (phase: SponsoredPhase, overrides: Partial<SponsoredState> = {}) =>
  stateWith({
    phase,
    order: ORDER,
    rentPayment: USDT_RENT_PAYMENT,
    energyNeeded: 64_285n,
    ...overrides,
  });

describe("getSponsoredSendEvent", () => {
  it("reports a new order once", () => {
    const crafted = withOrder(SPONSORED_PHASE.RENT_SIGNING);

    expect(getSponsoredSendEvent(stateWith(), crafted)).toBe(SPONSORED_SEND_EVENT.ORDER_CREATED);
    expect(getSponsoredSendEvent(crafted, { ...crafted, toSign: "again" })).toBeNull();
  });

  it("reports the order a retry crafts", () => {
    const retried = withOrder(SPONSORED_PHASE.RENT_SIGNING, {
      order: { ...ORDER, orderId: "order-2" },
    });

    expect(getSponsoredSendEvent(withOrder(SPONSORED_PHASE.RENT_SIGNING), retried)).toBe(
      SPONSORED_SEND_EVENT.ORDER_CREATED,
    );
  });

  it.each([SPONSORED_PHASE.POLLING, SPONSORED_PHASE.RENT_SIGNING])(
    "reports delivery on %s → TRANSFER",
    from => {
      expect(getSponsoredSendEvent(withOrder(from), withOrder(SPONSORED_PHASE.TRANSFER))).toBe(
        SPONSORED_SEND_EVENT.ENERGY_DELIVERED,
      );
    },
  );

  it("does not report delivery again when a retry resumes the transfer", () => {
    const failed = withOrder(SPONSORED_PHASE.FAILED, {
      failureKind: SPONSORED_FAILURE_KIND.TRANSFER,
    });

    expect(getSponsoredSendEvent(failed, withOrder(SPONSORED_PHASE.TRANSFER))).toBeNull();
  });

  it("reports success and failure", () => {
    const transfer = withOrder(SPONSORED_PHASE.TRANSFER);

    expect(getSponsoredSendEvent(transfer, withOrder(SPONSORED_PHASE.DONE))).toBe(
      SPONSORED_SEND_EVENT.SEND_SUCCESS,
    );
    expect(getSponsoredSendEvent(transfer, withOrder(SPONSORED_PHASE.FAILED))).toBe(
      SPONSORED_SEND_EVENT.SEND_FAILED,
    );
  });

  it("reports a craft failure that leaves no order", () => {
    expect(
      getSponsoredSendEvent(
        stateWith({ phase: SPONSORED_PHASE.RENT_SIGNING }),
        stateWith({ phase: SPONSORED_PHASE.FAILED }),
      ),
    ).toBe(SPONSORED_SEND_EVENT.SEND_FAILED);
  });

  it.each<[SponsoredPhase, SponsoredPhase]>([
    [SPONSORED_PHASE.IDLE, SPONSORED_PHASE.RENT_SIGNING],
    [SPONSORED_PHASE.RENT_SIGNING, SPONSORED_PHASE.POLLING],
    [SPONSORED_PHASE.DONE, SPONSORED_PHASE.IDLE],
    [SPONSORED_PHASE.FAILED, SPONSORED_PHASE.RENT_SIGNING],
  ])("reports nothing on %s → %s", (from, to) => {
    expect(getSponsoredSendEvent(stateWith({ phase: from }), stateWith({ phase: to }))).toBeNull();
  });
});

describe("getSponsoredOrderStatus", () => {
  it("is null without an order", () => {
    expect(getSponsoredOrderStatus(stateWith({ phase: SPONSORED_PHASE.FAILED }))).toBeNull();
  });

  it.each<[SponsoredPhase, string]>([
    [SPONSORED_PHASE.RENT_SIGNING, SPONSORED_ORDER_STATUS.CREATED],
    [SPONSORED_PHASE.POLLING, SPONSORED_ORDER_STATUS.SUBMITTED],
    [SPONSORED_PHASE.TRANSFER, SPONSORED_ORDER_STATUS.DELIVERED],
    [SPONSORED_PHASE.DONE, SPONSORED_ORDER_STATUS.DELIVERED],
  ])("maps %s to %s", (phase, expected) => {
    expect(getSponsoredOrderStatus(withOrder(phase))).toBe(expected);
  });

  it.each<[Partial<SponsoredState>, string]>([
    [{ failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT }, SPONSORED_ORDER_STATUS.CREATED],
    [{ failureKind: SPONSORED_FAILURE_KIND.DELIVERY_FAILED }, SPONSORED_ORDER_STATUS.SUBMITTED],
    [{ failureKind: SPONSORED_FAILURE_KIND.TRANSFER }, SPONSORED_ORDER_STATUS.DELIVERED],
  ])("maps a failure (%o) to %s", (failure, expected) => {
    expect(getSponsoredOrderStatus(withOrder(SPONSORED_PHASE.FAILED, failure))).toBe(expected);
  });
});

describe("getSponsoredSendTrackingProperties", () => {
  const input = {
    provider: "tronify",
    feeOption: "tronify",
    feeOptionOrigin: "user",
    fiatCurrency: getFiatCurrencyByTicker("USD"),
  };
  const approved = (offer: ApprovedSponsoredOffer = USDT_APPROVED_OFFER) => ({ boundOffer: offer });

  it("reports the option, its origin and the ordered rent, in the fee asset's main unit", () => {
    expect(
      getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.ORDER_CREATED, {
        ...input,
        state: withOrder(SPONSORED_PHASE.RENT_SIGNING),
      }),
    ).toEqual({
      provider: "tronify",
      fee_option: "tronify",
      fee_option_origin: "user",
      order_status: SPONSORED_ORDER_STATUS.CREATED,
      energy_ordered: 64_285,
      fee_amount: 3.2,
      fee_currency: "USDT",
      savings_fiat: null,
      fiat_currency: "USD",
    });
  });

  it("keeps the USDT provider for the TRX option", () => {
    expect(
      getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.ORDER_CREATED, {
        ...input,
        feeOption: "tronify-trx",
        state: withOrder(SPONSORED_PHASE.RENT_SIGNING, approved(TRX_APPROVED_OFFER)),
      }),
    ).toMatchObject({ provider: "tronify", fee_option: "tronify-trx" });
  });

  it("reports the bound offer's option, whatever is picked since", () => {
    expect(
      getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.SEND_SUCCESS, {
        ...input,
        feeOption: "standard",
        state: withOrder(SPONSORED_PHASE.DONE, approved(TRX_APPROVED_OFFER)),
      }),
    ).toMatchObject({ fee_option: "tronify-trx" });
  });

  it("reports the pick when the craft failed before binding an offer", () => {
    expect(
      getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.SEND_FAILED, {
        ...input,
        feeOption: "tronify-trx",
        state: stateWith({ phase: SPONSORED_PHASE.FAILED }),
      }),
    ).toMatchObject({ fee_option: "tronify-trx" });
  });

  it("falls back to the approved rent before an order exists", () => {
    const properties = getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.SEND_FAILED, {
      ...input,
      state: stateWith({
        ...approved(),
        phase: SPONSORED_PHASE.FAILED,
        failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
        failureError: Object.assign(new Error("short"), { name: "EnergyRentInsufficientBalance" }),
      }),
    });

    expect(properties).toMatchObject({
      order_status: null,
      energy_ordered: null,
      fee_amount: 3.2,
      fee_currency: "USDT",
      failure_kind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
      error_name: "EnergyRentInsufficientBalance",
    });
  });

  it("reports no fee without an order or an approval", () => {
    expect(
      getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.SEND_FAILED, {
        ...input,
        state: stateWith({ phase: SPONSORED_PHASE.FAILED }),
      }),
    ).toMatchObject({ fee_amount: null, fee_currency: null, error_name: null });
  });

  it("reports no fee amount for an asset without a unit", () => {
    expect(
      getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.ORDER_CREATED, {
        ...input,
        state: withOrder(SPONSORED_PHASE.RENT_SIGNING, {
          rentPayment: {
            asset: { type: "trc20" } as unknown as SponsoredFeeAsset,
            amount: 3_200_000n,
          },
        }),
      }),
    ).toMatchObject({ fee_amount: null, fee_currency: null });
  });

  describe("savings", () => {
    const savingsFor = (state: Partial<SponsoredState>) =>
      getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.SEND_SUCCESS, {
        ...input,
        state: withOrder(SPONSORED_PHASE.DONE, state),
      }).savings_fiat;

    const snapshotted = (comparison: Partial<ApprovedSponsoredOffer["comparison"]>) =>
      approved({
        ...USDT_APPROVED_OFFER,
        comparison: { ...USDT_APPROVED_OFFER.comparison, ...comparison },
      });

    it("reports what the approved USDT rent saves, in the fiat's main unit", () => {
      expect(savingsFor(approved())).toBe(1.8);
    });

    it("counts the TRX a TRX send burns next to its rent", () => {
      expect(
        savingsFor({
          ...approved(TRX_APPROVED_OFFER),
          rentPayment: { asset: TRX_FEE_ASSET, amount: 2_000_000n },
        }),
      ).toBe(4.4);
    });

    it("scales the rent an accepted price rise orders", () => {
      expect(
        savingsFor({
          ...approved(),
          rentPayment: { asset: USDT_FEE_ASSET, amount: 4_000_000n },
        }),
      ).toBe(1);
    });

    it("reports none when a price rise brings the rent to what Regular displays", () => {
      expect(
        savingsFor({
          ...approved(),
          rentPayment: { asset: USDT_FEE_ASSET, amount: 5_004_000n },
        }),
      ).toBeNull();
    });

    it("reports none between a 300.9-cent Regular fee and a 300.1-cent rent, both $3.00", () => {
      expect(
        savingsFor(
          snapshotted({ regularFeeFiat: new BigNumber(300.9), rentFiat: new BigNumber(300.1) }),
        ),
      ).toBeNull();
    });

    it("reports none when Review compared the fees in TRX", () => {
      expect(savingsFor(snapshotted({ comparedIn: "native" }))).toBeNull();
    });

    it("reports none when the burned TRX had no price", () => {
      expect(savingsFor(snapshotted({ networkFeesFiat: null }))).toBeNull();
    });

    it("reports none without an approval", () => {
      expect(savingsFor({})).toBeNull();
    });
  });

  it("adds the failure only to the failure event", () => {
    const properties = getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.SEND_SUCCESS, {
      ...input,
      state: withOrder(SPONSORED_PHASE.DONE),
    });

    expect(properties).not.toHaveProperty("failure_kind");
    expect(properties).not.toHaveProperty("error_name");
  });
});
