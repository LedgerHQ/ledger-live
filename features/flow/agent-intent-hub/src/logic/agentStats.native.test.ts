import { acceptedPercent, hasLowAcceptance } from "./agentStats";

describe("agentStats", () => {
  it("should round the share of accepted intents", () => {
    expect(acceptedPercent({ total: 30, approved: 1, rejected: 20 })).toBe(3);
  });

  it("should give 0 when the agent has no intent", () => {
    expect(acceptedPercent({ total: 0, approved: 0, rejected: 0 })).toBe(0);
  });

  it("should flag a low acceptance rate", () => {
    expect(hasLowAcceptance({ total: 30, approved: 1, rejected: 20 })).toBe(true);
  });

  it("should flag a rate that only rounds up to the threshold", () => {
    expect(hasLowAcceptance({ total: 1000, approved: 499, rejected: 501 })).toBe(true);
  });

  it("should not flag a rate at the threshold", () => {
    expect(hasLowAcceptance({ total: 1000, approved: 500, rejected: 500 })).toBe(false);
  });

  it("should not flag an agent without intents", () => {
    expect(hasLowAcceptance({ total: 0, approved: 0, rejected: 0 })).toBe(false);
  });

  it("should not flag a good acceptance rate", () => {
    expect(hasLowAcceptance({ total: 10, approved: 8, rejected: 2 })).toBe(false);
  });
});
