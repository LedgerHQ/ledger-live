import type { Category, Tool, ToolId } from "@devtools/registry";
import { ToolRowItem } from "../ToolRowItem/ToolRowItem";

type ToolListProps = Readonly<{
  groups: Array<{ category: Category; tools: Tool[] }>;
  isSearchActive: boolean;
  query: string;
  onSelectTool: (id: ToolId) => void;
}>;

export function ToolList({ groups, isSearchActive, query, onSelectTool }: ToolListProps) {
  return (
    <div className="scrollbar-custom min-h-0 flex-1 overflow-y-auto">
      {groups.length === 0 && (
        <p className="px-8 py-12 body-2 text-muted">
          {isSearchActive ? <>No tools match &ldquo;{query}&rdquo;.</> : "No tools available."}
        </p>
      )}

      {groups.map(({ category, tools }) => (
        <section key={category} aria-label={category} className="flex flex-col">
          {isSearchActive && (
            <h2 className="px-8 pt-12 pb-4 body-2-semi-bold text-muted">{category}</h2>
          )}
          <ul className="flex flex-col list-none">
            {tools.map(tool => (
              <li key={tool.id}>
                <ToolRowItem tool={tool} onSelect={() => onSelectTool(tool.id)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
