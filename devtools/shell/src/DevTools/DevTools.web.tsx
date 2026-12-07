import { DevToolsHeader, ToolFilters, ToolHeader, ToolList, ToolShell } from "../components";
import { useDevToolsViewModel, type DevToolsViewProps } from "./useDevToolsViewModel";
import { DevToolsProvider } from "../context";
import { type DevToolsBaseProps } from "./DevTools.types";

export interface DevToolsProps extends DevToolsBaseProps {
  onClose?: () => void;
}

function DevToolsView({
  categories,
  toolCount,
  activeTool,
  selectedCategory,
  onSelectCategory,
  layout,
  onLayoutChange,
  query,
  onQueryChange,
  isSearchActive,
  visibleGroups,
  onSelectTool,
  toolBack,
  onClose,
  footer,
}: DevToolsViewProps & Pick<DevToolsProps, "onClose">) {
  return (
    <div data-testid="devtools" className="flex h-full min-h-0 flex-col gap-8 bg-canvas text-base">
      {activeTool ? (
        <ToolHeader tool={activeTool} onBack={toolBack.onBack} backLabel={toolBack.label} />
      ) : (
        <DevToolsHeader onBack={onClose} toolCount={toolCount} />
      )}

      <section
        data-testid="devtools-content"
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-surface p-8"
      >
        {activeTool ? (
          <ToolShell tool={activeTool} />
        ) : (
          <>
            <ToolFilters
              categories={categories.map(({ category }) => category)}
              selectedCategory={selectedCategory}
              onSelectCategory={onSelectCategory}
              layout={layout}
              onLayoutChange={onLayoutChange}
              isSearchActive={isSearchActive}
              query={query}
              onQueryChange={onQueryChange}
            />
            <ToolList
              groups={visibleGroups}
              layout={layout}
              isSearchActive={isSearchActive}
              query={query}
              onSelectTool={onSelectTool}
            />
          </>
        )}
        {footer && <div className="shrink-0">{footer}</div>}
      </section>
    </div>
  );
}

export const DevTools = ({ config = [], onClose, footer, initialToolId }: DevToolsProps) => {
  return (
    <DevToolsProvider value={config}>
      <DevToolsView
        {...useDevToolsViewModel({ config, footer, initialToolId, onClose })}
        onClose={onClose}
      />
    </DevToolsProvider>
  );
};
