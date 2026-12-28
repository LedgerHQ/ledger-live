import React from "react";
import { Subheader, TextInput } from "@ledgerhq/lumen-ui-react";
import type { FieldHandlers, ListFormField } from "../../types";
import { fieldLabel, fieldStatus } from "../../utils/fieldDisplay";
import ChipTag from "../ChipTag";

type ListFieldProps = { field: ListFormField } & Pick<
  FieldHandlers,
  "onListDraftChange" | "onListAdd" | "onListRemove"
>;

const ListField = ({ field, onListDraftChange, onListAdd, onListRemove }: ListFieldProps) => {
  const pendingSuggestions = field.suggestions.filter(item => !field.values.includes(item));

  return (
    <>
      <TextInput
        label={fieldLabel(field)}
        helperText={field.description}
        status={fieldStatus(field)}
        value={field.draft}
        onChange={event => onListDraftChange(field.path, event.target.value)}
        onKeyDown={event => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          onListAdd(field, field.draft);
        }}
      />
      {(field.values.length > 0 || pendingSuggestions.length > 0) && (
        <Subheader className="flex-row flex-wrap gap-8">
          {field.values.map(item => (
            <ChipTag
              key={item}
              label={`${item} ×`}
              ariaLabel={`Remove ${item}`}
              pressed
              onPress={() => onListRemove(field, item)}
            />
          ))}
          {pendingSuggestions.map(item => (
            <ChipTag
              key={item}
              label={`+ ${item}`}
              ariaLabel={`Add ${item}`}
              pressed={false}
              onPress={() => onListAdd(field, item)}
            />
          ))}
        </Subheader>
      )}
    </>
  );
};

export default ListField;
