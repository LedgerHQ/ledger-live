import { DevToolsHeader, ToolFilters, ToolHeader, ToolList, ToolShell } from "../components";
import { useDevToolsViewModel, type DevToolsViewProps } from "./useDevToolsViewModel";
import { DevToolsProvider } from "../context";
import { type DevToolsBaseProps } from "./DevTools.types";

export interface DevToolsProps extends DevToolsBaseProps {
  onClose?: () => void;
  hidesHeader?: boolean;
}

function DevToolsView({
  tabs,
  toolCount,
  activeTool,
  selectedTab,
  onSelectTab,
  layout,
  onLayoutChange,
  query,
  onQueryChange,
  isSearchActive,
  visibleGroups,
  onSelectTool,
  toolBack,
  onClose,
  hidesHeader,
  footer,
}: DevToolsViewProps & Pick<DevToolsProps, "onClose" | "hidesHeader">) {
  return (
    <div
      data-testid="devtools"
      className="flex h-full min-h-0 flex-1 flex-col gap-8 bg-canvas text-base"
    >
      {activeTool && (
        <ToolHeader tool={activeTool} onBack={toolBack.onBack} backLabel={toolBack.label} />
      )}
      {!activeTool && !hidesHeader && <DevToolsHeader onBack={onClose} />}

      <section
        data-testid="devtools-content"
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-surface p-8"
      >
        {activeTool ? (
          <ToolShell tool={activeTool} />
        ) : (
          <>
            <ToolFilters
              tabs={tabs}
              toolCount={toolCount}
              selectedTab={selectedTab}
              onSelectTab={onSelectTab}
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

export const DevTools = ({
  config = [],
  onClose,
  hidesHeader,
  footer,
  initialToolId,
}: DevToolsProps) => {
  return (
    <DevToolsProvider value={config}>
      <DevToolsView
        {...useDevToolsViewModel({ config, footer, initialToolId, onClose })}
        onClose={onClose}
        hidesHeader={hidesHeader}
      />
    </DevToolsProvider>
  );
};
