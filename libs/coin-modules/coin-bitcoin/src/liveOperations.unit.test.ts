import { selectLiveOperations } from "./liveOperations";

const HOUR = 60 * 60 * 1000;
const EXPIRY = 2 * HOUR;
const NOW = Date.parse("2026-12-07T12:00:00Z");

const operation = (
  hash: string,
  ageMs: number,
  {
    blockHeight = null,
    inputs = [`${hash}-input-0`],
  }: { blockHeight?: number | null; inputs?: string[] } = {},
) => ({
  hash,
  date: new Date(NOW - ageMs).toISOString(),
  blockHeight,
  extra: { inputs },
});

const NO_ACCOUNT_INPUTS = new Set<string>();

const hashesOf = (operations: { hash: string }[]) => operations.map(op => op.hash);

describe("selectLiveOperations", () => {
  it("keeps an unconfirmed operation past the expiry while the explorer still reports it", () => {
    const pending = operation("pending", 5 * HOUR);

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [pending],
      new Set(["pending"]),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["pending"]);
    expect(hashesOf(balanceOperations)).toEqual(["pending"]);
  });

  it("drops an unconfirmed operation past the expiry once the explorer no longer reports it", () => {
    const evicted = operation("evicted", 5 * HOUR);

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [evicted],
      new Set(),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(historyOperations).toEqual([]);
    expect(balanceOperations).toEqual([]);
  });

  it("keeps a recent unconfirmed operation the explorer does not report yet", () => {
    const justBroadcast = operation("just-broadcast", 10 * 60 * 1000);

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [justBroadcast],
      new Set(),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["just-broadcast"]);
    expect(hashesOf(balanceOperations)).toEqual(["just-broadcast"]);
  });

  it("keeps confirmed operations whatever their age and whether the explorer reports them", () => {
    const confirmed = operation("confirmed", 30 * 24 * HOUR, { blockHeight: 100 });

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [confirmed],
      new Set(),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["confirmed"]);
    expect(hashesOf(balanceOperations)).toEqual(["confirmed"]);
  });

  it("drops a stale speed-up original from the history and keeps its unconfirmed replacement", () => {
    const original = operation("original", 5 * HOUR, { inputs: ["shared-input-0"] });
    const replacement = operation("replacement", 4 * HOUR, { inputs: ["shared-input-0"] });

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [original, replacement],
      new Set(["original", "replacement"]),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["replacement"]);
    expect(hashesOf(balanceOperations)).toEqual(["replacement"]);
  });

  it("shows both a recent speed-up original and its replacement until one is confirmed", () => {
    const original = operation("original", 30 * 60 * 1000, { inputs: ["shared-input-0"] });
    const replacement = operation("replacement", 10 * 60 * 1000, { inputs: ["shared-input-0"] });

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [original, replacement],
      new Set(["original", "replacement"]),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["original", "replacement"]);
    expect(hashesOf(balanceOperations)).toEqual(["replacement"]);
  });

  it("counts the rival the explorer still reports over a newer one it stopped reporting", () => {
    const reported = operation("reported", 30 * 60 * 1000, { inputs: ["shared-input-0"] });
    const evicted = operation("evicted", 10 * 60 * 1000, { inputs: ["shared-input-0"] });

    const { balanceOperations } = selectLiveOperations(
      [reported, evicted],
      new Set(["reported"]),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(hashesOf(balanceOperations)).toEqual(["reported"]);
  });

  it("drops an unconfirmed operation whose input a confirmed operation spent", () => {
    const confirmed = operation("confirmed", 6 * HOUR, {
      blockHeight: 100,
      inputs: ["shared-input-0"],
    });
    const conflicting = operation("conflicting", 5 * HOUR, { inputs: ["shared-input-0"] });

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [confirmed, conflicting],
      new Set(["confirmed", "conflicting"]),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["confirmed"]);
    expect(hashesOf(balanceOperations)).toEqual(["confirmed"]);
  });

  describe("descendants of a dropped transaction", () => {
    const confirmedReplacement = operation("confirmed-replacement", 2 * HOUR, {
      blockHeight: 100,
      inputs: ["funding-1", "funding-2"],
    });
    const replacedOriginal = operation("replaced-original", 3 * HOUR, {
      inputs: ["funding-1", "funding-2"],
    });
    const orphanedChild = operation("orphaned-child", 2 * HOUR, {
      inputs: ["replaced-original-0", "replaced-original-1"],
    });
    const orphanedGrandchild = operation("orphaned-grandchild", HOUR, {
      inputs: ["orphaned-child-0"],
    });
    const everyHashReported = new Set([
      "confirmed-replacement",
      "replaced-original",
      "orphaned-child",
      "orphaned-grandchild",
    ]);

    it("drops the children and grandchildren of a transaction a confirmed one superseded", () => {
      const { historyOperations, balanceOperations, orphanedHashes } = selectLiveOperations(
        [confirmedReplacement, replacedOriginal, orphanedChild, orphanedGrandchild],
        everyHashReported,
        NO_ACCOUNT_INPUTS,
        NOW,
        EXPIRY,
      );

      expect(hashesOf(historyOperations)).toEqual(["confirmed-replacement"]);
      expect(hashesOf(balanceOperations)).toEqual(["confirmed-replacement"]);
      expect([...orphanedHashes].sort()).toEqual(["orphaned-child", "orphaned-grandchild"]);
    });

    it("drops the child of a speed-up original once its replacement is the one kept", () => {
      const original = operation("original", 30 * 60 * 1000, { inputs: ["shared-input-0"] });
      const speedUp = operation("speed-up", 10 * 60 * 1000, { inputs: ["shared-input-0"] });
      const childOfOriginal = operation("child-of-original", 20 * 60 * 1000, {
        inputs: ["original-1"],
      });

      const { balanceOperations, orphanedHashes } = selectLiveOperations(
        [original, speedUp, childOfOriginal],
        new Set(["original", "speed-up", "child-of-original"]),
        NO_ACCOUNT_INPUTS,
        NOW,
        EXPIRY,
      );

      expect(hashesOf(balanceOperations)).toEqual(["speed-up"]);
      expect([...orphanedHashes]).toEqual(["child-of-original"]);
    });

    it("keeps a pending send that spends the change of another live pending send", () => {
      const firstSend = operation("first-send", 5 * HOUR, { inputs: ["funding-0"] });
      const chainedSend = operation("chained-send", 4 * HOUR, { inputs: ["first-send-1"] });

      const { historyOperations, balanceOperations, orphanedHashes } = selectLiveOperations(
        [firstSend, chainedSend],
        new Set(["first-send", "chained-send"]),
        NO_ACCOUNT_INPUTS,
        NOW,
        EXPIRY,
      );

      expect(hashesOf(historyOperations)).toEqual(["first-send", "chained-send"]);
      expect(hashesOf(balanceOperations)).toEqual(["first-send", "chained-send"]);
      expect(orphanedHashes.size).toBe(0);
    });
  });

  describe("superseded originals", () => {
    it("drops an original once a newer replacement spends only part of its inputs", () => {
      const replacement = operation("replacement", 3 * HOUR, { inputs: ["shared-0"] });
      const original = operation("original", 4 * HOUR, { inputs: ["shared-0", "extra-0"] });

      const { historyOperations, balanceOperations } = selectLiveOperations(
        [replacement, original],
        new Set(["replacement", "original"]),
        NO_ACCOUNT_INPUTS,
        NOW,
        EXPIRY,
      );

      expect(hashesOf(historyOperations)).toEqual(["replacement"]);
      expect(hashesOf(balanceOperations)).toEqual(["replacement"]);
    });

    it("drops the child of an original that a replacement superseded on part of its inputs", () => {
      const replacement = operation("replacement", 3 * HOUR, { inputs: ["shared-0"] });
      const original = operation("original", 4 * HOUR, { inputs: ["shared-0", "extra-0"] });
      const child = operation("child", 3.5 * HOUR, { inputs: ["original-1"] });

      const { balanceOperations, orphanedHashes } = selectLiveOperations(
        [replacement, child, original],
        new Set(["replacement", "child", "original"]),
        NO_ACCOUNT_INPUTS,
        NOW,
        EXPIRY,
      );

      expect(hashesOf(balanceOperations)).toEqual(["replacement"]);
      expect([...orphanedHashes]).toEqual(["child"]);
    });
  });

  it("keeps an original whose only rival lost an input to a confirmed transaction", () => {
    const original = operation("original", 30 * 60 * 1000, { inputs: ["x-0"] });
    const invalidatedReplacement = operation("invalidated-replacement", 20 * 60 * 1000, {
      inputs: ["y-0", "x-0"],
    });
    const confirmedSpend = operation("confirmed-spend", 10 * 60 * 1000, {
      blockHeight: 90,
      inputs: ["y-0"],
    });

    const { balanceOperations, orphanedHashes } = selectLiveOperations(
      [original, invalidatedReplacement, confirmedSpend],
      new Set(["original", "invalidated-replacement", "confirmed-spend"]),
      NO_ACCOUNT_INPUTS,
      NOW,
      EXPIRY,
    );

    expect(hashesOf(balanceOperations)).toEqual(["original", "confirmed-spend"]);
    expect(orphanedHashes.size).toBe(0);
  });

  describe("transactions spending a transaction missing from the history", () => {
    it("drops a pending transaction whose own input spends a transaction the account does not know", () => {
      const replacement = operation("replacement", 3 * HOUR, {
        blockHeight: 90,
        inputs: ["funding-0"],
      });
      const childOfForgottenOriginal = operation("child", 3 * HOUR, {
        inputs: ["forgotten-original-1"],
      });

      const { historyOperations, balanceOperations, orphanedHashes } = selectLiveOperations(
        [replacement, childOfForgottenOriginal],
        new Set(["replacement", "child"]),
        new Set(["forgotten-original-1"]),
        NOW,
        EXPIRY,
      );

      expect(hashesOf(historyOperations)).toEqual(["replacement"]);
      expect(hashesOf(balanceOperations)).toEqual(["replacement"]);
      expect([...orphanedHashes]).toEqual(["child"]);
    });

    it("keeps a PayJoin send whose other party's inputs spend transactions the account does not know", () => {
      const funding = operation("funding", 5 * HOUR, { blockHeight: 80 });
      const payJoin = operation("payjoin", 3 * HOUR, {
        inputs: ["funding-0", "other-party-tx-0"],
      });

      const { balanceOperations, orphanedHashes } = selectLiveOperations(
        [payJoin, funding],
        new Set(["payjoin", "funding"]),
        new Set(["funding-0"]),
        NOW,
        EXPIRY,
      );

      expect(hashesOf(balanceOperations)).toEqual(["payjoin", "funding"]);
      expect(orphanedHashes.size).toBe(0);
    });

    it("keeps a pending receive whose sender's transactions are not in the history", () => {
      const receive = operation("receive", 3 * HOUR, { inputs: ["sender-tx-0"] });

      const { balanceOperations, orphanedHashes } = selectLiveOperations(
        [receive],
        new Set(["receive"]),
        NO_ACCOUNT_INPUTS,
        NOW,
        EXPIRY,
      );

      expect(hashesOf(balanceOperations)).toEqual(["receive"]);
      expect(orphanedHashes.size).toBe(0);
    });
  });

  describe("review regressions", () => {
    it("keeps a send whose funding the explorer reports although the merge left it out", () => {
      const send = operation("send", 30 * 60 * 1000, { inputs: ["funding-0"] });

      const { balanceOperations, orphanedHashes } = selectLiveOperations(
        [send],
        new Set(["send", "funding"]),
        new Set(["funding-0"]),
        NOW,
        EXPIRY,
      );

      expect(hashesOf(balanceOperations)).toEqual(["send"]);
      expect(orphanedHashes.size).toBe(0);
    });

    it("hides both attempts of a child once its parent is replaced", () => {
      const parent = operation("parent", 50 * 60 * 1000, { inputs: ["funding-0"] });
      const parentSpeedUp = operation("parent-speed-up", 40 * 60 * 1000, {
        inputs: ["funding-0"],
      });
      const child = operation("child", 30 * 60 * 1000, { inputs: ["parent-1"] });
      const childSpeedUp = operation("child-speed-up", 20 * 60 * 1000, { inputs: ["parent-1"] });

      const { historyOperations, balanceOperations, orphanedHashes } = selectLiveOperations(
        [childSpeedUp, child, parentSpeedUp, parent],
        new Set(["child-speed-up", "child", "parent-speed-up", "parent"]),
        NO_ACCOUNT_INPUTS,
        NOW,
        EXPIRY,
      );

      expect(hashesOf(balanceOperations)).toEqual(["parent-speed-up"]);
      expect(hashesOf(historyOperations)).toEqual(["parent-speed-up", "parent"]);
      expect([...orphanedHashes].sort()).toEqual(["child", "child-speed-up"]);
    });

    it("keeps an original whose only newer rival spends a replaced transaction", () => {
      const parent = operation("parent", 50 * 60 * 1000, { inputs: ["funding-0"] });
      const parentSpeedUp = operation("parent-speed-up", 40 * 60 * 1000, {
        inputs: ["funding-0"],
      });
      const original = operation("original", 30 * 60 * 1000, { inputs: ["x-0"] });
      const orphanedRival = operation("orphaned-rival", 20 * 60 * 1000, {
        inputs: ["x-0", "parent-1"],
      });

      const { balanceOperations, orphanedHashes } = selectLiveOperations(
        [orphanedRival, original, parentSpeedUp, parent],
        new Set(["orphaned-rival", "original", "parent-speed-up", "parent"]),
        NO_ACCOUNT_INPUTS,
        NOW,
        EXPIRY,
      );

      expect(hashesOf(balanceOperations)).toEqual(["original", "parent-speed-up"]);
      expect([...orphanedHashes]).toEqual(["orphaned-rival"]);
    });
  });
});
