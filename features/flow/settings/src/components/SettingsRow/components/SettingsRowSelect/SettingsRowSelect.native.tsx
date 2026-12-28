import React from "react";
import { Pressable, Text } from "@ledgerhq/lumen-ui-rnative";
import { ChevronDown } from "@ledgerhq/lumen-ui-rnative/symbols";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { SettingsSelectSheetContent } from "../../../../native/SettingsSelectSheet/SettingsSelectSheetContent";
import { getSettingsSelectSheetSizing } from "../../../../native/SettingsSelectSheet/settingsSelectSheetSizing";
import type { SettingsRowSelectProps } from "./SettingsRowSelect.types";
import { useSettingsRowSelectSheet } from "./useSettingsRowSelectSheet";

/** The current value opens a sheet listing the options, like the web select opens its list. */
export function SettingsRowSelect({
  trailing,
  rowTitle,
  disabled,
  testID,
}: SettingsRowSelectProps) {
  const { isOpen, open, close, items, onValueChange, selectedLabel, selectedLeading } =
    useSettingsRowSelectSheet(trailing);

  return (
    <>
      <Pressable
        onPress={open}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={rowTitle}
        lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}
      >
        {selectedLeading}
        <Text typography="body2" lx={{ color: "muted" }}>
          {selectedLabel}
        </Text>
        <ChevronDown size={20} color="muted" />
      </Pressable>
      <QueuedBottomSheet
        isRequestingToBeOpened={isOpen}
        onClose={close}
        {...getSettingsSelectSheetSizing(trailing.search !== undefined)}
      >
        {isOpen ? (
          <SettingsSelectSheetContent
            title={rowTitle}
            value={trailing.value}
            options={items}
            search={trailing.search}
            onValueChange={onValueChange}
            testID={testID && `${testID}-sheet`}
          />
        ) : null}
      </QueuedBottomSheet>
    </>
  );
}
