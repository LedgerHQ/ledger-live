import React from "react";
import { TextInput } from "@ledgerhq/lumen-ui-react";
import type { TextFieldViewProps } from "../BrazeToolsDialog.types";

export function TextFieldList({ fields }: Readonly<{ fields: readonly TextFieldViewProps[] }>) {
  return (
    <div className="flex flex-col gap-12">
      {fields.map(({ id, label, placeholder, value, type, onChange }) => (
        <TextInput
          key={id}
          label={label}
          placeholder={placeholder}
          type={type}
          value={value}
          onChange={event => onChange(event.target.value)}
          data-testid={`braze-tools-field-${id}`}
        />
      ))}
    </div>
  );
}
