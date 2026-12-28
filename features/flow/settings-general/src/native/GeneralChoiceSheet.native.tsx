import React, { useCallback, useState } from "react";
import {
  getSettingsSelectSheetSizing,
  SettingsSelectSheetContent,
} from "@features/flow-settings/native";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import type { GeneralSectionLabels } from "../copy/useGeneralSectionLabels";
import type { GeneralSheet } from "./useGeneralSectionSheetsViewModel";

type GeneralChoiceSheetProps = Readonly<{
  sheet: GeneralSheet | null;
  search: GeneralSectionLabels["search"];
  onClose: () => void;
}>;

/** The sheet of the General row being edited: its options, searchable when the list is long. */
export function GeneralChoiceSheet({ sheet, search, onClose }: GeneralChoiceSheetProps) {
  // The sheet reports its close when the closing animation starts: keep the content until hidden.
  const [shownSheet, setShownSheet] = useState(sheet);
  if (sheet !== null && sheet !== shownSheet) setShownSheet(sheet);
  const onModalHide = useCallback(() => {
    if (sheet === null) setShownSheet(null);
  }, [sheet]);

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={sheet !== null}
      onClose={onClose}
      onModalHide={onModalHide}
      {...getSettingsSelectSheetSizing(shownSheet?.hasSearch ?? false)}
      testID="settings-general-sheet"
    >
      {shownSheet ? (
        <SettingsSelectSheetContent
          title={shownSheet.title}
          value={shownSheet.value}
          options={shownSheet.options}
          search={shownSheet.hasSearch ? search : undefined}
          onValueChange={selected => {
            onClose();
            if (selected !== null && selected !== shownSheet.value) shownSheet.onSelect(selected);
          }}
          testID={`settings-general-${shownSheet.id}-sheet`}
        />
      ) : null}
    </QueuedBottomSheet>
  );
}
