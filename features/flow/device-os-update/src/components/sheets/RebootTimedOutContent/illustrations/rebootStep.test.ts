import { stepOpacity } from "./rebootStep";

describe("stepOpacity", () => {
  it("shows every step when no step is active", () => {
    expect(stepOpacity(1, undefined)).toBe(1);
    expect(stepOpacity(2, undefined)).toBe(1);
  });

  it("dims the steps that are not active", () => {
    expect(stepOpacity(1, 1)).toBe(1);
    expect(stepOpacity(2, 1)).toBeLessThan(1);
    expect(stepOpacity(1, 2)).toBeLessThan(1);
  });
});
