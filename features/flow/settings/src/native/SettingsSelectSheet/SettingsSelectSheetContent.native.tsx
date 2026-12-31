import React, { useMemo } from "react";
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
  testID?: string;
}>;

/** The options of a Settings select, in a sheet; a search field stays pinned above a long list. */
export function SettingsSelectSheetContent({
  title,
  value,
  options,
  search,
  onValueChange,
  testID,
}: SettingsSelectSheetContentProps) {
  const bottomInset = useBottomSheetBottomInset();
  const contentContainerStyle = { paddingBottom: bottomInset + CONTENT_BOTTOM_SPACING };
  const items = useMemo(
    () =>
      options.map(({ value: optionValue, label, description }) => ({
        value: optionValue,
        label,
        description,
      })),
    [options],
  );
  const leadingByValue = useMemo(
    () => new Map(options.map(option => [option.value, option.leading])),
    [options],
  );

  return (
    <SelectList
      items={items}
      value={value}
      onValueChange={onValueChange}
      filter={matchesSettingsOption}
    >
      {search ? (
        <>
          <Box lx={{ paddingHorizontal: "s16" }}>
            <BottomSheetHeader
              density="expanded"
              title={title}
              testID={testID && `${testID}-header`}
            />
            <SettingsSelectSheetSearch
              placeholder={search.placeholder}
              testID={testID && `${testID}-search`}
            />
          </Box>
          <BottomSheetScrollView
            testID={testID && `${testID}-options`}
            contentContainerStyle={contentContainerStyle}
            showsVerticalScrollIndicator={false}
            alwaysBounceVertical={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <SelectListEmptyState title={search.emptyLabel} />
            <SettingsSelectSheetOptions
              leadingByValue={leadingByValue}
              testID={testID && `${testID}-option`}
            />
          </BottomSheetScrollView>
        </>
      ) : (
        <BottomSheetScrollView
          testID={testID && `${testID}-options`}
          contentContainerStyle={contentContainerStyle}
          showsVerticalScrollIndicator={false}
          alwaysBounceVertical={false}
        >
          <BottomSheetHeader
            density="expanded"
            title={title}
            testID={testID && `${testID}-header`}
          />
          <SettingsSelectSheetOptions
            leadingByValue={leadingByValue}
            testID={testID && `${testID}-option`}
          />
        </BottomSheetScrollView>
      )}
    </SelectList>
  );
}
