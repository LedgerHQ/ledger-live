import { useState } from "react";
import type { DebugMenuViewProps } from "../../components/DebugMenu/DebugMenuView.types";
import { toMenuRow, toSearchRows } from "../../components/DebugMenu/debugMenuRows";
import { DEBUG_TEST_IDS } from "../../components/DebugMenu/debugTestIds";
import { useDebugLabels } from "../../copy/useDebugLabels";
import { useOpenDebugNode } from "../../hooks/useOpenDebugNode";
import { useSettingsDebugRows } from "../../hooks/useSettingsDebugRows";
import { getVisibleSections } from "../../logic/debugCatalogQueries";
import { searchDebug } from "../../logic/searchDebug";
import type { DebugHubProps } from "./DebugHub.types";

export function useDebugHubViewModel({
  platform,
  port,
  testID = DEBUG_TEST_IDS.hub,
}: DebugHubProps): DebugMenuViewProps {
  const { sectionTitle, entryTitle, search, destructive } = useDebugLabels();
  const openNode = useOpenDebugNode(platform, port.navigation);
  const settingsRows = useSettingsDebugRows(port.settings);
  const [query, setQuery] = useState("");

  const isSearching = query.trim().length > 0;
  const searchRows = searchDebug(query, platform, {
    sectionTitle,
    entryTitle: ({ id }) => entryTitle(id),
    settingsRows,
  }).flatMap(hit =>
    toSearchRows(hit, {
      sectionTitle,
      entryTitle,
      categoryLabel: search.category,
      destructiveLabel: destructive,
      settingsRows,
      openNode,
    }),
  );

  const sectionRows = getVisibleSections(platform).map(section =>
    toMenuRow(section, { title: sectionTitle(section.id) }, () => openNode(section.id)),
  );

  return {
    rows: isSearching ? searchRows : sectionRows,
    search: {
      value: query,
      placeholder: search.placeholder,
      emptyLabel: isSearching && searchRows.length === 0 ? search.empty : undefined,
      onChange: setQuery,
    },
    testID,
  };
}
