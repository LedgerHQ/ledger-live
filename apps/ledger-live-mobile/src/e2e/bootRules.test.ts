import { selectBootRules } from "./bootRules";

describe("selectBootRules", () => {
  it("asks for no mocks when there is neither a launch argument nor a preset", () => {
    expect(selectBootRules(undefined, undefined)).toBeUndefined();
    expect(selectBootRules(undefined, "")).toBeUndefined();
  });

  it("uses the bundle preset when the launch has no rules", () => {
    expect(selectBootRules(undefined, "observe")).toEqual([]);
  });

  it("lets a launch argument win over the bundle preset", () => {
    const rules = [{ url: "https://api.test/v1/assets" }];

    expect(selectBootRules(rules, "observe")).toBe(rules);
  });

  it("rejects a preset the bundle does not know", () => {
    expect(() => selectBootRules(undefined, "missing")).toThrow(/unknown bundle preset/);
  });
});
