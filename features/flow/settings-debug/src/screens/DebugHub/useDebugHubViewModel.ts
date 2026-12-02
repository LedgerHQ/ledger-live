import { useState } from "react";
import type { DebugMenuViewProps } from "../../components/DebugMenu/DebugMenuView.types";
import { toMenuRow, toMenuTile, toSearchRows } from "../../components/DebugMenu/debugMenuRows";
import { DEBUG_TEST_IDS } from "../../components/DebugMenu/debugTestIds";
import { useDebugLabels } from "../../copy/useDebugLabels";
import { useOpenDebugNode } from "../../hooks/useOpenDebugNode";
import { useSessionLayout } from "../../hooks/useSessionLayout";
import { useSettingsDebugRows } from "../../hooks/useSettingsDebugRows";
import { getVisibleSections } from "../../logic/debugCatalogQueries";
import { searchDebug } from "../../logic/searchDebug";
import type { DebugHubProps } from "./DebugHub.types";

export function useDebugHubViewModel({
  platform,
  port,
  testID = DEBUG_TEST_IDS.hub,
}: DebugHubProps): DebugMenuViewProps {
  const { sectionTitle, entryTitle, search, layout, destructive } = useDebugLabels();
  const openNode = useOpenDebugNode(platform, port.navigation);
  const settingsRows = useSettingsDebugRows(port.settings);
  const [query, setQuery] = useState("");
  const [layoutValue, changeLayout] = useSessionLayout();

  const isSearching = query.trim().length > 0;
  const visibleSections = getVisibleSections(platform);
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

  const sectionRows = visibleSections.map(section =>
    toMenuRow(section, { title: sectionTitle(section.id) }, () => openNode(section.id)),
  );
  const sectionTiles = visibleSections.map(section =>
    toMenuTile(section, sectionTitle(section.id), () => openNode(section.id)),
  );

  const sectionRowsOfLayout = layoutValue === "list" ? sectionRows : [];
  const rows = isSearching ? searchRows : sectionRowsOfLayout;
  const tiles = !isSearching && layoutValue === "grid" ? sectionTiles : undefined;

  return {
    rows,
    tiles,
    layout: {
      value: layoutValue,
      gridLabel: layout.grid,
      listLabel: layout.list,
      onChange: changeLayout,
    },
    search: {
      value: query,
      placeholder: search.placeholder,
      emptyLabel: isSearching && searchRows.length === 0 ? search.empty : undefined,
      onChange: setQuery,
    },
    testID,
  };
}
