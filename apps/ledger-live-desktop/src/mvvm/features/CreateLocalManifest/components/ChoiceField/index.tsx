import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectTrigger,
  Subheader,
  SubheaderDescription,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";
import type { ChoiceFormField, FieldHandlers } from "../../types";
import { fieldLabel } from "../../utils/fieldDisplay";
import ChipTag from "../ChipTag";

type ChoiceFieldProps = { field: ChoiceFormField } & Pick<FieldHandlers, "onChoiceToggle">;

const MultipleChoice = ({ field, onChoiceToggle }: ChoiceFieldProps) => (
  <>
    <Subheader>
      <SubheaderRow>
        <SubheaderTitle className="body-1-semi-bold">{fieldLabel(field)}</SubheaderTitle>
      </SubheaderRow>
      {field.description && <SubheaderDescription>{field.description}</SubheaderDescription>}
    </Subheader>
    <Subheader className="flex-row flex-wrap gap-8" role="group" aria-label={field.label}>
      {field.options.map(option => (
        <ChipTag
          key={option}
          label={option}
          pressed={field.selected.includes(option)}
          onPress={() => onChoiceToggle(field, option)}
        />
      ))}
    </Subheader>
  </>
);

const SingleChoice = ({ field, onChoiceToggle }: ChoiceFieldProps) => (
  <Select
    value={field.selected[0] ?? null}
    items={field.options.map(option => ({ value: option, label: option }))}
    onValueChange={option => option && onChoiceToggle(field, option)}
  >
    <SelectTrigger label={fieldLabel(field)} aria-label={field.label} />
    <SelectContent>
      <SelectList
        renderItem={item => (
          <SelectItem key={item.value} value={item.value}>
            <SelectItemText>{item.label}</SelectItemText>
          </SelectItem>
        )}
      />
    </SelectContent>
  </Select>
);

const ChoiceField = (props: ChoiceFieldProps) =>
  props.field.multiple ? <MultipleChoice {...props} /> : <SingleChoice {...props} />;

export default ChoiceField;
