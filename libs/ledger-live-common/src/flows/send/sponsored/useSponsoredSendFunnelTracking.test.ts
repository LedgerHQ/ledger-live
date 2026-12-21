/**
 * @jest-environment jsdom
 */
import { renderHook } from "@testing-library/react";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { TRX_APPROVED_OFFER, TRX_FEE_ASSET, USDT_APPROVED_OFFER } from "./fixtures/approvedOffer";
import { RENT_TERMS } from "./fixtures/rent";
import { IDLE_SPONSORED_STATE } from "./fixtures/state";
import { USDT_FEE_ASSET } from "./fixtures/usdt";
import {
  SPONSORED_FAILURE_KIND,
  SPONSORED_PHASE,
  SPONSORED_SEND_EVENT,
  type ApprovedSponsoredOffer,
  type SponsoredState,
} from "./types";
import { useSponsoredSendFunnelTracking } from "./useSponsoredSendFunnelTracking";

const ORDER = {
  orderId: "order-1",
  transaction: {},
  payCoinCode: "USDT",
  payCoinAmt: "3.2",
  paymentExpiresAt: Date.now() + 6 * 60_000,
  delivery: RENT_TERMS,
};

const idle = IDLE_SPONSORED_STATE;

const funnelFor = (offer: ApprovedSponsoredOffer) => {
  const signing: SponsoredState = {
    ...idle,
    phase: SPONSORED_PHASE.RENT_SIGNING,
    order: ORDER,
    rentPayment: { asset: offer.asset, amount: offer.rent },
    energyNeeded: 64_285n,
    energyOrdered: 64_285n,
    boundOffer: offer,
  };
  const transfer = { ...signing, phase: SPONSORED_PHASE.TRANSFER, energyDelivered: true };
  return {
    signing,
    polling: { ...signing, phase: SPONSORED_PHASE.POLLING },
    transfer,
    done: { ...transfer, phase: SPONSORED_PHASE.DONE },
  };
};

const properties = { flow: "send" };

type Props = { state: SponsoredState; flowSessionId?: string };

function renderTracking(track: jest.Mock, feeOption = "tronify") {
  return renderHook(
    ({ state, flowSessionId = "session-1" }: Props) =>
      useSponsoredSendFunnelTracking({
        state,
        provider: "tronify",
        feeOption,
        feeOptionOrigin: "user",
        fiatCurrency: getFiatCurrencyByTicker("USD"),
        flowSessionId,
        properties,
        track,
      }),
    { initialProps: { state: idle } as Props },
  );
}

const eventsOf = (track: jest.Mock) => track.mock.calls.map(([event]) => event);

describe("useSponsoredSendFunnelTracking", () => {
  it.each([
    ["tronify", USDT_APPROVED_OFFER, USDT_FEE_ASSET.unit?.code, 1.8],
    ["tronify-trx", TRX_APPROVED_OFFER, TRX_FEE_ASSET.unit?.code, 4.4],
  ] as const)(
    "tracks each step of a %s send once, in order, with the option and its saving",
    (feeOption, offer, feeCurrency, savings) => {
      const track = jest.fn();
      const { signing, polling, transfer, done } = funnelFor(offer);
      const { rerender } = renderTracking(track, feeOption);

      rerender({ state: signing });
      rerender({ state: signing });
      rerender({ state: polling });
      rerender({ state: transfer });
      rerender({ state: done });
      rerender({ state: idle });

      expect(eventsOf(track)).toEqual([
        SPONSORED_SEND_EVENT.ORDER_CREATED,
        SPONSORED_SEND_EVENT.ENERGY_DELIVERED,
        SPONSORED_SEND_EVENT.SEND_SUCCESS,
      ]);
      for (const [, sent] of track.mock.calls) {
        expect(sent).toMatchObject({
          flow: "send",
          flow_session_id: "session-1",
          provider: "tronify",
          fee_option: feeOption,
          fee_option_origin: "user",
          fee_currency: feeCurrency,
          savings_fiat: savings,
        });
      }
    },
  );

  it("tracks a failure with its kind", () => {
    const track = jest.fn();
    const { transfer } = funnelFor(USDT_APPROVED_OFFER);
    const { rerender } = renderTracking(track);

    rerender({ state: transfer });
    rerender({
      state: {
        ...transfer,
        phase: SPONSORED_PHASE.FAILED,
        failureKind: SPONSORED_FAILURE_KIND.TRANSFER,
        failureError: new Error("broadcast"),
      },
    });

    expect(track).toHaveBeenLastCalledWith(
      SPONSORED_SEND_EVENT.SEND_FAILED,
      expect.objectContaining({
        failure_kind: SPONSORED_FAILURE_KIND.TRANSFER,
        error_name: "Error",
      }),
    );
  });

  it("tracks both steps when the energy arrived but its transfer is blocked", () => {
    const track = jest.fn();
    const { polling } = funnelFor(USDT_APPROVED_OFFER);
    const { rerender } = renderTracking(track);
    rerender({ state: polling });
    track.mockClear();

    rerender({
      state: {
        ...polling,
        phase: SPONSORED_PHASE.FAILED,
        energyDelivered: true,
        failureKind: SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
        transferBlock: "trx",
      },
    });

    expect(eventsOf(track)).toEqual([
      SPONSORED_SEND_EVENT.ENERGY_DELIVERED,
      SPONSORED_SEND_EVENT.SEND_FAILED,
    ]);
  });

  it("reports the saving left after an accepted price rise on the retried order", () => {
    const track = jest.fn();
    const { signing } = funnelFor(USDT_APPROVED_OFFER);
    const rebound = { ...USDT_APPROVED_OFFER, rent: 4_000_000n };
    const { rerender } = renderTracking(track);

    rerender({ state: signing });
    rerender({
      state: {
        ...signing,
        order: { ...ORDER, orderId: "order-2" },
        rentPayment: { asset: USDT_FEE_ASSET, amount: 4_000_000n },
        boundOffer: rebound,
      },
    });

    expect(track).toHaveBeenLastCalledWith(
      SPONSORED_SEND_EVENT.ORDER_CREATED,
      expect.objectContaining({ fee_amount: 4, savings_fiat: 1 }),
    );
  });

  it("tracks nothing when only the other inputs change", () => {
    const track = jest.fn();
    const { rerender } = renderTracking(track);

    rerender({ state: idle, flowSessionId: "session-2" });

    expect(track).not.toHaveBeenCalled();
  });
});
