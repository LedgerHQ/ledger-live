import React from "react";
import {
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  SelectList,
  SelectListEmptyState,
} from "@ledgerhq/lumen-ui-rnative";
import { useBottomSheetBottomInset } from "@shared/ui-queued-bottom-sheet";
import { matchesSettingsOption } from "../../logic/settingsOptionSearch";
import type {
  SettingsRowSearch,
  SettingsRowSelectOption,
} from "../../components/SettingsRow/SettingsRow.types";
import { SettingsSelectSheetOptions } from "./SettingsSelectSheetOptions";
import { SettingsSelectSheetSearch } from "./SettingsSelectSheetSearch";

const CONTENT_BOTTOM_SPACING = 24;

export type SettingsSelectSheetContentProps = Readonly<{
  title: string;
  value: string;
  options: readonly SettingsRowSelectOption[];
  search?: SettingsRowSearch;
  onValueChange: (value: string | null) => void;
}>;

/** The options of a Settings select, in a sheet; a search field stays pinned above a long list. */
export function SettingsSelectSheetContent({
  title,
  value,
  options,
  search,
  onValueChange,
}: SettingsSelectSheetContentProps) {
  const bottomInset = useBottomSheetBottomInset();
  const contentContainerStyle = { paddingBottom: bottomInset + CONTENT_BOTTOM_SPACING };

  return (
    <SelectList
      items={[...options]}
      value={value}
      onValueChange={onValueChange}
      filter={matchesSettingsOption}
    >
      {search ? (
        <>
          <Box lx={{ paddingHorizontal: "s16" }}>
            <BottomSheetHeader density="expanded" title={title} />
            <SettingsSelectSheetSearch placeholder={search.placeholder} />
          </Box>
          <BottomSheetScrollView
            contentContainerStyle={contentContainerStyle}
            showsVerticalScrollIndicator={false}
            alwaysBounceVertical={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <SelectListEmptyState title={search.emptyLabel} />
            <SettingsSelectSheetOptions />
          </BottomSheetScrollView>
        </>
      ) : (
        <BottomSheetScrollView
          contentContainerStyle={contentContainerStyle}
          showsVerticalScrollIndicator={false}
          alwaysBounceVertical={false}
        >
          <BottomSheetHeader density="expanded" title={title} />
          <SettingsSelectSheetOptions />
        </BottomSheetScrollView>
      )}
    </SelectList>
  );
}
