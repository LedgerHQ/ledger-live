import { useMemo, useSyncExternalStore, useState, type ComponentProps } from "react";
import { Button, ThemeProvider } from "@ledgerhq/lumen-ui-react";
import {
  ToolPane,
  WorkspaceEmptyState,
  WorkspaceSidebar,
  sidebarGroups,
  usePinnedTools,
  type SidebarTool,
} from "@devtools/shell/workspace";

type PaneTool = ComponentProps<typeof ToolPane>["tool"];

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

type CatalogCategories = Parameters<typeof sidebarGroups>[0];

const group = (
  category: CatalogCategories[number]["category"],
  tools: SidebarTool[],
): CatalogCategories[number] => ({ category, tools });

const categories: CatalogCategories = [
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

const FakeToolBody = ({ label }: { label: string }) => (
  <div className="p-16 body-2 text-muted">{label} tool body</div>
);

const toolOf = (id?: string): PaneTool | undefined => {
  const entry = categories.find(c => c.tools.some(t => t.id === id));
  const found = entry?.tools.find(t => t.id === id);
  if (!entry || !found) return undefined;
  return {
    id: found.id,
    label: found.label,
    desc: `Playground stand-in for the ${found.label} tool.`,
    category: entry.category,
    kind: "tool",
    component: () => <FakeToolBody label={found.label} />,
  };
};

/** A manual test page for the workspace components, until web-tools switches to WorkspaceLayout. */
export default function DevToolsPlayground() {
  const [toolId, setToolId] = useState<string>();
  const theme = useSystemTheme();
  const { pinnedToolIds } = usePinnedTools();
  const groups = useMemo(() => sidebarGroups(categories, pinnedToolIds), [pinnedToolIds]);
  const tool = useMemo(() => toolOf(toolId), [toolId]);

  return (
    <ThemeProvider colorScheme="system">
      <div className="flex h-screen gap-16 bg-canvas p-16">
        <WorkspaceSidebar
          groups={groups}
          theme={theme}
          focusedToolId={toolId}
          onOpen={setToolId}
          onOpenInSplit={setToolId}
        />
        <div className="flex min-w-0 flex-1 rounded-xl border border-muted">
          {tool ? (
            <ToolPane tool={tool} variant="main" />
          ) : (
            <WorkspaceEmptyState onSearch={() => window.alert("Search dialog (LIVE-44266)")} />
          )}
        </div>
        {tool && (
          <Button
            className="self-start"
            appearance="gray"
            size="sm"
            onClick={() => setToolId(undefined)}
          >
            Close tool
          </Button>
        )}
      </div>
    </ThemeProvider>
  );
}
