import { Category, type Tool, type ToolPlatform } from "@devtools/registry";

type CategoryEntry = { category: Category; tools: Tool[] };

export function filterToolsByPlatform(tools: Tool[], platform: ToolPlatform): Tool[] {
  return tools.filter(t => !t.platform || t.platform === platform);
}

export function groupToolsByCategory(tools: Tool[]): CategoryEntry[] {
  return Object.values(Category)
    .map(category => ({ category, tools: tools.filter(t => t.category === category) }))
    .filter(entry => entry.tools.length > 0);
}

const normalize = (text: string) => text.toLowerCase().replaceAll("-", " ");

export function filterTools(tools: Tool[], query: string): Tool[] {
  const q = normalize(query.trim());
  if (!q) return tools;
  return tools.filter(t =>
    [t.label, t.kind, t.category, t.id].some(field => field && normalize(field).includes(q)),
  );
}

export function filterToolsByQuery(categories: CategoryEntry[], query: string): CategoryEntry[] {
  if (!query.trim()) return categories;
  return categories.reduce<CategoryEntry[]>((acc, { category, tools }) => {
    const matched = filterTools(tools, query);
    if (matched.length > 0) acc.push({ category, tools: matched });
    return acc;
  }, []);
}
