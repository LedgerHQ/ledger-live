import { compareText } from "./ordering.mts";

describe("compareText", () => {
  it("should order by code unit whatever the locale", () => {
    expect(["b", "a", "B", "a"].sort(compareText)).toEqual(["B", "a", "a", "b"]);
  });

  it("should return 0 for equal strings", () => {
    expect(compareText("same", "same")).toBe(0);
  });
});
