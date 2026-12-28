import { Apps, Pin } from "@ledgerhq/lumen-ui-react/symbols";
import { Category, type ToolId } from "@devtools/registry";
import { CATEGORY_ICONS, type IconComponent } from "../../categoryConfig";
import type { SidebarGroupEntry, SidebarTool } from "../types";

export const PINNED_GROUP_KEY = "pinned";

const CATEGORIES = new Set<string>(Object.values(Category));

const isCategory = (key: string): key is Category => CATEGORIES.has(key);

/** The icon of a group: a pin for "Pinned", the category icon for a category, `Apps` otherwise. */
export function groupIcon(key: string): IconComponent {
  if (key === PINNED_GROUP_KEY) return Pin;
  return isCategory(key) ? CATEGORY_ICONS[key] : Apps;
}

type CatalogCategory = Readonly<{ category: Category; tools: readonly SidebarTool[] }>;

/** One group per category, after a "Pinned" group when a pinned tool is in the catalog. */
export function sidebarGroups(
  categories: readonly CatalogCategory[],
  pinnedToolIds: readonly ToolId[],
): SidebarGroupEntry[] {
  const groups = categories.map(({ category, tools }) => ({
    key: category,
    title: category,
    tools,
  }));
  const toolById = new Map(categories.flatMap(({ tools }) => tools.map(tool => [tool.id, tool])));
  const pinned = pinnedToolIds.flatMap(id => toolById.get(id) ?? []);
  if (pinned.length === 0) return groups;
  return [{ key: PINNED_GROUP_KEY, title: "Pinned", tools: pinned }, ...groups];
}
