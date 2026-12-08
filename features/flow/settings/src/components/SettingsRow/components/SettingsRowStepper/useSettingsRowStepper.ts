import { useCallback, useState } from "react";
import {
  clampStepperValue,
  parseStepperDraft,
  roundToStep,
} from "../../../../logic/settingsStepper";
import type { SettingsRowStepperTrailing } from "./SettingsRowStepper.types";

/**
 * The buttons step the value by `step` (one by default); the field keeps what the user types until
 * it loses focus or the user submits it, then reports it in bounds. A button pressed while the
 * field still has focus (native keeps it) steps from the typed value.
 */
export function useSettingsRowStepper({
  value,
  min,
  max,
  step = 1,
  onValueChange,
}: SettingsRowStepperTrailing) {
  const [draft, setDraft] = useState<string | null>(null);
  const current = draft === null ? value : parseStepperDraft(draft, value, { min, max }, step);

  const change = useCallback(
    (next: number) => {
      setDraft(null);
      const inBounds = clampStepperValue(roundToStep(next, step), { min, max });
      if (inBounds !== value) onValueChange(inBounds);
    },
    [value, min, max, step, onValueChange],
  );

  const commitDraft = useCallback(() => {
    if (draft !== null) change(current);
  }, [draft, current, change]);

  return {
    text: draft ?? String(value),
    onTextChange: setDraft,
    commitDraft,
    decrement: useCallback(() => change(current - step), [change, current, step]),
    increment: useCallback(() => change(current + step), [change, current, step]),
    canDecrement: current > min,
    canIncrement: current < max,
    acceptsDecimals: !Number.isInteger(step),
  };
}
