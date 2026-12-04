import { acceptedPercent } from "./agentStats";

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
