import React, { useRef, useState } from "react";
import type { NativeSyntheticEvent, TargetedEvent, TextInput } from "react-native";
import {
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  SelectList,
  SelectListContent,
  SelectListEmptyState,
  SelectListItem,
  SelectListItemContent,
  SelectListItemDescription,
  SelectListItemText,
  SelectListSearch,
  useTheme,
} from "@ledgerhq/lumen-ui-rnative";
import { useBottomSheetBottomInset } from "@shared/ui-queued-bottom-sheet";
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";
import { matchesSettingsOption } from "../../logic/settingsOptionSearch";
import type {
  SettingsRowSearch,
  SettingsRowSelectOption,
} from "../../components/SettingsRow/SettingsRow.types";

const CONTENT_BOTTOM_SPACING = 24;

type FocusEvent = NativeSyntheticEvent<TargetedEvent>;

export type SettingsSelectSheetContentProps = Readonly<{
  title: string;
  value: string;
  options: readonly SettingsRowSelectOption[];
  search?: SettingsRowSearch;
  onValueChange: (value: string | null) => void;
}>;

/**
 * Sizing of the `QueuedBottomSheet` around `SettingsSelectSheetContent`. A searchable list keeps a
 * fixed height, so filtering never shrinks the sheet under the keyboard.
 */
export function getSettingsSelectSheetSizing(hasSearch: boolean) {
  return hasSearch
    ? ({ snapPoints: "fullWithOffset" } as const)
    : ({
        enableDynamicSizing: true,
        maxDynamicContentSize: "fullWithOffset",
        contentHasBottomSpace: true,
      } as const);
}

function SettingsSelectSheetSearch({ placeholder }: Readonly<{ placeholder: string }>) {
  const { theme } = useTheme();
  const searchRef = useRef<TextInput>(null);
  const keyboardAwareProps = useBottomSheetKeyboardAwareInput(searchRef);
  // Lumen drops its own focus border once onFocus/onBlur are overridden, so it is drawn here.
  const [isFocused, setIsFocused] = useState(false);

  return (
    <SelectListSearch
      ref={searchRef}
      placeholder={placeholder}
      containerStyle={isFocused ? { borderColor: theme.colors.border.active } : undefined}
      onFocus={(event: FocusEvent) => {
        setIsFocused(true);
        keyboardAwareProps.onFocus(event);
      }}
      onBlur={(event: FocusEvent) => {
        setIsFocused(false);
        keyboardAwareProps.onBlur(event);
      }}
    />
  );
}

function SettingsSelectSheetOptions() {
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
