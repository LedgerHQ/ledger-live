import React from "react";
import { Box, Text, TextInput } from "@ledgerhq/lumen-ui-rnative";

type Props = Readonly<{
  label: string;
  value: string;
  disabled: boolean;
  error: boolean;
  errorMessage: string;
  onChange: (value: string) => void;
}>;

export function BirthdayDateField({
  label,
  value,
  disabled,
  error,
  errorMessage,
  onChange,
}: Props) {
  return (
    <Box lx={{ gap: "s4" }}>
      <TextInput
        label={label}
        value={value}
        editable={!disabled}
        onChangeText={onChange}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
        autoCorrect={false}
        testID="zcash-birthday-input"
      />
      {error ? (
        <Text typography="body3" lx={{ color: "error" }} testID="zcash-birthday-error">
          {errorMessage}
        </Text>
      ) : null}
    </Box>
  );
}
