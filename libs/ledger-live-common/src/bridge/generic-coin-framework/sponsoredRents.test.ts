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
  dropRent,
  getLatestRent,
  getRent,
  getRentHold,
  holdRent,
  markRentSubmitted,
  persistRents,
  readRent,
  refreshRentHold,
  resetRentsForTests,
  setSignedTransfer,
  settleRent,
  subscribeRents,
  whenRentsRestored,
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

    await expect(refreshRentHold(seam, "acc-1")).resolves.toMatchObject({
      settlement: null,
      payment: { status: "paid" },
    });
    expect(getRentHold("acc-1")).not.toBeNull();
  });
});

describe("after a restart", () => {
  /** The app's storage, kept across a restart the test simulates with resetRentsForTests. */
  const appStorage = () => {
    let saved: unknown[] | undefined;
    return {
      read: jest.fn(async (): Promise<unknown> => saved),
      write: jest.fn(async (value: unknown[]) => {
        saved = value;
      }),
    };
  };

  const restart = async (storage: ReturnType<typeof appStorage>) => {
    // A restart comes after the writes queued before it.
    await new Promise(setImmediate);
    resetRentsForTests();
    await persistRents(storage);
  };

  let clock: jest.SpyInstance;
  beforeEach(() => {
    clock = jest.spyOn(Date, "now").mockReturnValue(RENT.terms.orderedAt + 60_000);
  });
  afterEach(() => clock.mockRestore());

  it("keeps the hold of an unsettled rent, with its amounts", async () => {
    const storage = appStorage();
    await persistRents(storage);
    payRent("txA");

    await restart(storage);

    expect(getRentHold("acc-1")).toMatchObject({
      rent: { paymentTxId: "txA", terms: { expectedEnergy: RENT.terms.expectedEnergy } },
      energyNeeded: 64_285n,
      settled: false,
    });
  });

  it("keeps a settled rent settled, so its delegations prove no other one", async () => {
    const storage = appStorage();
    await persistRents(storage);
    payRent("txA");
    readRentDelivery.mockResolvedValue(provenBy("d1"));
    await readRent(seam, "txA");
    settleRent("txA");

    await restart(storage);

    expect(getRentHold("acc-1")).toBeNull();
    expect(getRent("txA")).toMatchObject({ settled: true, claimedIds: ["d1"] });
  });

  it("ends a submit the restart cut, so the hold can be checked on chain", async () => {
    const storage = appStorage();
    await persistRents(storage);
    holdRent({ mainAccountId: "acc-1", rent: RENT, energyNeeded: 1n, transfer: null });

    await restart(storage);
    readRentSettlement.mockResolvedValue("settled");
    await refreshRentHold(seam, "acc-1");

    expect(getRentHold("acc-1")).toBeNull();
  });

  it("doesn't keep a signed transfer: only the flow that signed it may send it", async () => {
    const storage = appStorage();
    await persistRents(storage);
    payRent("txA");
    setSignedTransfer("txA", {
      txId: "txC",
      signedOperation: {} as SignedOperation,
      sent: null,
    });

    await restart(storage);

    expect(getRent("txA")?.signedTransfer).toBeNull();
  });

  it("keeps a rent held while the saved ones were read", async () => {
    let finishRead: (saved: unknown) => void = () => {};
    const earlier = appStorage();
    await persistRents(earlier);
    payRent("txOld", "acc-2");
    await new Promise(setImmediate);
    const saved = earlier.write.mock.calls.at(-1)?.[0];
    resetRentsForTests();
    const storage = {
      read: jest.fn(
        () =>
          new Promise<unknown>(resolve => {
            finishRead = resolve;
          }),
      ),
      write: jest.fn(async (_saved: unknown[]) => {}),
    };

    const restoring = persistRents(storage);
    payRent("txNew", "acc-1");
    finishRead(saved);
    await whenRentsRestored();
    await restoring;

    expect(getRentHold("acc-1")?.rent.paymentTxId).toBe("txNew");
    expect(getRentHold("acc-2")?.rent.paymentTxId).toBe("txOld");
    expect(JSON.stringify(storage.write.mock.calls.at(-1)?.[0])).toContain("txNew");
  });

  it("keeps a rent held while the saved ones were read as the account's latest", async () => {
    const storage = appStorage();
    await persistRents(storage);
    payRent("txOld");
    settleRent("txOld");
    await new Promise(setImmediate);
    resetRentsForTests();

    const restoring = persistRents(storage);
    payRent("txNew");
    await restoring;

    expect(getLatestRent("acc-1")?.rent.paymentTxId).toBe("txNew");
    expect(getRent("txOld")).toMatchObject({ settled: true });
  });

  it("adds what a second call reads to the rents already there", async () => {
    const storage = appStorage();
    await persistRents(storage);
    payRent("txA");

    await persistRents(storage);

    expect(getRentHold("acc-1")?.rent.paymentTxId).toBe("txA");
  });

  it("forgets a settled rent once its order and rental are over, but keeps an unsettled one", async () => {
    const storage = appStorage();
    await persistRents(storage);
    payRent("txSettled");
    settleRent("txSettled");
    payRent("txHeld", "acc-2");
    clock.mockReturnValue(RENT.terms.orderedAt + 8 * 24 * 60 * 60 * 1000);

    await restart(storage);

    expect(getRent("txSettled")).toBeNull();
    expect(getRentHold("acc-2")?.rent.paymentTxId).toBe("txHeld");
  });

  it("saves plain JSON the app's storage can keep", async () => {
    const storage = appStorage();
    await persistRents(storage);
    payRent("txA");

    const saved = storage.write.mock.calls.at(-1)?.[0];
    expect(JSON.parse(JSON.stringify(saved))).toEqual(saved);
  });

  it("refuses saved rents it can't read, rather than drop their hold", async () => {
    await expect(
      persistRents({ read: async () => "ciphertext", write: jest.fn(async () => {}) }),
    ).rejects.toThrow("The saved rents can't be read");
    await expect(whenRentsRestored()).rejects.toThrow("The saved rents can't be read");
  });

  describe("that can't be read", () => {
    const UNREADABLE_FOR_MS = 8 * 24 * 60 * 60 * 1000;
    /** Holds a value it can't read until something is written over it. */
    const unreadableStorage = (unreadable: () => Promise<unknown>) => {
      let saved: unknown[] | null = null;
      return {
        read: jest.fn(async (): Promise<unknown> => (saved === null ? unreadable() : saved)),
        write: jest.fn(async (value: unknown[]) => {
          saved = value;
        }),
      };
    };

    it("keeps refusing rents across restarts while a rent paid before could still land", async () => {
      const storage = unreadableStorage(async () => "ciphertext");
      await expect(persistRents(storage)).rejects.toThrow("The saved rents can't be read");

      clock.mockReturnValue(RENT.terms.orderedAt + 60_000 + UNREADABLE_FOR_MS - 1);
      resetRentsForTests();

      await expect(persistRents(storage)).rejects.toThrow("The saved rents can't be read");
      await expect(whenRentsRestored()).rejects.toThrow("The saved rents can't be read");
    });

    it("counts no rents once a rent paid before can no longer land, and saves again", async () => {
      const storage = unreadableStorage(() => Promise.reject(new SyntaxError("corrupt")));
      await expect(persistRents(storage)).rejects.toThrow("corrupt");

      clock.mockReturnValue(RENT.terms.orderedAt + 60_000 + UNREADABLE_FOR_MS);
      resetRentsForTests();
      await persistRents(storage);
      payRent("txA");
      await new Promise(setImmediate);

      resetRentsForTests();
      await persistRents(storage);
      expect(getRentHold("acc-1")?.rent.paymentTxId).toBe("txA");
    });

    it("waits no longer than that from now, whatever time it saved", async () => {
      const now = RENT.terms.orderedAt + 60_000;
      const storage = unreadableStorage(async () => [
        { $unreadableSince: now + UNREADABLE_FOR_MS },
      ]);
      await expect(persistRents(storage)).rejects.toThrow("The saved rents can't be read");

      clock.mockReturnValue(now + UNREADABLE_FOR_MS);

      await expect(whenRentsRestored()).resolves.toBeUndefined();
    });

    it("starts the wait again when the time it saved can't be read either", async () => {
      const storage = unreadableStorage(async () => [{ $unreadableSince: "soon" }]);
      await expect(persistRents(storage)).rejects.toThrow("The saved rents can't be read");

      expect(storage.write).toHaveBeenCalledWith([
        { $unreadableSince: RENT.terms.orderedAt + 60_000 },
      ]);
    });

    it("lets the running app rent again once that time is over, without a restart", async () => {
      const storage = unreadableStorage(async () => "ciphertext");
      await expect(persistRents(storage)).rejects.toThrow("The saved rents can't be read");

      clock.mockReturnValue(RENT.terms.orderedAt + 60_000 + UNREADABLE_FOR_MS);

      await expect(whenRentsRestored()).resolves.toBeUndefined();
    });
  });
});

describe("saving a hold before its payment", () => {
  const holdOf = (paymentTxId: string) =>
    holdRent({
      mainAccountId: "acc-1",
      rent: { ...RENT, paymentTxId },
      energyNeeded: 64_285n,
      transfer: null,
    });

  /** A storage whose writes land only when the test lets them. */
  const slowStorage = () => {
    const pending: Array<{ saved: unknown[]; land: () => void; fail: (e: Error) => void }> = [];
    const storage = {
      read: jest.fn(async (): Promise<unknown> => undefined),
      write: jest.fn(
        (saved: unknown[]) =>
          new Promise<void>((land, fail) => {
            pending.push({ saved, land: () => land(), fail });
          }),
      ),
    };
    return { storage, pending };
  };

  it("resolves once the hold is written, and holds the account before that", async () => {
    const { storage, pending } = slowStorage();
    await persistRents(storage).catch(() => {});
    pending.splice(0).forEach(write => write.land());
    let saved = false;

    const held = holdOf("txA").then(() => {
      saved = true;
    });
    await new Promise(setImmediate);

    expect(getRentHold("acc-1")?.rent.paymentTxId).toBe("txA");
    expect(saved).toBe(false);
    pending[0].land();
    await held;
    expect(saved).toBe(true);
  });

  it("rejects when the hold can't be written", async () => {
    const { storage, pending } = slowStorage();
    await persistRents(storage).catch(() => {});
    pending.splice(0).forEach(write => write.land());

    const held = holdOf("txA");
    await new Promise(setImmediate);
    pending[0].fail(new Error("disk full"));

    await expect(held).rejects.toThrow("disk full");
  });

  it("starts a write only once the one before it settled, so an older one never lands last", async () => {
    const { storage, pending } = slowStorage();
    await persistRents(storage).catch(() => {});
    pending.splice(0).forEach(write => write.land());

    void holdOf("txA");
    void holdOf("txB");
    await new Promise(setImmediate);
    expect(storage.write).toHaveBeenCalledTimes(2);

    pending[0].land();
    await new Promise(setImmediate);
    expect(storage.write).toHaveBeenCalledTimes(3);
    expect(pending[1].saved).toHaveLength(2);
  });

  it("frees the account when the hold is dropped: nothing was paid", () => {
    void holdOf("txA");

    dropRent("txA");

    expect(getRentHold("acc-1")).toBeNull();
    expect(getRent("txA")).toBeNull();
  });
});
