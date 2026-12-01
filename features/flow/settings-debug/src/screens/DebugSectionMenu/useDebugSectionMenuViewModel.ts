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
import { getEntriesOfSection, isSettingsRowOfSection } from "../../logic/debugCatalogQueries";
import { HUB_DESTINATION } from "../../logic/resolveDestination";
import type { DebugSectionMenuProps } from "./DebugSectionMenu.types";

export function useDebugSectionMenuViewModel({
  section,
  platform,
  port,
  testID = DEBUG_TEST_IDS.sectionMenu(section),
}: DebugSectionMenuProps): DebugMenuViewProps {
  const { entryTitle, sectionTitle, back, destructive } = useDebugLabels();
  const settingsRows = useSettingsDebugRows(port.settings);
  const openNode = useOpenDebugNode(platform, port.navigation);

  const settingsMenuRows = settingsRows
    .filter(({ id }) => isSettingsRowOfSection(id, section))
    .map(toSettingsMenuRow);
  const entryMenuRows = getEntriesOfSection(section, platform).map(entry =>
    toMenuRow(
      entry,
      { title: entryTitle(entry.id), tag: toDestructiveTag(entry, destructive) },
      () => openNode(entry.id),
    ),
  );

  return {
    rows: [...settingsMenuRows, ...entryMenuRows],
    header: {
      title: sectionTitle(section),
      backLabel: back,
      onBack: () => port.navigation.open(HUB_DESTINATION),
    },
    testID,
  };
}
