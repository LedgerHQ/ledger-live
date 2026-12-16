import { acceptedPercent, hasHistory } from "./agentStats";

describe("acceptedPercent", () => {
  it("should leave pending proposals out of the rate", () => {
    expect(acceptedPercent({ total: 30, approved: 6, rejected: 2 })).toBe(75);
  });

  it("should have no rate when no proposal was decided", () => {
    expect(acceptedPercent({ total: 5, approved: 0, rejected: 0 })).toBeUndefined();
  });

  it("should not round up to 100 while a proposal was rejected", () => {
    expect(acceptedPercent({ total: 1000, approved: 999, rejected: 1 })).toBe(99);
  });

  it("should not round down to 0 while a proposal was approved", () => {
    expect(acceptedPercent({ total: 1000, approved: 1, rejected: 999 })).toBe(1);
  });
});

describe("hasHistory", () => {
  const allPendingLoaded = { loadedCount: 2, hasMore: false };

  it("should have a history once a proposal was approved or rejected", () => {
    expect(hasHistory({ total: 1, approved: 1, rejected: 0 }, allPendingLoaded)).toBe(true);
    expect(hasHistory({ total: 1, approved: 0, rejected: 1 }, allPendingLoaded)).toBe(true);
  });

  it("should have a history when an intent left the pending list without a decision", () => {
    expect(hasHistory({ total: 3, approved: 0, rejected: 0 }, allPendingLoaded)).toBe(true);
  });

  it("should have no history while every intent is still pending", () => {
    expect(hasHistory({ total: 2, approved: 0, rejected: 0 }, allPendingLoaded)).toBe(false);
  });

  it("should have no history before the agent proposed anything", () => {
    expect(
      hasHistory({ total: 0, approved: 0, rejected: 0 }, { loadedCount: 0, hasMore: false }),
    ).toBe(false);
  });

  it("should not count pending intents it has not loaded yet as history", () => {
    expect(
      hasHistory({ total: 80, approved: 0, rejected: 0 }, { loadedCount: 50, hasMore: true }),
    ).toBe(false);
  });
});
