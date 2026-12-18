/**
 * @jest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { mockPendingEnergyRent } from "@domain/entity-pending-energy-rent/schema.mock";
import { log } from "@ledgerhq/logs";
import type { SponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import {
  getRentHold,
  holdRent,
  loadRents,
  markRentSubmitted,
  resetRentsForTests,
  settleRent,
} from "../../../bridge/generic-coin-framework/sponsoredRents";
import {
  RENT,
  RENT_DELIVERED,
  RENT_PAID_ONLY,
  RENT_PAYMENT_FAILED,
  RENT_PAYMENT_UNKNOWN,
} from "./fixtures/rent";
import { fakeRentStorage } from "./fixtures/rentStorage";
import { RENT_HOLD_REFRESH_INTERVAL_MS, usePendingRentDelivery } from "./usePendingRentDelivery";

jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));

const ACCOUNT_ID = "acc-1";

const payRent = ({ paymentTxId = "txA", mainAccountId = ACCOUNT_ID, submitted = true } = {}) => {
  holdRent({
    mainAccountId,
    rent: { ...RENT, paymentTxId },
    transfer: null,
  });
  if (submitted) markRentSubmitted(paymentTxId);
};

const makeSeam = () => ({
  readRentDelivery: jest.fn().mockResolvedValue(RENT_PAID_ONLY),
  readRentSettlement: jest.fn().mockResolvedValue("open"),
});
type StubSeam = ReturnType<typeof makeSeam>;

const releasePendingOperation = jest.fn();

type Props = {
  mainAccountId: string | null;
  seam: StubSeam | null;
  idle: boolean;
  releasePendingOperation?: (txId: string) => void;
};
const renderDelivery = (initial: Partial<Props> = {}) =>
  renderHook(
    ({ mainAccountId, seam, idle, releasePendingOperation: release }: Props) =>
      usePendingRentDelivery({
        mainAccountId,
        seam: seam as unknown as SponsoredCoinApi | null,
        idle,
        releasePendingOperation: release ?? releasePendingOperation,
      }),
    { initialProps: { mainAccountId: ACCOUNT_ID, seam: null, idle: true, ...initial } },
  );

const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

describe("usePendingRentDelivery", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    resetRentsForTests();
  });
  afterEach(() => jest.useRealTimers());

  it("reads nothing when no rent is held", async () => {
    const seam = makeSeam();
    const { result } = renderDelivery({ seam });
    await advance(RENT_HOLD_REFRESH_INTERVAL_MS);

    expect(result.current).toEqual({ rentArriving: false, deliveredAt: null });
    expect(seam.readRentDelivery).not.toHaveBeenCalled();
  });

  it("reads a rent loaded from an earlier run, and frees what was reserved for it when it was never paid", async () => {
    resetRentsForTests(null);
    const seam = makeSeam();
    seam.readRentDelivery.mockResolvedValue(RENT_PAYMENT_UNKNOWN);
    seam.readRentSettlement.mockResolvedValue("neverPaid");
    const { result } = renderDelivery({ seam });
    await advance(0);
    expect(seam.readRentDelivery).not.toHaveBeenCalled();

    const saved = mockPendingEnergyRent({ mainAccountId: ACCOUNT_ID, paymentTxId: "txA" });
    await act(() => loadRents(fakeRentStorage([saved])));
    await advance(0);

    expect(releasePendingOperation).toHaveBeenCalledWith("txA");
    expect(result.current).toEqual({ rentArriving: false, deliveredAt: null });
  });

  it("keeps the hold from the delivery until the chain settles the rent", async () => {
    payRent();
    const seam = makeSeam();
    const { result } = renderDelivery({ seam });
    await advance(0);
    expect(result.current).toEqual({ rentArriving: true, deliveredAt: null });

    seam.readRentDelivery.mockResolvedValue(RENT_DELIVERED);
    await advance(RENT_HOLD_REFRESH_INTERVAL_MS);
    const deliveredAt = Date.now();
    expect(result.current).toEqual({ rentArriving: true, deliveredAt });

    seam.readRentSettlement.mockResolvedValue("settled");
    await advance(RENT_HOLD_REFRESH_INTERVAL_MS);
    expect(result.current).toEqual({ rentArriving: false, deliveredAt });
    expect(getRentHold(ACCOUNT_ID)).toBeNull();
  });

  it("stops reading once the rent is settled", async () => {
    payRent();
    const seam = makeSeam();
    seam.readRentSettlement.mockResolvedValue("settled");
    renderDelivery({ seam });
    await advance(0);
    seam.readRentDelivery.mockClear();

    await advance(3 * RENT_HOLD_REFRESH_INTERVAL_MS);

    expect(seam.readRentDelivery).not.toHaveBeenCalled();
  });

  it("holds a rent still being submitted without reading the chain", async () => {
    payRent({ submitted: false });
    const seam = makeSeam();
    const { result } = renderDelivery({ seam });
    await advance(0);
    expect(result.current.rentArriving).toBe(true);
    expect(seam.readRentDelivery).not.toHaveBeenCalled();

    act(() => markRentSubmitted("txA"));
    await advance(RENT_HOLD_REFRESH_INTERVAL_MS);

    expect(seam.readRentDelivery).toHaveBeenCalledTimes(1);
  });

  it("frees the amount reserved for a payment that failed", async () => {
    payRent();
    const seam = makeSeam();
    seam.readRentDelivery.mockResolvedValue(RENT_PAYMENT_FAILED);
    seam.readRentSettlement.mockResolvedValue("paymentFailed");
    const { result } = renderDelivery({ seam });
    await advance(0);

    expect(releasePendingOperation).toHaveBeenCalledTimes(1);
    expect(releasePendingOperation).toHaveBeenCalledWith("txA");
    expect(result.current).toEqual({ rentArriving: false, deliveredAt: null });
  });

  it("frees it on the account that paid, even when the account changes during the read", async () => {
    payRent();
    const seam = makeSeam();
    let settle: (settlement: "paymentFailed") => void = () => {};
    seam.readRentSettlement.mockReturnValue(
      new Promise(resolve => {
        settle = resolve;
      }),
    );
    const releaseOnSecond = jest.fn();
    const { rerender } = renderDelivery({ seam });
    await advance(0);

    rerender({
      mainAccountId: "acc-2",
      seam,
      idle: true,
      releasePendingOperation: releaseOnSecond,
    });
    settle("paymentFailed");
    await advance(0);

    expect(releasePendingOperation).toHaveBeenCalledWith("txA");
    expect(releaseOnSecond).not.toHaveBeenCalled();
  });

  it("logs a read that fails, and reads again", async () => {
    payRent();
    const error = new Error("node down");
    const seam = makeSeam();
    seam.readRentDelivery.mockRejectedValueOnce(error).mockResolvedValue(RENT_DELIVERED);
    const { result } = renderDelivery({ seam });
    await advance(0);
    expect(log).toHaveBeenCalledWith("sponsored-send", expect.any(String), { error });
    expect(result.current).toEqual({ rentArriving: true, deliveredAt: null });

    await advance(RENT_HOLD_REFRESH_INTERVAL_MS);

    expect(result.current.deliveredAt).toBe(Date.now());
  });

  it("holds without a seam", async () => {
    payRent();
    const { result } = renderDelivery();
    await advance(RENT_HOLD_REFRESH_INTERVAL_MS);

    expect(result.current).toEqual({ rentArriving: true, deliveredAt: null });
  });

  it("learns that another flow settled the rent", async () => {
    payRent();
    const { result } = renderDelivery({ seam: makeSeam() });
    await advance(0);

    act(() => settleRent("txA"));

    expect(result.current.rentArriving).toBe(false);
  });

  it("holds a rent paid while it watches", async () => {
    const { result } = renderDelivery({ seam: makeSeam() });
    await advance(0);

    act(() => payRent());

    expect(result.current.rentArriving).toBe(true);
  });

  it("drops the previous delivery time while a newer rent arrives", async () => {
    payRent();
    const seam = makeSeam();
    seam.readRentDelivery.mockResolvedValueOnce(RENT_DELIVERED);
    seam.readRentSettlement.mockResolvedValueOnce("settled");
    const { result } = renderDelivery({ seam });
    await advance(0);
    expect(result.current).toEqual({ rentArriving: false, deliveredAt: Date.now() });

    act(() => payRent({ paymentTxId: "txB" }));
    await advance(0);

    expect(result.current).toEqual({ rentArriving: true, deliveredAt: null });
  });

  it("leaves an active flow's own rent alone, and watches it once idle again", async () => {
    payRent();
    const seam = makeSeam();
    const { result, rerender } = renderDelivery({ seam, idle: false });
    await advance(RENT_HOLD_REFRESH_INTERVAL_MS);
    expect(result.current).toEqual({ rentArriving: false, deliveredAt: null });
    expect(seam.readRentDelivery).not.toHaveBeenCalled();

    rerender({ mainAccountId: ACCOUNT_ID, seam, idle: true });
    await advance(0);

    expect(result.current.rentArriving).toBe(true);
    expect(seam.readRentDelivery).toHaveBeenCalledTimes(1);
  });

  it.each<[string, Partial<Props>]>([
    ["the flow starts again", { idle: false }],
    ["the account changes", { mainAccountId: "acc-2" }],
  ])("stops reading when %s", async (_label, change) => {
    payRent();
    const seam = makeSeam();
    const { result, rerender } = renderDelivery({ seam });
    await advance(0);
    seam.readRentDelivery.mockClear();

    rerender({ mainAccountId: ACCOUNT_ID, seam, idle: true, ...change });
    await advance(3 * RENT_HOLD_REFRESH_INTERVAL_MS);

    expect(seam.readRentDelivery).not.toHaveBeenCalled();
    expect(result.current.rentArriving).toBe(false);
  });

  it("stops reading on unmount", async () => {
    payRent();
    const seam = makeSeam();
    const { unmount } = renderDelivery({ seam });
    await advance(0);
    seam.readRentDelivery.mockClear();

    unmount();
    await advance(3 * RENT_HOLD_REFRESH_INTERVAL_MS);

    expect(seam.readRentDelivery).not.toHaveBeenCalled();
  });

  it("drops a delivery time that belongs to another account", async () => {
    payRent();
    const seam = makeSeam();
    seam.readRentDelivery.mockResolvedValue(RENT_DELIVERED);
    const { result, rerender } = renderDelivery({ seam });
    await advance(0);
    expect(result.current.deliveredAt).not.toBeNull();

    rerender({ mainAccountId: "acc-2", seam, idle: true });

    expect(result.current).toEqual({ rentArriving: false, deliveredAt: null });
  });
});
