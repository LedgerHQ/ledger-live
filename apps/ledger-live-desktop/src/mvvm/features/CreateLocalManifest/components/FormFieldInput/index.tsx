import React from "react";
import type { FieldHandlers, FormField } from "../../types";
import ChoiceField from "../ChoiceField";
import ListField from "../ListField";
import SwitchField from "../SwitchField";
import TextField from "../TextField";

type FormFieldInputProps = { field: FormField } & FieldHandlers;

const FormFieldInput = ({ field, ...handlers }: FormFieldInputProps) => {
  switch (field.kind) {
    case "text":
      return <TextField field={field} onTextChange={handlers.onTextChange} />;
    case "switch":
      return <SwitchField field={field} onSwitchChange={handlers.onSwitchChange} />;
    case "choice":
      return <ChoiceField field={field} onChoiceToggle={handlers.onChoiceToggle} />;
    case "list":
      return <ListField field={field} {...handlers} />;
  }
};

export default FormFieldInput;
