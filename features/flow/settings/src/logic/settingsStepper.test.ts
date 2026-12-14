import { clampStepperValue, parseStepperDraft, roundToStep } from "./settingsStepper";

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

describe("a decimal step", () => {
  const multiplierBounds = { min: 0, max: 10 };

  it("rounds to the decimals of the step", () => {
    expect(roundToStep(1.6 + 0.1, 0.1)).toBe(1.7);
    expect(roundToStep(0.30000000000000004, 0.1)).toBe(0.3);
  });

  it("reads the decimals typed in the field", () => {
    expect(parseStepperDraft("2.5", 1.6, multiplierBounds, 0.1)).toBe(2.5);
    expect(parseStepperDraft("2.46", 1.6, multiplierBounds, 0.1)).toBe(2.5);
    expect(parseStepperDraft("12", 1.6, multiplierBounds, 0.1)).toBe(10);
  });

  it("reads a comma as the decimal separator, as some decimal keyboards type it", () => {
    expect(parseStepperDraft("2,5", 1.6, multiplierBounds, 0.1)).toBe(2.5);
  });

  it("keeps whole numbers for a whole step", () => {
    expect(parseStepperDraft("2.5", 1, multiplierBounds)).toBe(2);
  });
});
