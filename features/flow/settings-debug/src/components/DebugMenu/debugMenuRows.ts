import type { SettingsRowTag } from "@features/flow-settings";
import type { SettingsDebugRowViewProps } from "../../hooks/useSettingsDebugRows";
import { hasTag } from "../../logic/debugCatalogQueries";
import type { DebugSearchHit } from "../../logic/searchDebug";
import {
  SETTINGS_DEBUG_ROWS,
  type DebugEntryId,
  type DebugEntryNode,
  type DebugSectionId,
  type DebugSectionNode,
} from "../../model/debugCatalog";
import { DEBUG_TEST_IDS } from "./debugTestIds";
import type { DebugMenuRowViewProps, DebugMenuTileViewProps } from "./DebugMenuView.types";

type MenuRowTexts = Readonly<{ title: string; description?: string; tag?: SettingsRowTag }>;

export function toMenuRow(
  node: DebugSectionNode | DebugEntryNode,
  { title, description, tag }: MenuRowTexts,
  openNode: () => void,
): DebugMenuRowViewProps {
  return {
    id: node.id,
    iconKey: node.icon,
    title,
    description,
    tag,
    trailing: { type: "chevron", onSelect: openNode },
    testID: DEBUG_TEST_IDS.node(node.kind, node.id),
  };
}

export function toMenuTile(
  section: DebugSectionNode,
  title: string,
  openSection: () => void,
): DebugMenuTileViewProps {
  return {
    id: section.id,
    iconKey: section.icon,
    title,
    onSelect: openSection,
    testID: DEBUG_TEST_IDS.tile(section.id),
  };
}

export function toSettingsMenuRow(row: SettingsDebugRowViewProps): DebugMenuRowViewProps {
  return { ...row, iconKey: SETTINGS_DEBUG_ROWS[row.id].icon };
}

export function toDestructiveTag(entry: DebugEntryNode, label: string): SettingsRowTag | undefined {
  return hasTag(entry, "destructive") ? { label, appearance: "warning" } : undefined;
}

export type SearchRowContext = Readonly<{
  sectionTitle: (section: DebugSectionId) => string;
  entryTitle: (entry: DebugEntryId) => string;
  categoryLabel: string;
  destructiveLabel: string;
  settingsRows: readonly SettingsDebugRowViewProps[];
  openNode: (nodeId: string) => void;
}>;

export function toSearchRows(
  hit: DebugSearchHit,
  context: SearchRowContext,
): DebugMenuRowViewProps[] {
  const { sectionTitle, entryTitle, categoryLabel, destructiveLabel, settingsRows, openNode } =
    context;

  switch (hit.kind) {
    case "section":
      return [
        toMenuRow(
          hit.section,
          { title: sectionTitle(hit.section.id), description: categoryLabel },
          () => openNode(hit.section.id),
        ),
      ];
    case "entry":
      return [
        toMenuRow(
          hit.entry,
          {
            title: entryTitle(hit.entry.id),
            description: sectionTitle(hit.entry.parent),
            tag: toDestructiveTag(hit.entry, destructiveLabel),
          },
          () => openNode(hit.entry.id),
        ),
      ];
    case "settingsRow": {
      const row = settingsRows.find(({ id }) => id === hit.row);
      return row ? [toSettingsMenuRow(row)] : [];
    }
  }
}
