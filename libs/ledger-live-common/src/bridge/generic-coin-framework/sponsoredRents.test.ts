import type { SignedOperation } from "@ledgerhq/types-live";
import {
  RENT,
  RENT_DELIVERED,
  RENT_PAID_ONLY,
  RENT_PAYMENT_FAILED,
  RENT_PAYMENT_UNKNOWN,
} from "../../flows/send/sponsored/fixtures/rent";
import type { SponsoredCoinApi } from "./sponsored";
import {
  getRent,
  getRentHold,
  holdRent,
  markRentSubmitted,
  readRent,
  refreshRentHold,
  resetRentsForTests,
  setUnresolvedTransfer,
  settleRent,
  subscribeRents,
} from "./sponsoredRents";

const readRentDelivery = jest.fn();
const isRentSettled = jest.fn();
const seam = { readRentDelivery, isRentSettled } as unknown as SponsoredCoinApi;

const payRent = (paymentTxId = "txA", mainAccountId = "acc-1") => {
  holdRent({
    mainAccountId,
    rent: { ...RENT, paymentTxId },
    energyNeeded: 64_285n,
    transfer: null,
  });
  markRentSubmitted(paymentTxId);
};

beforeEach(() => {
  jest.resetAllMocks();
  resetRentsForTests();
  readRentDelivery.mockResolvedValue(RENT_PAID_ONLY);
  isRentSettled.mockResolvedValue(false);
});

describe("the hold", () => {
  it("is taken before the payment's submit and ends once the rent is settled", () => {
    holdRent({ mainAccountId: "acc-1", rent: RENT, energyNeeded: 1n, transfer: null });
    expect(getRentHold("acc-1")).toMatchObject({ submitting: true, settled: false });

    markRentSubmitted("txA");
    expect(getRentHold("acc-1")).toMatchObject({ submitting: false });

    settleRent("txA");
    expect(getRentHold("acc-1")).toBeNull();
    expect(getRent("txA")).toMatchObject({ settled: true });
  });

  it("is per account", () => {
    payRent("txA", "acc-1");

    expect(getRentHold("acc-2")).toBeNull();
  });

  it("lasts until every rent of the account is settled", () => {
    payRent("txA");
    payRent("txB");

    settleRent("txA");
    expect(getRentHold("acc-1")?.rent.paymentTxId).toBe("txB");
    settleRent("txB");
    expect(getRentHold("acc-1")).toBeNull();
  });

  it("tells its listeners of each change, until they leave", () => {
    const listener = jest.fn();
    const unsubscribe = subscribeRents(listener);

    payRent();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    settleRent("txA");

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("ignores a change to a rent it doesn't know", () => {
    const listener = jest.fn();
    subscribeRents(listener);

    settleRent("unknown");
    setUnresolvedTransfer("unknown", null);

    expect(listener).not.toHaveBeenCalled();
    expect(getRent("unknown")).toBeNull();
  });

  it("remembers a transfer whose outcome is unknown", () => {
    payRent();
    const unresolved = { txId: "txC", signedOperation: {} as SignedOperation, refused: false };

    setUnresolvedTransfer("txA", unresolved);

    expect(getRent("txA")?.unresolvedTransfer).toBe(unresolved);
  });
});

describe("readRent", () => {
  it("claims the delegations that prove the delivery, and keeps when it was first seen", async () => {
    payRent();
    readRentDelivery.mockResolvedValue(RENT_DELIVERED);
    jest.spyOn(Date, "now").mockReturnValueOnce(1_000).mockReturnValue(9_000);

    await readRent(seam, "txA");
    await readRent(seam, "txA");

    expect(getRent("txA")).toMatchObject({ delegationIds: ["delegation-1"], deliveredAt: 1_000 });
    expect(readRentDelivery).toHaveBeenLastCalledWith(RENT, {
      claimedElsewhere: [],
      proven: ["delegation-1"],
    });
    jest.mocked(Date.now).mockRestore();
  });

  it("asks for a delivery no other rent was proven by, settled ones included", async () => {
    payRent("txA");
    readRentDelivery.mockResolvedValueOnce(RENT_DELIVERED);
    await readRent(seam, "txA");
    settleRent("txA");
    payRent("txB");

    await readRent(seam, "txB");

    expect(readRentDelivery).toHaveBeenLastCalledWith(expect.anything(), {
      claimedElsewhere: ["delegation-1"],
      proven: [],
    });
  });

  it("gives one delegation to one rent when two are read at once", async () => {
    payRent("txA");
    payRent("txB");
    readRentDelivery.mockResolvedValue(RENT_DELIVERED);

    const [first, second] = await Promise.all([readRent(seam, "txA"), readRent(seam, "txB")]);

    expect(first.delivered).toBe(true);
    expect(second).toEqual(RENT_PAID_ONLY);
    expect(getRent("txB")).toMatchObject({ delegationIds: [], deliveredAt: null });
  });

  it("rejects for a payment nothing is held for", async () => {
    await expect(readRent(seam, "unknown")).rejects.toThrow("No rent is held");
  });
});

describe("refreshRentHold", () => {
  it("reads nothing for an account without a hold, or while the payment is being submitted", async () => {
    holdRent({ mainAccountId: "acc-1", rent: RENT, energyNeeded: 1n, transfer: null });

    await refreshRentHold(seam, "acc-1");
    await refreshRentHold(seam, "acc-2");

    expect(readRentDelivery).not.toHaveBeenCalled();
    expect(getRentHold("acc-1")).not.toBeNull();
  });

  it.each([
    ["isn't seen", RENT_PAYMENT_UNKNOWN, false],
    ["isn't delivered", RENT_PAID_ONLY, false],
    ["is delivered but not settled", RENT_DELIVERED, true],
  ])("keeps the hold while the rent %s", async (_label, state, delivered) => {
    payRent();
    readRentDelivery.mockResolvedValue(state);

    await refreshRentHold(seam, "acc-1");

    expect(isRentSettled).toHaveBeenCalledWith(RENT, delivered);
    expect(getRentHold("acc-1")).not.toBeNull();
  });

  it("ends the hold once the chain settles the rent", async () => {
    payRent();
    isRentSettled.mockResolvedValue(true);

    await refreshRentHold(seam, "acc-1");

    expect(getRentHold("acc-1")).toBeNull();
  });

  it("doesn't look for a delivery it already saw", async () => {
    payRent();
    readRentDelivery.mockResolvedValue(RENT_DELIVERED);
    await refreshRentHold(seam, "acc-1");
    isRentSettled.mockResolvedValue(true);

    await refreshRentHold(seam, "acc-1");

    expect(readRentDelivery).toHaveBeenCalledTimes(1);
    expect(isRentSettled).toHaveBeenLastCalledWith(RENT, true);
    expect(getRentHold("acc-1")).toBeNull();
  });

  it("ends the hold of a failed payment, and says so", async () => {
    payRent();
    readRentDelivery.mockResolvedValue(RENT_PAYMENT_FAILED);
    const onPaymentFailed = jest.fn();

    await refreshRentHold(seam, "acc-1", onPaymentFailed);

    expect(onPaymentFailed).toHaveBeenCalledWith("txA");
    expect(getRentHold("acc-1")).toBeNull();
    expect(isRentSettled).not.toHaveBeenCalled();
  });

  it("keeps the hold when a read fails", async () => {
    payRent();
    isRentSettled.mockRejectedValue(new Error("node down"));

    await expect(refreshRentHold(seam, "acc-1")).rejects.toThrow("node down");
    expect(getRentHold("acc-1")).not.toBeNull();
  });
});
