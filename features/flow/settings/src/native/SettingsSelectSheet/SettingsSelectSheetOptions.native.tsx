import React, { type ReactNode } from "react";
import {
  SelectListContent,
  SelectListItem,
  SelectListItemContent,
  SelectListItemDescription,
  SelectListItemLeading,
  SelectListItemText,
} from "@ledgerhq/lumen-ui-rnative";

type SettingsSelectSheetOptionsProps = Readonly<{
  leadingByValue: ReadonlyMap<string, ReactNode>;
  testID?: string;
}>;

/** The options of the enclosing `SelectList`, each with its optional visual and description. */
export function SettingsSelectSheetOptions({
  leadingByValue,
  testID,
}: SettingsSelectSheetOptionsProps) {
  return (
    <SelectListContent
      renderItem={item => (
        <SelectListItem
          key={item.value}
          value={item.value}
          testID={testID && `${testID}-${item.value}`}
        >
          {leadingByValue.get(item.value) ? (
            <SelectListItemLeading>{leadingByValue.get(item.value)}</SelectListItemLeading>
          ) : null}
          <SelectListItemContent>
            <SelectListItemText>{item.label}</SelectListItemText>
            {item.description ? (
              <SelectListItemDescription>{item.description}</SelectListItemDescription>
            ) : null}
          </SelectListItemContent>
        </SelectListItem>
      )}
    />
  );
}
