import { ToolPane } from "../components/ToolPane";
import { ToolSearch } from "../components/ToolSearch";
import { ToolTabStrip } from "../components/ToolTabStrip";
import { WorkspaceEmptyState } from "../components/WorkspaceEmptyState";
import { WorkspaceSidebar } from "../components/WorkspaceSidebar";
import { WorkspaceTopBar } from "../components/WorkspaceTopBar";
import type { WorkspaceLayoutViewModel } from "./useWorkspaceLayoutViewModel";
import darkBackground from "../assets/workspace-background-dark.webp";
import lightBackground from "../assets/workspace-background-light.webp";

const BACKGROUND_SIZE = "460px 285px";

export function WorkspaceLayoutView({
  theme,
  settings,
  status,
  catalog,
  groups,
  tabs,
  activeTool,
  splitTool,
  isSearchOpen,
  setSearchOpen,
  openSearch,
  canSplit,
  navigation,
}: Readonly<WorkspaceLayoutViewModel>) {
  const { active, split } = navigation;

  return (
    <div
      data-testid="workspace-layout"
      className="flex size-full min-h-0 gap-32 bg-top-left bg-no-repeat p-32"
      style={{
        backgroundImage: `url(${theme === "light" ? lightBackground : darkBackground})`,
        backgroundSize: BACKGROUND_SIZE,
      }}
    >
      <WorkspaceSidebar
        groups={groups}
        theme={theme}
        focusedToolId={active}
        otherPaneToolId={split}
        onOpen={navigation.open}
        onOpenInSplit={navigation.openInSplit}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-24">
        <WorkspaceTopBar
          search={
            <ToolSearch
              open={isSearchOpen}
              onOpenChange={setSearchOpen}
              catalog={catalog}
              onOpen={navigation.open}
              onOpenInSplit={navigation.openInSplit}
            />
          }
          tabs={
            <ToolTabStrip
              tabs={tabs}
              activeId={active}
              splitId={split}
              onSelect={navigation.focus}
              onClose={navigation.close}
            />
          }
          isSplitOpen={split !== undefined}
          canSplit={canSplit}
          onToggleSplit={navigation.toggleSplit}
          settings={settings}
          status={status}
        />
        <div className="flex min-h-0 flex-1 gap-12">
          {activeTool ? (
            <ToolPane
              key={activeTool.id}
              tool={activeTool}
              variant="main"
              isCompact={splitTool !== undefined}
            />
          ) : (
            <WorkspaceEmptyState onSearch={openSearch} />
          )}
          {splitTool && (
            <ToolPane
              key={splitTool.id}
              tool={splitTool}
              variant="split"
              isCompact
              onCloseSplit={navigation.closeSplit}
            />
          )}
        </div>
      </div>
    </div>
  );
}
