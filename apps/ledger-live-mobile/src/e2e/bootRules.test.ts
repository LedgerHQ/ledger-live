import { mocksCountervalues, selectBootMocks } from "./bootRules";

describe("selectBootMocks", () => {
  it("asks for no mocks when there is neither a launch argument nor a preset", () => {
    expect(selectBootMocks(undefined, undefined)).toBeUndefined();
    expect(selectBootMocks(undefined, "")).toBeUndefined();
  });

  it("serves the smoke handlers when only the bundle preset asks for mocks", () => {
    expect(selectBootMocks(undefined, "smoke")).toEqual({ kind: "smoke-handlers" });
  });

  it("lets a launch argument win over the bundle preset", () => {
    const rules = [{ url: "https://api.test/v1/assets" }];

    expect(selectBootMocks(rules, "smoke")).toEqual({ kind: "launch-rules", rules });
  });

  it("rejects a preset the bundle does not know", () => {
    expect(() => selectBootMocks(undefined, "missing")).toThrow(/unknown bundle preset/);
  });
});

describe("mocksCountervalues", () => {
  it("is on for the smoke preset only", () => {
    expect(mocksCountervalues("smoke")).toBe(true);
    expect(mocksCountervalues(undefined)).toBe(false);
    expect(mocksCountervalues("")).toBe(false);
  });
});
