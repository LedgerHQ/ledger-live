import { useSyncExternalStore, useState } from "react";
import { Button, ThemeProvider } from "@ledgerhq/lumen-ui-react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import {
  WorkspaceEmptyState,
  WorkspaceSidebar,
  type SidebarGroupEntry,
  type SidebarTool,
} from "@devtools/shell/workspace";

type Pane = "main" | "split";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeToColorScheme(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const useSystemTheme = () =>
  useSyncExternalStore(subscribeToColorScheme, () =>
    window.matchMedia(DARK_QUERY).matches ? "dark" : "light",
  );

const tool = (id: string, label: string): SidebarTool => ({ id, label });

const group = (category: string, tools: SidebarTool[]): SidebarGroupEntry => ({
  key: category,
  title: category,
  tools,
});

const groups: SidebarGroupEntry[] = [
  group("Configuration", [
    tool("feature-flags", "Feature flags"),
    tool("env", "Env"),
    tool("app-config", "App config"),
  ]),
  group("Features & flows", [
    tool("trustchain", "Trustchain"),
    tool("cloud-sync", "Cloud sync"),
    tool("device-onboarding", "Device onboarding"),
    tool("pay-card", "Pay card"),
  ]),
  group("Accounts", [
    tool("mock-accounts", "Mock accounts"),
    tool("account-data", "Account data"),
    tool("account-name", "Account name"),
    tool("account-portfolio", "Account portfolio"),
    tool("account-balance", "Account balance"),
    tool("account-balance-history", "Balance history"),
    tool("account-operation", "Account operation"),
    tool("receive", "Receive"),
  ]),
];

const labelOf = (id?: string) =>
  groups.flatMap(g => g.tools).find(t => t.id === id)?.label ?? "No tool";

/** A manual test page for the workspace components, until web-tools switches to WorkspaceLayout. */
export default function DevToolsPlayground() {
  const [tools, setTools] = useState<Record<Pane, string | undefined>>({
    main: undefined,
    split: undefined,
  });
  const [focused, setFocused] = useState<Pane>("main");
  const theme = useSystemTheme();
  const other: Pane = focused === "main" ? "split" : "main";

  const open = (id: string) => setTools(current => ({ ...current, [focused]: id }));
  const openInSplit = (id: string) => {
    setTools(current => ({ ...current, split: id }));
    setFocused("split");
  };
  const closeFocusedTool = () => setTools(current => ({ ...current, [focused]: undefined }));
  const closeSplit = () => {
    setTools(current => ({ ...current, split: undefined }));
    setFocused("main");
  };

  return (
    <ThemeProvider colorScheme="system">
      <div className="flex h-screen gap-16 bg-canvas p-16">
        <WorkspaceSidebar
          groups={groups}
          theme={theme}
          focusedToolId={tools[focused]}
          otherPaneToolId={tools[other]}
          onOpen={open}
          onOpenInSplit={openInSplit}
        />
        <div className="flex flex-1 gap-16">
          {(["main", "split"] as const)
            .filter(pane => pane === "main" || tools.split)
            .map(pane =>
              tools[pane] ? (
                <button
                  key={pane}
                  type="button"
                  onClick={() => setFocused(pane)}
                  className={cn(
                    "flex flex-1 flex-col items-center justify-center gap-8 rounded-xl border text-base",
                    focused === pane ? "border-active bg-muted" : "border-muted",
                  )}
                >
                  <span className="body-2 text-muted">
                    {pane === focused ? `${pane} (focused)` : pane}
                  </span>
                  <span className="heading-4">{labelOf(tools[pane])}</span>
                </button>
              ) : (
                <div
                  key={pane}
                  className={cn(
                    "flex flex-1 rounded-xl border",
                    focused === pane ? "border-active bg-muted" : "border-muted",
                  )}
                >
                  <WorkspaceEmptyState
                    onSearch={() => window.alert("Search dialog (LIVE-44266)")}
                  />
                </div>
              ),
            )}
        </div>
        <div className="flex flex-col gap-8 self-start">
          {tools[focused] && (
            <Button appearance="gray" size="sm" onClick={closeFocusedTool}>
              Close tool
            </Button>
          )}
          {tools.split && (
            <Button appearance="gray" size="sm" onClick={closeSplit}>
              Close split
            </Button>
          )}
        </div>
      </div>
    </ThemeProvider>
  );
}
