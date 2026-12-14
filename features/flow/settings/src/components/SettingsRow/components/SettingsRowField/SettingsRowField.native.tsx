import React from "react";
import { Box, Button, TextInput } from "@ledgerhq/lumen-ui-rnative";
import type { SettingsRowFieldProps } from "./SettingsRowField.types";

export function SettingsRowField({ field, rowTitle, disabled, testID }: SettingsRowFieldProps) {
  return (
    <Box lx={{ flexDirection: "row", alignItems: "flex-start", gap: "s8", paddingBottom: "s12" }}>
      <Box lx={{ flex: 1 }}>
        <TextInput
          value={field.value}
          placeholder={field.placeholder}
          onChangeText={field.onValueChange}
          helperText={field.helper?.text}
          status={field.helper?.status}
          editable={!disabled}
          accessibilityLabel={rowTitle}
          testID={testID && `${testID}-input`}
        />
      </Box>
      <Button
        appearance="accent"
        size="lg"
        onPress={field.submit.onSelect}
        disabled={disabled || field.submit.disabled}
        loading={field.submit.loading}
        testID={testID && `${testID}-submit`}
      >
        {field.submit.label}
      </Button>
    </Box>
  );
}
