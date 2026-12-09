import React from "react";
import { Button, TextInput } from "@ledgerhq/lumen-ui-react";
import type { SettingsRowFieldProps } from "./SettingsRowField.types";

export function SettingsRowField({ field, rowTitle, disabled, testID }: SettingsRowFieldProps) {
  return (
    <div className="flex items-start gap-8 px-8 pb-12">
      <TextInput
        className="min-w-0 flex-1"
        value={field.value}
        placeholder={field.placeholder}
        onChange={event => field.onValueChange(event.target.value)}
        helperText={field.helper?.text}
        status={field.helper?.status}
        disabled={disabled}
        aria-label={rowTitle}
        data-testid={testID && `${testID}-input`}
      />
      <Button
        appearance="accent"
        size="md"
        className="min-w-128"
        onClick={field.submit.onSelect}
        disabled={disabled || field.submit.disabled}
        loading={field.submit.loading}
        data-testid={testID && `${testID}-submit`}
      >
        {field.submit.label}
      </Button>
    </div>
  );
}
