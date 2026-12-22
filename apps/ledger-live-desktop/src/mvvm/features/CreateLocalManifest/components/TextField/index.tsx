import React from "react";
import { TextInput } from "@ledgerhq/lumen-ui-react";
import type { FieldHandlers, TextFormField } from "../../types";
import { fieldLabel, fieldStatus } from "../../utils/fieldDisplay";

type TextFieldProps = { field: TextFormField } & Pick<FieldHandlers, "onTextChange">;

const TextField = ({ field, onTextChange }: TextFieldProps) => (
  <TextInput
    label={fieldLabel(field)}
    helperText={field.description}
    status={fieldStatus(field)}
    autoFocus={field.autoFocus}
    value={field.value}
    onChange={event => onTextChange(field, event.target.value)}
    data-testid={`create-local-manifest-field-${field.path}`}
  />
);

export default TextField;
