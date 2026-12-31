import { isSameNavigation } from "./isSameNavigation";

describe("isSameNavigation", () => {
  it("is true for equal navigations held in different objects", () => {
    expect(
      isSameNavigation(
        { tabs: ["a", "b"], active: "a", split: "b" },
        { tabs: ["a", "b"], active: "a", split: "b" },
      ),
    ).toBe(true);
  });

  it.each([
    ["another active tool", { tabs: ["a", "b"], active: "b" }],
    ["another split tool", { tabs: ["a", "b"], active: "a", split: "b" }],
    ["another tab order", { tabs: ["b", "a"], active: "a" }],
    ["fewer tabs", { tabs: ["a"], active: "a" }],
  ])("is false for %s", (_, other) => {
    expect(isSameNavigation({ tabs: ["a", "b"], active: "a" }, other)).toBe(false);
  });
});
