import { Children } from "react";
import { useTranslation } from "@shared/i18n";
import type { DebugMenuViewProps } from "../../components/DebugMenu/DebugMenuView.types";
import {
  toDestructiveTag,
  toMenuRow,
  toSettingsMenuRow,
} from "../../components/DebugMenu/debugMenuRows";
import { DEBUG_TEST_IDS } from "../../components/DebugMenu/debugTestIds";
import { useDebugLabels } from "../../copy/useDebugLabels";
import { useOpenDebugNode } from "../../hooks/useOpenDebugNode";
import { useSettingsDebugRows } from "../../hooks/useSettingsDebugRows";
import {
  getEntriesOfSection,
  isSettingsRowOfSection,
  isSortedByTitle,
} from "../../logic/debugCatalogQueries";
import { HUB_DESTINATION } from "../../logic/resolveDestination";
import { sortMenuRows } from "../../logic/sortMenuRows";
import type { DebugEntryNode } from "../../model/debugCatalog";
import type { DebugSectionMenuProps } from "./DebugSectionMenu.types";

export function useDebugSectionMenuViewModel({
  section,
  platform,
  port,
  children,
  testID = DEBUG_TEST_IDS.sectionMenu(section),
}: DebugSectionMenuProps): DebugMenuViewProps {
  const { entryTitle, sectionTitle, back, destructive } = useDebugLabels();
  const { i18n } = useTranslation();
  const settingsRows = useSettingsDebugRows(port.settings);
  const openNode = useOpenDebugNode(platform, port.navigation);

  const settingsMenuRows = settingsRows
    .filter(({ id }) => isSettingsRowOfSection(id, section))
    .map(toSettingsMenuRow);
  const toEntryMenuRow = (entry: DebugEntryNode) =>
    toMenuRow(
      entry,
      { title: entryTitle(entry.id), tag: toDestructiveTag(entry, destructive) },
      () => openNode(entry.id),
    );
  const entries = getEntriesOfSection(section, platform);

  const rows = [
    ...entries.filter(({ leading }) => leading).map(toEntryMenuRow),
    ...settingsMenuRows,
    ...entries.filter(({ leading }) => !leading).map(toEntryMenuRow),
  ];

  return {
    rows: isSortedByTitle(section) ? sortMenuRows(rows, i18n.language) : rows,
    header: {
      title: sectionTitle(section),
      entryCount: rows.length + Children.toArray(children).length,
      backLabel: back,
      onBack: () => port.navigation.open(HUB_DESTINATION),
    },
    children,
    testID,
  };
}
