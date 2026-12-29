import { cn } from "@ledgerhq/lumen-design-core/cn";
import { SplitPanes } from "../components/SplitPanes";
import { ToolMenu } from "../components/ToolMenu";
import { ToolPane } from "../components/ToolPane";
import { ToolSearch } from "../components/ToolSearch";
import { ToolTabStrip } from "../components/ToolTabStrip";
import { WorkspaceEmptyState } from "../components/WorkspaceEmptyState";
import { WorkspaceSidebar } from "../components/WorkspaceSidebar";
import { WorkspaceTopBar } from "../components/WorkspaceTopBar";
import type { WorkspaceVariant } from "../hooks/useWorkspaceVariant";
import type { WorkspaceLayoutViewModel } from "./useWorkspaceLayoutViewModel";
import darkBackground from "../assets/workspace-background-dark.webp";
import lightBackground from "../assets/workspace-background-light.webp";

const BACKGROUND_SIZE = "460px 285px";

const LAYOUT_CLASSES: Record<WorkspaceVariant, { root: string; column: string }> = {
  small: { root: "gap-12 p-12", column: "gap-12" },
  standard: { root: "gap-32 p-32", column: "gap-24" },
  large: { root: "gap-32 p-32", column: "gap-24" },
};

export function WorkspaceLayoutView({
  variant,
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
  const isSmall = variant === "small";
  const classes = LAYOUT_CLASSES[variant];

  const panes = activeTool
    ? [
        {
          id: activeTool.id,
          node: (
            <ToolPane
              tool={activeTool}
              variant="main"
              isCompact={splitTool !== undefined || isSmall}
            />
          ),
        },
        ...(splitTool
          ? [
              {
                id: splitTool.id,
                node: (
                  <ToolPane
                    tool={splitTool}
                    variant="split"
                    isCompact
                    onCloseSplit={navigation.closeSplit}
                  />
                ),
              },
            ]
          : []),
      ]
    : [{ id: "empty", node: <WorkspaceEmptyState onSearch={openSearch} /> }];

  return (
    <div
      data-testid="workspace-layout"
      data-variant={variant}
      className={cn("flex size-full min-h-0 bg-top-left bg-no-repeat", classes.root)}
      style={{
        backgroundImage: `url(${theme === "light" ? lightBackground : darkBackground})`,
        backgroundSize: BACKGROUND_SIZE,
      }}
    >
      {!isSmall && (
        <WorkspaceSidebar
          variant={variant}
          groups={groups}
          theme={theme}
          focusedToolId={active}
          otherPaneToolId={split}
          onOpen={navigation.open}
          onOpenInSplit={navigation.openInSplit}
        />
      )}
      <div className={cn("flex min-w-0 flex-1 flex-col", classes.column)}>
        <WorkspaceTopBar
          variant={variant}
          menu={
            isSmall && (
              <ToolMenu
                groups={groups}
                focusedToolId={active}
                otherPaneToolId={split}
                onOpen={navigation.open}
              />
            )
          }
          search={
            <ToolSearch
              variant={variant}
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
        <SplitPanes variant={variant} panes={panes} />
      </div>
    </div>
  );
}
