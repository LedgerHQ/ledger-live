import React from "react";
import { IconButton, TextInput } from "@ledgerhq/lumen-ui-react";
import { Minus, Plus } from "@ledgerhq/lumen-ui-react/symbols";
import type { SettingsRowStepperProps } from "./SettingsRowStepper.types";
import { useSettingsRowStepper } from "./useSettingsRowStepper";

export function SettingsRowStepper({
  trailing,
  rowTitle,
  disabled,
  testID,
}: SettingsRowStepperProps) {
  const {
    text,
    onTextChange,
    commitDraft,
    decrement,
    increment,
    canDecrement,
    canIncrement,
    acceptsDecimals,
  } = useSettingsRowStepper(trailing);

  return (
    <div className="flex items-center gap-8">
      <IconButton
        appearance="gray"
        size="sm"
        icon={Minus}
        aria-label={trailing.decrementLabel}
        onClick={decrement}
        disabled={disabled || !canDecrement}
        data-testid={testID && `${testID}-decrement`}
      />
      <TextInput
        className="w-80"
        inputMode={acceptsDecimals ? "decimal" : "numeric"}
        hideClearButton
        value={text}
        onChange={event => onTextChange(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={event => {
          if (event.key === "Enter") commitDraft();
        }}
        disabled={disabled}
        aria-label={rowTitle}
        data-testid={testID && `${testID}-input`}
      />
      <IconButton
        appearance="gray"
        size="sm"
        icon={Plus}
        aria-label={trailing.incrementLabel}
        onClick={increment}
        disabled={disabled || !canIncrement}
        data-testid={testID && `${testID}-increment`}
      />
    </div>
  );
}
