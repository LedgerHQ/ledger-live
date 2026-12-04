import React, { type ComponentProps, type Ref } from "react";
import type { TextInput as NativeTextInput } from "react-native";
import { Box, TextInput } from "@ledgerhq/lumen-ui-rnative";
import type { CustomFeeInputState } from "@ledgerhq/live-common/flows/send/customFees/hooks/useCustomFeesViewModelCore";
import { DescriptionRow } from "./DescriptionRow";

type CustomFeeInputProps = Readonly<{
  input: CustomFeeInputState;
  suggestedLabel: string;
  onInputChange: (key: string, value: string) => void;
  onInputClear: (key: string) => void;
  inputRef?: Ref<NativeTextInput>;
  textInputProps?: Partial<ComponentProps<typeof TextInput>>;
}>;

export function CustomFeeInput({
  input,
  suggestedLabel,
  onInputChange,
  onInputClear,
  inputRef,
  textInputProps,
}: CustomFeeInputProps) {
  return (
    <Box lx={{ gap: "s8" }}>
      <TextInput
        ref={inputRef}
        {...textInputProps}
        label={input.label}
        value={input.value}
        onChangeText={value => onInputChange(input.key, value)}
        onClear={() => onInputClear(input.key)}
        helperText={input.error ?? undefined}
        status={input.error ? "error" : undefined}
        keyboardType="decimal-pad"
        autoComplete="off"
      />
      {input.suggestedRange && (
        <DescriptionRow
          label={suggestedLabel}
          value={`${input.suggestedRange.min}-${input.suggestedRange.max}`}
        />
      )}
      {input.helperLabel && input.helperValue !== null && (
        <DescriptionRow label={input.helperLabel} value={input.helperValue} />
      )}
    </Box>
  );
}
