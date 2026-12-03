import { useCallback, useState } from "react";
import { clampStepperValue, parseStepperDraft } from "../../../../logic/settingsStepper";
import type { SettingsRowStepperTrailing } from "./SettingsRowStepper.types";

/**
 * The buttons step the value by one; the field keeps what the user types until it loses focus
 * or the user submits it, then reports it in bounds.
 */
export function useSettingsRowStepper({
  value,
  min,
  max,
  onValueChange,
}: SettingsRowStepperTrailing) {
  const [draft, setDraft] = useState<string | null>(null);

  const change = useCallback(
    (next: number) => {
      const inBounds = clampStepperValue(next, { min, max });
      if (inBounds !== value) onValueChange(inBounds);
    },
    [value, min, max, onValueChange],
  );

  const commitDraft = useCallback(() => {
    if (draft === null) return;
    setDraft(null);
    change(parseStepperDraft(draft, value, { min, max }));
  }, [draft, value, min, max, change]);

  return {
    text: draft ?? String(value),
    onTextChange: setDraft,
    commitDraft,
    decrement: useCallback(() => change(value - 1), [change, value]),
    increment: useCallback(() => change(value + 1), [change, value]),
    canDecrement: value > min,
    canIncrement: value < max,
  };
}
