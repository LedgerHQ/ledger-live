import type { SettingsRowTag } from "@features/flow-settings";
import type { SettingsDebugRowViewProps } from "../../hooks/useSettingsDebugRows";
import { hasTag } from "../../logic/debugCatalogQueries";
import {
  SETTINGS_DEBUG_ROWS,
  type DebugEntryNode,
  type DebugSectionNode,
} from "../../model/debugCatalog";
import { DEBUG_TEST_IDS } from "./debugTestIds";
import type { DebugMenuRowViewProps } from "./DebugMenuView.types";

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

export function toSettingsMenuRow(row: SettingsDebugRowViewProps): DebugMenuRowViewProps {
  return { ...row, iconKey: SETTINGS_DEBUG_ROWS[row.id].icon };
}

export function toDestructiveTag(entry: DebugEntryNode, label: string): SettingsRowTag | undefined {
  return hasTag(entry, "destructive") ? { label, appearance: "warning" } : undefined;
}
