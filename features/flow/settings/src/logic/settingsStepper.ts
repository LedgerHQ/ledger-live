export type StepperBounds = Readonly<{ min: number; max: number }>;

export function clampStepperValue(value: number, { min, max }: StepperBounds): number {
  return Math.min(max, Math.max(min, value));
}

function decimalsOf(step: number): number {
  const [, decimals = ""] = String(step).split(".");
  return decimals.length;
}

/** Rounds to the decimals of the step: 1.6 + 0.1 gives 1.7, not 1.7000000000000002. */
export function roundToStep(value: number, step: number): number {
  return Number(value.toFixed(decimalsOf(step)));
}

/** The value typed in the stepper field, kept in bounds; `current` when the text is not a number. */
export function parseStepperDraft(
  draft: string,
  current: number,
  bounds: StepperBounds,
  step = 1,
): number {
  const withDecimalPoint = draft.replace(",", ".");
  const typed = Number.isInteger(step)
    ? Number.parseInt(withDecimalPoint, 10)
    : Number.parseFloat(withDecimalPoint);
  return Number.isNaN(typed) ? current : clampStepperValue(roundToStep(typed, step), bounds);
}
