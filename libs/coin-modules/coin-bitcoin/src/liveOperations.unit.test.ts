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

const hashesOf = (operations: { hash: string }[]) => operations.map(op => op.hash);

describe("selectLiveOperations", () => {
  it("keeps an unconfirmed operation past the expiry while the explorer still reports it", () => {
    const pending = operation("pending", 5 * HOUR);

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [pending],
      new Set(["pending"]),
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
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["original", "replacement"]);
    expect(hashesOf(balanceOperations)).toEqual(["replacement"]);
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
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["confirmed"]);
    expect(hashesOf(balanceOperations)).toEqual(["confirmed"]);
  });

  it("keeps a stale send the explorer reports over a newer rival it no longer reports", () => {
    const reported = operation("reported", 5 * HOUR, { inputs: ["shared-input-0"] });
    const evicted = operation("evicted", 4 * HOUR, { inputs: ["shared-input-0"] });

    const { historyOperations, balanceOperations } = selectLiveOperations(
      [reported, evicted],
      new Set(["reported"]),
      NOW,
      EXPIRY,
    );

    expect(hashesOf(historyOperations)).toEqual(["reported"]);
    expect(hashesOf(balanceOperations)).toEqual(["reported"]);
  });
});
