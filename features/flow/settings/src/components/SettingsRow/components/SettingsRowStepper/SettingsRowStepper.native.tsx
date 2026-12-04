import React from "react";
import { Box, IconButton, TextInput } from "@ledgerhq/lumen-ui-rnative";
import { Minus, Plus } from "@ledgerhq/lumen-ui-rnative/symbols";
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
    <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
      <IconButton
        appearance="gray"
        size="sm"
        icon={Minus}
        accessibilityLabel={trailing.decrementLabel}
        onPress={decrement}
        disabled={disabled || !canDecrement}
        testID={testID && `${testID}-decrement`}
      />
      <TextInput
        lx={{ width: "s80" }}
        keyboardType={acceptsDecimals ? "decimal-pad" : "number-pad"}
        hideClearButton
        value={text}
        onChangeText={onTextChange}
        onBlur={commitDraft}
        onSubmitEditing={commitDraft}
        editable={!disabled}
        accessibilityLabel={rowTitle}
        testID={testID && `${testID}-input`}
      />
      <IconButton
        appearance="gray"
        size="sm"
        icon={Plus}
        accessibilityLabel={trailing.incrementLabel}
        onPress={increment}
        disabled={disabled || !canIncrement}
        testID={testID && `${testID}-increment`}
      />
    </Box>
  );
}
