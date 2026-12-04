import {
  DEBUG_ENTRIES,
  DEBUG_SECTIONS,
  SETTINGS_DEBUG_ROWS,
  type DebugEntryId,
  type DebugEntryNode,
  type DebugNode,
  type DebugSectionId,
  type DebugSectionNode,
} from "../model/debugCatalog";
import { DEBUG_NODES } from "../model/debugNodes";
import type { DebugPlatform, DebugTag, SettingsDebugRowId } from "../model/debugVocabulary";

const SETTINGS_ROWS = Object.values(SETTINGS_DEBUG_ROWS);
const NODES_BY_ID: ReadonlyMap<string, DebugNode> = new Map(
  DEBUG_NODES.map(node => [node.id, node]),
);

export function findDebugNode(id: string): DebugNode | undefined {
  return NODES_BY_ID.get(id);
}

export function isAvailableOn(entry: DebugEntryNode, platform: DebugPlatform): boolean {
  const platforms: readonly DebugPlatform[] = entry.platforms;
  return platforms.includes(platform);
}

export function getEntriesOfSection(
  section: DebugSectionId,
  platform: DebugPlatform,
): readonly DebugEntryNode[] {
  return DEBUG_ENTRIES.filter(entry => entry.parent === section && isAvailableOn(entry, platform));
}

export function getSectionOfEntry(entry: DebugEntryId): DebugSectionId | undefined {
  return DEBUG_ENTRIES.find(({ id }) => id === entry)?.parent;
}

export function isSortedByTitle(section: DebugSectionId): boolean {
  return DEBUG_SECTIONS.some(({ id, toolOrder }) => id === section && toolOrder === "alphabetical");
}

export function isSettingsRowOfSection(row: SettingsDebugRowId, section: DebugSectionId): boolean {
  return SETTINGS_DEBUG_ROWS[row].section === section;
}

function hasSettingsRowOn(section: DebugSectionId, platform: DebugPlatform): boolean {
  return SETTINGS_ROWS.some(row => {
    const platforms: readonly DebugPlatform[] = row.platforms;
    return row.section === section && platforms.includes(platform);
  });
}

export function getVisibleSections(platform: DebugPlatform): readonly DebugSectionNode[] {
  return DEBUG_SECTIONS.filter(
    ({ id }) => hasSettingsRowOn(id, platform) || getEntriesOfSection(id, platform).length > 0,
  );
}

export function hasTag(entry: DebugEntryNode, tag: DebugTag): boolean {
  const tags: readonly DebugTag[] = entry.tags;
  return tags.includes(tag);
}

export function isOpenableMenu(value: unknown, platform: DebugPlatform): value is DebugSectionId {
  return getVisibleSections(platform).some(
    ({ id, destination }) => id === value && destination.kind === "menu",
  );
}
