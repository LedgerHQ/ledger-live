import { clampStepperValue, parseStepperDraft } from "./settingsStepper";

const bounds = { min: 1, max: 6 };

describe("clampStepperValue", () => {
  it.each([
    [0, 1],
    [1, 1],
    [4, 4],
    [6, 6],
    [9, 6],
  ])("keeps %i in bounds as %i", (value, expected) => {
    expect(clampStepperValue(value, bounds)).toBe(expected);
  });
});

describe("parseStepperDraft", () => {
  it("returns the typed number", () => {
    expect(parseStepperDraft("5", 2, bounds)).toBe(5);
  });

  it("keeps the typed number in bounds", () => {
    expect(parseStepperDraft("42", 2, bounds)).toBe(6);
    expect(parseStepperDraft("-3", 2, bounds)).toBe(1);
  });

  it.each(["", "abc"])("returns the current value for %p", draft => {
    expect(parseStepperDraft(draft, 2, bounds)).toBe(2);
  });
});
