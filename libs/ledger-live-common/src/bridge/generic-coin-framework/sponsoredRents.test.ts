import { mockPendingEnergyRent } from "@domain/entity-pending-energy-rent/schema.mock";
import type { SignedOperation } from "@ledgerhq/types-live";
import {
  RENT,
  RENT_DELIVERED,
  RENT_PAID_ONLY,
  RENT_PAYMENT_FAILED,
  RENT_PAYMENT_UNKNOWN,
} from "../../flows/send/sponsored/fixtures/rent";
import { fakeRentStorage } from "../../flows/send/sponsored/fixtures/rentStorage";
import type { RentDeliveryState, SponsoredCoinApi } from "./sponsored";
import {
  RENT_SAVE_TIMEOUT_MS,
  areRentsLoaded,
  dropRent,
  getLatestRentTxId,
  getRent,
  getRentHold,
  holdRent,
  isRentingBlocked,
  loadRents,
  markRentSubmitted,
  readRent,
  refreshRentHold,
  resetRentsForTests,
  saveHeldRents,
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
    holdRent({ mainAccountId: "acc-1", rent: RENT, transfer: null });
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
    expect(getLatestRentTxId("acc-1")).toBeNull();
    payRent("txA");
    payRent("txB");
    payRent("txOther", "acc-2");
    settleRent("txB");

    expect(getLatestRentTxId("acc-1")).toBe("txB");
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
    holdRent({ mainAccountId: "acc-1", rent: RENT, transfer: null });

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

  it("ends the hold of a payment that was never made, and says so", async () => {
    payRent();
    readRentDelivery.mockResolvedValue(RENT_PAYMENT_UNKNOWN);
    readRentSettlement.mockResolvedValue("neverPaid");
    const onRentUnpaid = jest.fn();

    await refreshRentHold(seam, "acc-1", onRentUnpaid);

    expect(onRentUnpaid).toHaveBeenCalledWith("txA");
    expect(getRentHold("acc-1")).toBeNull();
  });

  it.each([
    ["can be read", () => readRentDelivery.mockResolvedValue(RENT_PAYMENT_FAILED)],
    ["can't", () => readRentDelivery.mockRejectedValue(new Error("node down"))],
  ])("ends the hold of a failed payment, and says so, when the head %s", async (_label, given) => {
    payRent();
    given();
    readRentSettlement.mockResolvedValue("paymentFailed");
    const onRentUnpaid = jest.fn();

    await refreshRentHold(seam, "acc-1", onRentUnpaid);

    expect(onRentUnpaid).toHaveBeenCalledWith("txA");
    expect(getRentHold("acc-1")).toBeNull();
  });

  it("doesn't call a settled rent's payment failed", async () => {
    payRent();
    readRentSettlement.mockResolvedValue("settled");
    const onRentUnpaid = jest.fn();

    await refreshRentHold(seam, "acc-1", onRentUnpaid);

    expect(onRentUnpaid).not.toHaveBeenCalled();
  });

  it("keeps the hold when finalized data can't be read", async () => {
    payRent();
    readRentSettlement.mockRejectedValue(new Error("node down"));

    await expect(refreshRentHold(seam, "acc-1")).rejects.toThrow("node down");
    expect(getRentHold("acc-1")).not.toBeNull();
  });
});

describe("the saved rents", () => {
  const paymentIds = (saved: unknown) =>
    (saved as { paymentTxId: string }[]).map(({ paymentTxId }) => paymentTxId);
  const flushSaves = () => new Promise(resolve => setTimeout(resolve));

  /** What the next run of the app finds. */
  const restart = async (disk: ReturnType<typeof fakeRentStorage>) => {
    resetRentsForTests(null);
    await loadRents(disk);
  };

  it("block every account until they're loaded", async () => {
    resetRentsForTests(null);
    const listener = jest.fn();
    subscribeRents(listener);
    expect(areRentsLoaded()).toBe(false);
    expect(isRentingBlocked("acc-1")).toBe(true);

    await loadRents(fakeRentStorage());

    expect(isRentingBlocked("acc-1")).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("hold their account again after a restart, until the chain settles them", async () => {
    const disk = fakeRentStorage();
    resetRentsForTests(disk);
    payRent("txA");
    await saveHeldRents();

    await restart(disk);

    expect(getRent("txA")).toMatchObject({
      mainAccountId: "acc-1",
      rent: { ...RENT, paymentTxId: "txA" },
      transfer: null,
      submitting: false,
      settled: false,
    });
    expect(getLatestRentTxId("acc-1")).toBe("txA");
    expect(isRentingBlocked("acc-1")).toBe(true);
    expect(isRentingBlocked("acc-2")).toBe(false);

    readRentSettlement.mockResolvedValue("settled");
    await refreshRentHold(seam, "acc-1");
    await flushSaves();

    expect(isRentingBlocked("acc-1")).toBe(false);
    expect(disk.saved()).toEqual([]);
  });

  it("never replace a rent already in memory, and load once", async () => {
    const load = jest.fn(async () => [
      mockPendingEnergyRent({ mainAccountId: "acc-1", paymentTxId: "txA" }),
    ]);
    const disk = { ...fakeRentStorage(), load };
    await restart(disk);
    const signed = { txId: "txC", signedOperation: {} as SignedOperation, sent: null };
    setSignedTransfer("txA", signed);

    await loadRents(disk);

    expect(load).toHaveBeenCalledTimes(1);
    expect(getRent("txA")?.signedTransfer).toBe(signed);
  });

  it("keep the rent in memory when a slower load ends after it changed", async () => {
    const saved = [mockPendingEnergyRent({ paymentTxId: "txA" })];
    let answer!: (saved: unknown) => void;
    const slow = { ...fakeRentStorage(), load: () => new Promise(resolve => (answer = resolve)) };
    resetRentsForTests(null);
    const slowLoad = loadRents(slow);
    await loadRents(fakeRentStorage(saved));
    settleRent("txA");

    answer(saved);
    await slowLoad;

    expect(getRent("txA")).toMatchObject({ settled: true });
  });

  it.each([
    ["are encrypted", "U2FsdGVkX1"],
    ["hold one that can't be read", [mockPendingEnergyRent(), { paymentTxId: "txB" }]],
  ])("keep every account blocked, and aren't overwritten, when they %s", async (_label, saved) => {
    const onSave = jest.fn();
    const disk = fakeRentStorage(saved, onSave);
    resetRentsForTests(null);

    await expect(loadRents(disk)).rejects.toThrow();
    await expect(saveHeldRents()).rejects.toThrow("aren't loaded");

    expect(isRentingBlocked("acc-1")).toBe(true);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("can be loaded again after a read that failed", async () => {
    const load = jest.fn().mockRejectedValueOnce(new Error("locked")).mockResolvedValue(undefined);
    const disk = { ...fakeRentStorage(), load };
    resetRentsForTests(null);
    await expect(loadRents(disk)).rejects.toThrow("locked");

    await loadRents(disk);

    expect(areRentsLoaded()).toBe(true);
  });

  it("include both of two rents saved at once", async () => {
    const disk = fakeRentStorage();
    resetRentsForTests(disk);
    payRent("txA", "acc-1");
    const first = saveHeldRents();
    payRent("txB", "acc-2");

    await Promise.all([first, saveHeldRents()]);

    expect(paymentIds(disk.saved())).toEqual(["txA", "txB"]);
  });

  it.each([
    ["a settled", settleRent],
    ["a dropped", dropRent],
  ])("leave out %s one", async (_label, end) => {
    const disk = fakeRentStorage();
    resetRentsForTests(disk);
    payRent("txA", "acc-1");
    payRent("txB", "acc-2");
    await saveHeldRents();

    end("txA");
    await flushSaves();

    expect(paymentIds(disk.saved())).toEqual(["txB"]);
  });

  it("are written one list at a time, even after a write that took too long", async () => {
    jest.useFakeTimers();
    try {
      const releases: (() => void)[] = [];
      const disk = fakeRentStorage(undefined, () => new Promise(resolve => releases.push(resolve)));
      resetRentsForTests(disk);
      payRent("txA", "acc-1");
      const late = saveHeldRents().catch(error => error);
      await jest.advanceTimersByTimeAsync(RENT_SAVE_TIMEOUT_MS);
      expect(await late).toMatchObject({ message: "Saving the held rents took too long" });

      payRent("txB", "acc-2");
      const next = saveHeldRents();
      await jest.advanceTimersByTimeAsync(0);
      expect(releases).toHaveLength(1);
      releases[0]();
      await jest.advanceTimersByTimeAsync(0);
      expect(releases).toHaveLength(2);
      releases[1]();
      await next;

      expect(paymentIds(disk.saved())).toEqual(["txA", "txB"]);
    } finally {
      jest.useRealTimers();
    }
  });

  it("keep a rent whose settlement couldn't be saved, for the next run to settle again", async () => {
    const onSave = jest.fn();
    const disk = fakeRentStorage(undefined, onSave);
    resetRentsForTests(disk);
    payRent("txA");
    await saveHeldRents();
    onSave.mockRejectedValueOnce(new Error("disk full"));

    settleRent("txA");
    await flushSaves();
    await restart(disk);

    expect(getRentHold("acc-1")?.rent.paymentTxId).toBe("txA");
  });
});
