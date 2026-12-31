/**
 * @jest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import type { EnergyRentOrder } from "../../../bridge/generic-coin-framework/sponsored";
import { USDT_APPROVED_OFFER } from "./fixtures/approvedOffer";
import { IDLE_SPONSORED_STATE } from "./fixtures/state";
import { USDT_RENT_PAYMENT } from "./fixtures/usdt";
import { SPONSORED_PHASE, type SponsoredState } from "./types";
import type { SponsoredSendActions } from "./useSponsoredSendOrchestration";
import { useSponsoredRentPayment } from "./useSponsoredRentPayment";

const IDLE_STATE: SponsoredState = {
  ...IDLE_SPONSORED_STATE,
  reviewedOffer: USDT_APPROVED_OFFER,
};

const ORDER = { orderId: "order-1" } as unknown as EnergyRentOrder;
const SIGNING_STATE: SponsoredState = {
  ...IDLE_STATE,
  phase: SPONSORED_PHASE.RENT_SIGNING,
  order: ORDER,
  toSign: "0a02",
  rentPayment: USDT_RENT_PAYMENT,
  paymentTxId: "txA",
};

const makeActions = (craftRent = jest.fn().mockResolvedValue(undefined)) =>
  ({
    craftRent,
    startRentPayment: jest.fn().mockResolvedValue(undefined),
  }) as unknown as SponsoredSendActions & {
    craftRent: jest.Mock;
    startRentPayment: jest.Mock;
  };

type Props = {
  state: SponsoredState;
  actions: SponsoredSendActions;
  intentPending: boolean;
};

const render = (state: SponsoredState, actions: SponsoredSendActions, intentPending = false) =>
  renderHook((props: Props) => useSponsoredRentPayment(props), {
    initialProps: { state, actions, intentPending },
  });

describe("useSponsoredRentPayment", () => {
  it("crafts with the offer approved on Review", () => {
    const actions = makeActions();
    render(IDLE_STATE, actions);

    expect(actions.craftRent).toHaveBeenCalledWith(USDT_APPROVED_OFFER);
  });

  it("fails the craft, rather than wait, without an approved offer", () => {
    const actions = makeActions();
    render(IDLE_SPONSORED_STATE, actions);

    expect(actions.craftRent).toHaveBeenCalledWith(null);
  });

  it.each([SPONSORED_PHASE.IDLE, SPONSORED_PHASE.RENT_SIGNING])(
    "waits in %s while the transfer is being rebuilt, then crafts with the same approval",
    phase => {
      const actions = makeActions();
      const state = { ...IDLE_STATE, phase };
      const { rerender, result } = render(state, actions, true);
      expect(actions.craftRent).not.toHaveBeenCalled();
      expect(result.current.isCrafting).toBe(true);

      rerender({ state, actions, intentPending: false });

      expect(actions.craftRent).toHaveBeenCalledWith(USDT_APPROVED_OFFER);
    },
  );

  it("crafts once on entry, even when the actions are rebuilt mid-craft", async () => {
    let finishCraft: (() => void) | undefined;
    const craftRent = jest.fn(
      () =>
        new Promise<void>(resolve => {
          finishCraft = resolve;
        }),
    );
    const { rerender, result } = render(IDLE_STATE, makeActions(craftRent));
    expect(result.current.isCrafting).toBe(true);

    rerender({ state: IDLE_STATE, actions: makeActions(craftRent), intentPending: false });
    await act(async () => finishCraft?.());

    expect(craftRent).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["fails without an approval", null],
    ["crafts the newer approval", { ...USDT_APPROVED_OFFER, rent: 4_000_000n }],
  ])("after a reset during a craft, %s, once", async (_, reviewedOffer) => {
    const finishCrafts: (() => void)[] = [];
    const craftRent = jest.fn(() => new Promise<void>(resolve => finishCrafts.push(resolve)));
    const { rerender } = render(IDLE_STATE, makeActions(craftRent));
    const state = { ...IDLE_STATE, reviewedOffer };

    rerender({ state, actions: makeActions(craftRent), intentPending: false });
    expect(craftRent).toHaveBeenLastCalledWith(reviewedOffer);

    await act(async () => finishCrafts[0]());
    rerender({ state, actions: makeActions(craftRent), intentPending: false });
    expect(craftRent).toHaveBeenCalledTimes(2);
  });

  it("doesn't craft while an order is already there", () => {
    const actions = makeActions();
    const { result } = render(SIGNING_STATE, actions);

    expect(actions.craftRent).not.toHaveBeenCalled();
    expect(result.current.isCrafting).toBe(false);
  });

  it("submits each order's signature once, with the paymentTxId of its order", () => {
    const actions = makeActions();
    const { result } = render(SIGNING_STATE, actions);

    act(() => result.current.submitSignature("sig"));
    act(() => result.current.submitSignature("sig"));

    expect(actions.startRentPayment).toHaveBeenCalledTimes(1);
    expect(actions.startRentPayment).toHaveBeenCalledWith("sig", "txA");
  });
});
