import React from "react";
import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Switch,
} from "@ledgerhq/lumen-ui-react";
import type { FieldHandlers, SwitchFormField } from "../../types";
import { fieldLabel } from "../../utils/fieldDisplay";

type SwitchFieldProps = { field: SwitchFormField } & Pick<FieldHandlers, "onSwitchChange">;

const SwitchField = ({ field, onSwitchChange }: SwitchFieldProps) => (
  <ListItem>
    <ListItemLeading>
      <ListItemContent>
        <ListItemTitle>{fieldLabel(field)}</ListItemTitle>
        {field.description && <ListItemDescription>{field.description}</ListItemDescription>}
      </ListItemContent>
    </ListItemLeading>
    <ListItemTrailing>
      <Switch
        aria-label={field.label}
        selected={field.value}
        onChange={value => onSwitchChange(field.path, value)}
      />
    </ListItemTrailing>
  </ListItem>
);

export default SwitchField;
