import React, { useRef } from "react";
import type { TextInput } from "react-native";
import {
  BottomSheetHeader,
  BottomSheetScrollView,
  SelectList,
  SelectListContent,
  SelectListEmptyState,
  SelectListItem,
  SelectListItemContent,
  SelectListItemDescription,
  SelectListItemText,
  SelectListSearch,
} from "@ledgerhq/lumen-ui-rnative";
import { useBottomSheetBottomInset } from "@shared/ui-queued-bottom-sheet";
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";
import { matchesSettingsOption } from "../../logic/settingsOptionSearch";
import type {
  SettingsRowSearch,
  SettingsRowSelectOption,
} from "../../components/SettingsRow/SettingsRow.types";

const CONTENT_BOTTOM_SPACING = 24;

export type SettingsSelectSheetContentProps = Readonly<{
  title: string;
  value: string;
  options: readonly SettingsRowSelectOption[];
  search?: SettingsRowSearch;
  onValueChange: (value: string | null) => void;
}>;

/** The options of a Settings select, in a sheet, with a search field for a long list. */
export function SettingsSelectSheetContent({
  title,
  value,
  options,
  search,
  onValueChange,
}: SettingsSelectSheetContentProps) {
  const bottomInset = useBottomSheetBottomInset();
  const searchRef = useRef<TextInput>(null);
  const keyboardAwareSearchProps = useBottomSheetKeyboardAwareInput(searchRef);

  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom: bottomInset + CONTENT_BOTTOM_SPACING }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <BottomSheetHeader density="expanded" title={title} />
      <SelectList
        items={[...options]}
        value={value}
        onValueChange={onValueChange}
        filter={matchesSettingsOption}
      >
        {search ? (
          <SelectListSearch
            ref={searchRef}
            placeholder={search.placeholder}
            {...keyboardAwareSearchProps}
          />
        ) : null}
        {search ? <SelectListEmptyState title={search.emptyLabel} /> : null}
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
      </SelectList>
    </BottomSheetScrollView>
  );
}
