import BigNumber from "bignumber.js";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import type { SponsoredFeeAsset } from "../../../bridge/generic-coin-framework/sponsored";
import { TRX_APPROVED_OFFER, TRX_FEE_ASSET, USDT_APPROVED_OFFER } from "./fixtures/approvedOffer";
import { RENT_TERMS } from "./fixtures/rent";
import { IDLE_SPONSORED_STATE } from "./fixtures/state";
import { USDT_FEE_ASSET, USDT_RENT_PAYMENT } from "./fixtures/usdt";
import {
  getSponsoredOrderStatus,
  getSponsoredSendEvents,
  getSponsoredSendTrackingProperties,
} from "./tracking";
import {
  SPONSORED_FAILURE_KIND,
  SPONSORED_ORDER_STATUS,
  SPONSORED_PHASE,
  SPONSORED_SEND_EVENT,
  type ApprovedSponsoredOffer,
  type SponsoredFailureKind,
  type SponsoredPhase,
  type SponsoredState,
} from "./types";

const ORDER = {
  orderId: "order-1",
  transaction: {},
  payCoinCode: "USDT",
  payCoinAmt: "3.2",
  paymentExpiresAt: Date.now() + 6 * 60_000,
  delivery: RENT_TERMS,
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
    energyOrdered: 64_285n,
    ...overrides,
  });

const delivered = (phase: SponsoredPhase, overrides: Partial<SponsoredState> = {}) =>
  withOrder(phase, { energyDelivered: true, ...overrides });

describe("getSponsoredSendEvents", () => {
  it("reports a new order once", () => {
    const crafted = withOrder(SPONSORED_PHASE.RENT_SIGNING);

    expect(getSponsoredSendEvents(stateWith(), crafted)).toEqual([
      SPONSORED_SEND_EVENT.ORDER_CREATED,
    ]);
    expect(getSponsoredSendEvents(crafted, { ...crafted, toSign: "again" })).toEqual([]);
  });

  it("reports the order a retry crafts", () => {
    const retried = withOrder(SPONSORED_PHASE.RENT_SIGNING, {
      order: { ...ORDER, orderId: "order-2" },
    });

    expect(getSponsoredSendEvents(withOrder(SPONSORED_PHASE.RENT_SIGNING), retried)).toEqual([
      SPONSORED_SEND_EVENT.ORDER_CREATED,
    ]);
  });

  it("reports the delivery once, whatever the transfer does next", () => {
    const polling = withOrder(SPONSORED_PHASE.POLLING);
    const transfer = delivered(SPONSORED_PHASE.TRANSFER);
    const failed = delivered(SPONSORED_PHASE.FAILED);

    expect(getSponsoredSendEvents(polling, transfer)).toEqual([
      SPONSORED_SEND_EVENT.ENERGY_DELIVERED,
    ]);
    expect(getSponsoredSendEvents(failed, transfer)).toEqual([]);
  });

  it("reports a delivery whose transfer is blocked, then the failure", () => {
    expect(
      getSponsoredSendEvents(
        withOrder(SPONSORED_PHASE.POLLING),
        delivered(SPONSORED_PHASE.FAILED, {
          failureKind: SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
        }),
      ),
    ).toEqual([SPONSORED_SEND_EVENT.ENERGY_DELIVERED, SPONSORED_SEND_EVENT.SEND_FAILED]);
  });

  it("reports success and failure", () => {
    const transfer = delivered(SPONSORED_PHASE.TRANSFER);

    expect(getSponsoredSendEvents(transfer, delivered(SPONSORED_PHASE.DONE))).toEqual([
      SPONSORED_SEND_EVENT.SEND_SUCCESS,
    ]);
    expect(getSponsoredSendEvents(transfer, delivered(SPONSORED_PHASE.FAILED))).toEqual([
      SPONSORED_SEND_EVENT.SEND_FAILED,
    ]);
  });

  it("reports a craft failure that leaves no order", () => {
    expect(
      getSponsoredSendEvents(
        stateWith({ phase: SPONSORED_PHASE.RENT_SIGNING }),
        stateWith({ phase: SPONSORED_PHASE.FAILED }),
      ),
    ).toEqual([SPONSORED_SEND_EVENT.SEND_FAILED]);
  });

  it.each<[SponsoredPhase, SponsoredPhase]>([
    [SPONSORED_PHASE.IDLE, SPONSORED_PHASE.RENT_SIGNING],
    [SPONSORED_PHASE.RENT_SIGNING, SPONSORED_PHASE.POLLING],
    [SPONSORED_PHASE.DONE, SPONSORED_PHASE.IDLE],
    [SPONSORED_PHASE.FAILED, SPONSORED_PHASE.POLLING],
  ])("reports nothing on %s → %s", (from, to) => {
    expect(getSponsoredSendEvents(stateWith({ phase: from }), stateWith({ phase: to }))).toEqual(
      [],
    );
  });
});

describe("getSponsoredOrderStatus", () => {
  it("is null without an order", () => {
    expect(getSponsoredOrderStatus(stateWith({ phase: SPONSORED_PHASE.FAILED }))).toBeNull();
  });

  it.each<[SponsoredState, string]>([
    [withOrder(SPONSORED_PHASE.RENT_SIGNING), SPONSORED_ORDER_STATUS.CREATED],
    [withOrder(SPONSORED_PHASE.POLLING), SPONSORED_ORDER_STATUS.SUBMITTED],
    [delivered(SPONSORED_PHASE.POLLING), SPONSORED_ORDER_STATUS.DELIVERED],
    [delivered(SPONSORED_PHASE.TRANSFER), SPONSORED_ORDER_STATUS.DELIVERED],
    [delivered(SPONSORED_PHASE.DONE), SPONSORED_ORDER_STATUS.DELIVERED],
  ])("maps $phase (energy delivered: $energyDelivered) to %s", (state, expected) => {
    expect(getSponsoredOrderStatus(state)).toBe(expected);
  });

  it.each<[SponsoredFailureKind, boolean, string]>([
    [SPONSORED_FAILURE_KIND.RENT_PAYMENT, false, SPONSORED_ORDER_STATUS.CREATED],
    [SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED, false, SPONSORED_ORDER_STATUS.SUBMITTED],
    [SPONSORED_FAILURE_KIND.DELIVERY_FAILED, false, SPONSORED_ORDER_STATUS.SUBMITTED],
    [SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED, true, SPONSORED_ORDER_STATUS.DELIVERED],
    [SPONSORED_FAILURE_KIND.TRANSFER, true, SPONSORED_ORDER_STATUS.DELIVERED],
  ])("maps %s (energy delivered: %s) to %s", (failureKind, energyDelivered, expected) => {
    const state = withOrder(SPONSORED_PHASE.FAILED, { failureKind, energyDelivered });

    expect(getSponsoredOrderStatus(state)).toBe(expected);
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

  it("reports the energy ordered, not the transfer's need, when only bandwidth was short", () => {
    expect(
      getSponsoredSendTrackingProperties(SPONSORED_SEND_EVENT.ORDER_CREATED, {
        ...input,
        state: withOrder(SPONSORED_PHASE.RENT_SIGNING, { energyOrdered: 15_000n }),
      }),
    ).toMatchObject({ energy_ordered: 15_000 });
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
