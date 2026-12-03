import React from "react";
import {
  SelectListContent,
  SelectListItem,
  SelectListItemContent,
  SelectListItemDescription,
  SelectListItemText,
} from "@ledgerhq/lumen-ui-rnative";

/** The options of the enclosing `SelectList`, each with its optional description. */
export function SettingsSelectSheetOptions() {
  return (
    <SelectListContent
      renderItem={item => (
        <SelectListItem key={item.value} value={item.value}>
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
