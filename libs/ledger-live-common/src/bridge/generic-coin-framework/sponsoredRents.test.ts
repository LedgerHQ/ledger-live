import type { SignedOperation } from "@ledgerhq/types-live";
import {
  RENT,
  RENT_DELIVERED,
  RENT_PAID_ONLY,
  RENT_PAYMENT_FAILED,
  RENT_PAYMENT_UNKNOWN,
} from "../../flows/send/sponsored/fixtures/rent";
import type { RentDeliveryState, SponsoredCoinApi } from "./sponsored";
import {
  getLatestRent,
  getRent,
  getRentHold,
  holdRent,
  markRentSubmitted,
  readRent,
  refreshRentHold,
  resetRentsForTests,
  setSignedTransfer,
  settleRent,
  subscribeRents,
} from "./sponsoredRents";

const readRentDelivery = jest.fn();
const readRentSettlement = jest.fn();
const seam = { readRentDelivery, readRentSettlement } as unknown as SponsoredCoinApi;

const provenBy = (...delegationIds: string[]): RentDeliveryState => ({
  ...RENT_DELIVERED,
  delegationIds,
});

/** An answer that arrives when the test resolves it. */
const deferredState = () => {
  let resolve: (state: RentDeliveryState) => void = () => {};
  const promise = new Promise<RentDeliveryState>(settle => {
    resolve = settle;
  });
  return { promise, resolve };
};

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
  readRentSettlement.mockResolvedValue("open");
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
    setSignedTransfer("unknown", null);

    expect(listener).not.toHaveBeenCalled();
    expect(getRent("unknown")).toBeNull();
  });

  it("remembers the transfer signed for it", () => {
    payRent();
    const signed = { txId: "txC", signedOperation: {} as SignedOperation, sent: null };

    setSignedTransfer("txA", signed);

    expect(getRent("txA")?.signedTransfer).toBe(signed);
  });

  it("tells the account's newest rent, settled or not", () => {
    expect(getLatestRent("acc-1")).toBeNull();
    payRent("txA");
    payRent("txB");
    payRent("txOther", "acc-2");
    settleRent("txB");

    expect(getLatestRent("acc-1")?.rent.paymentTxId).toBe("txB");
  });
});

describe("readRent", () => {
  it("claims the delegations that prove the delivery, and keeps when it was first seen", async () => {
    payRent();
    readRentDelivery.mockResolvedValue(RENT_DELIVERED);
    jest.spyOn(Date, "now").mockReturnValueOnce(1_000).mockReturnValue(9_000);

    await readRent(seam, "txA");
    await readRent(seam, "txA");

    expect(getRent("txA")).toMatchObject({ proofIds: ["delegation-1"], deliveredAt: 1_000 });
    expect(readRentDelivery.mock.calls).toEqual([
      [RENT, { claimedElsewhere: [] }],
      [RENT, { proven: ["delegation-1"] }],
    ]);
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
    });
  });

  it("gives one delegation to one rent when two are read at once", async () => {
    payRent("txA");
    payRent("txB");
    readRentDelivery.mockResolvedValue(RENT_DELIVERED);

    const [first, second] = await Promise.all([readRent(seam, "txA"), readRent(seam, "txB")]);

    expect(first.delivered).toBe(true);
    expect(second).toEqual(RENT_PAID_ONLY);
    expect(getRent("txB")).toMatchObject({ proofIds: [], claimedIds: [], deliveredAt: null });
  });

  it("rejects for a payment nothing is held for", async () => {
    await expect(readRent(seam, "unknown")).rejects.toThrow("No rent is held");
  });

  it("keeps every delegation it ever claimed, whatever proves the delivery now", async () => {
    payRent("txA");
    payRent("txB");
    readRentDelivery.mockResolvedValueOnce(provenBy("d1", "d2"));
    await readRent(seam, "txA");
    readRentDelivery
      .mockResolvedValueOnce(RENT_PAID_ONLY)
      .mockResolvedValueOnce(provenBy("d2", "d3"));
    await readRent(seam, "txA");
    expect(getRent("txA")).toMatchObject({
      proofIds: ["d2", "d3"],
      claimedIds: ["d1", "d2", "d3"],
    });

    readRentDelivery.mockResolvedValueOnce(provenBy("d1"));

    await expect(readRent(seam, "txB")).resolves.toMatchObject({ delivered: false });
  });

  describe("of a rent proven before", () => {
    beforeEach(async () => {
      payRent();
      readRentDelivery.mockResolvedValueOnce(provenBy("d1"));
      await readRent(seam, "txA");
      readRentDelivery.mockClear();
    });

    const slowRead = () => {
      const { promise, resolve } = deferredState();
      readRentDelivery.mockReturnValueOnce(promise);
      return { reading: readRent(seam, "txA"), answer: resolve };
    };
    const givenLoss = () => readRentDelivery.mockResolvedValueOnce(RENT_PAID_ONLY);

    it("looks for another proof once the chain lost the first one", async () => {
      givenLoss().mockResolvedValueOnce(provenBy("d2"));

      await expect(readRent(seam, "txA")).resolves.toEqual(provenBy("d2"));

      expect(readRentDelivery.mock.calls).toEqual([
        [RENT, { proven: ["d1"] }],
        [RENT, { claimedElsewhere: [] }],
      ]);
      expect(getRent("txA")).toMatchObject({ proofIds: ["d2"], claimedIds: ["d1", "d2"] });
    });

    it("looks for no other proof when the payment itself left the chain", async () => {
      readRentDelivery.mockResolvedValueOnce(RENT_PAYMENT_UNKNOWN);

      await expect(readRent(seam, "txA")).resolves.toEqual(RENT_PAYMENT_UNKNOWN);

      expect(readRentDelivery).toHaveBeenCalledTimes(1);
    });

    it("trusts a lost delegation again once the chain has it back", async () => {
      givenLoss().mockRejectedValueOnce(new Error("Tronify down"));
      await expect(readRent(seam, "txA")).rejects.toThrow("Tronify down");
      readRentDelivery.mockResolvedValueOnce(provenBy("d1"));

      await expect(readRent(seam, "txA")).resolves.toEqual(provenBy("d1"));
    });

    it("reads again from the newer proof, and never brings the older one back", async () => {
      const { reading, answer } = slowRead();
      givenLoss().mockResolvedValue(provenBy("d2"));
      await readRent(seam, "txA");

      answer(provenBy("d1"));

      await expect(reading).resolves.toEqual(provenBy("d2"));
      expect(readRentDelivery).toHaveBeenLastCalledWith(RENT, { proven: ["d2"] });
      expect(getRent("txA")).toMatchObject({ proofIds: ["d2"], claimedIds: ["d1", "d2"] });
    });

    it.each([
      ["is still looking for another proof", () => new Promise<RentDeliveryState>(() => {})],
      ["failed to look for another proof", () => Promise.reject(new Error("Tronify down"))],
    ])("drops an older delivered answer while a newer read %s", async (_label, search) => {
      const { reading, answer } = slowRead();
      givenLoss().mockImplementationOnce(search);
      const newer = readRent(seam, "txA").catch(() => {});
      await Promise.race([newer, new Promise(resolve => setTimeout(resolve))]);
      readRentDelivery.mockResolvedValue(RENT_PAID_ONLY);

      answer(provenBy("d1"));

      await expect(reading).resolves.toEqual(RENT_PAID_ONLY);
    });

    it("drops an older delivered answer when a newer read finds the same loss again", async () => {
      givenLoss();
      await readRent(seam, "txA");
      const { reading, answer } = slowRead();
      readRentDelivery.mockResolvedValue(RENT_PAID_ONLY);
      await readRent(seam, "txA");

      answer(provenBy("d1"));

      await expect(reading).resolves.toEqual(RENT_PAID_ONLY);
    });

    it("checks the newer proof when an older read tells the loss of the one before", async () => {
      const { reading, answer } = slowRead();
      givenLoss().mockResolvedValueOnce(provenBy("d2"));
      await readRent(seam, "txA");
      readRentDelivery.mockClear().mockResolvedValue(provenBy("d2"));

      answer(RENT_PAID_ONLY);

      await expect(reading).resolves.toEqual(provenBy("d2"));
      expect(readRentDelivery.mock.calls).toEqual([[RENT, { proven: ["d2"] }]]);
    });

    it("answers both of two reads that find the same loss, without a repeat", async () => {
      readRentDelivery.mockResolvedValue(RENT_PAID_ONLY);

      await expect(Promise.all([readRent(seam, "txA"), readRent(seam, "txA")])).resolves.toEqual([
        RENT_PAID_ONLY,
        RENT_PAID_ONLY,
      ]);

      expect(readRentDelivery).toHaveBeenCalledTimes(4);
    });

    it("drops the proof a search found when the chain lost something meanwhile", async () => {
      const search = deferredState();
      givenLoss().mockReturnValueOnce(search.promise);
      const reading = readRent(seam, "txA");
      await new Promise(resolve => setTimeout(resolve));
      readRentDelivery.mockResolvedValue(RENT_PAID_ONLY);
      await readRent(seam, "txA");

      search.resolve(provenBy("d2"));

      await expect(reading).resolves.toEqual(RENT_PAID_ONLY);
      expect(getRent("txA")).toMatchObject({ proofIds: ["d1"], claimedIds: ["d1", "d2"] });
    });

    it("gives no answer when the proof changes again during the second read", async () => {
      const first = slowRead();
      givenLoss().mockResolvedValueOnce(RENT_PAID_ONLY);
      await readRent(seam, "txA");
      const second = deferredState();
      readRentDelivery.mockReturnValueOnce(second.promise);
      first.answer(provenBy("d1"));
      await new Promise(resolve => setTimeout(resolve));
      givenLoss().mockResolvedValueOnce(provenBy("d2"));
      await readRent(seam, "txA");

      second.resolve(provenBy("d1"));

      await expect(first.reading).rejects.toThrow("changed while it was read");
    });

    it("isn't disturbed by a read that finds the same delegations", async () => {
      const { reading, answer } = slowRead();
      readRentDelivery.mockResolvedValueOnce(provenBy("d1"));
      await readRent(seam, "txA");
      readRentDelivery.mockClear();

      answer(provenBy("d1"));

      await expect(reading).resolves.toEqual(provenBy("d1"));
      expect(readRentDelivery).not.toHaveBeenCalled();
    });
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
    ["isn't seen", RENT_PAYMENT_UNKNOWN, []],
    ["isn't delivered", RENT_PAID_ONLY, []],
    ["is delivered but not settled", RENT_DELIVERED, ["delegation-1"]],
  ])("keeps the hold while the rent %s", async (_label, state, proofIds) => {
    payRent();
    readRentDelivery.mockResolvedValue(state);

    await refreshRentHold(seam, "acc-1");

    expect(readRentSettlement).toHaveBeenCalledWith(RENT, proofIds);
    expect(getRentHold("acc-1")).not.toBeNull();
  });

  it("ends the hold once the chain settles the rent", async () => {
    payRent();
    readRentSettlement.mockResolvedValue("settled");

    await refreshRentHold(seam, "acc-1");

    expect(getRentHold("acc-1")).toBeNull();
  });

  it("reads a delivery it already saw again, and settles on what proves it now", async () => {
    payRent();
    readRentDelivery.mockResolvedValueOnce(provenBy("d1"));
    await refreshRentHold(seam, "acc-1");
    readRentDelivery.mockResolvedValueOnce(RENT_PAID_ONLY).mockResolvedValueOnce(provenBy("d2"));
    readRentSettlement.mockResolvedValue("settled");

    await refreshRentHold(seam, "acc-1");

    expect(readRentSettlement).toHaveBeenLastCalledWith(RENT, ["d2"]);
    expect(getRentHold("acc-1")).toBeNull();
  });

  it.each([
    ["can be read", () => readRentDelivery.mockResolvedValue(RENT_PAYMENT_FAILED)],
    ["can't", () => readRentDelivery.mockRejectedValue(new Error("node down"))],
  ])("ends the hold of a failed payment, and says so, when the head %s", async (_label, given) => {
    payRent();
    given();
    readRentSettlement.mockResolvedValue("paymentFailed");
    const onPaymentFailed = jest.fn();

    await refreshRentHold(seam, "acc-1", onPaymentFailed);

    expect(onPaymentFailed).toHaveBeenCalledWith("txA");
    expect(getRentHold("acc-1")).toBeNull();
  });

  it("doesn't call a settled rent's payment failed", async () => {
    payRent();
    readRentSettlement.mockResolvedValue("settled");
    const onPaymentFailed = jest.fn();

    await refreshRentHold(seam, "acc-1", onPaymentFailed);

    expect(onPaymentFailed).not.toHaveBeenCalled();
  });

  it("keeps the hold when finalized data can't be read", async () => {
    payRent();
    readRentSettlement.mockRejectedValue(new Error("node down"));

    await expect(refreshRentHold(seam, "acc-1")).rejects.toThrow("node down");
    expect(getRentHold("acc-1")).not.toBeNull();
  });
});
