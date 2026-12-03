export type StepperBounds = Readonly<{ min: number; max: number }>;

export function clampStepperValue(value: number, { min, max }: StepperBounds): number {
  return Math.min(max, Math.max(min, value));
}

/** The value typed in the stepper field, kept in bounds; `current` when the text is not a number. */
export function parseStepperDraft(draft: string, current: number, bounds: StepperBounds): number {
  const typed = Number.parseInt(draft, 10);
  return Number.isNaN(typed) ? current : clampStepperValue(typed, bounds);
}
