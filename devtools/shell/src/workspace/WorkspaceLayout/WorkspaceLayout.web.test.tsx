import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@support/jest/devtools/web";
import { mockDevToolsConfig } from "jest/test-utils";
import { resetSessionExpandedGroup } from "../hooks/useSessionExpandedGroup";
import { resetSessionSidebarCollapsed } from "../hooks/useSessionSidebarCollapsed";
import { WorkspaceLayout } from "./WorkspaceLayout";

jest.mock("@shared/ui-animated-logo/web", () => ({
  AnimatedLogo: () => <div data-testid="animated-logo" />,
}));

jest.mock("../../components/ToolShell/ToolShell", () => ({
  ToolShell: ({ tool }: { tool: { id: string; label: string } }) => {
    const { useToolProps } = jest.requireActual("../../context");
    const props: { marker?: string } | undefined = useToolProps(tool.id);
    return <p>{`${tool.label} content ${props?.marker ?? "no props"}`}</p>;
  },
}));

const config = mockDevToolsConfig([
  { id: "feature-flags", config: { marker: "provided" } },
  { id: "env", config: { marker: "provided" } },
  { id: "cloud-sync", config: { marker: "provided" } },
]);

const renderWorkspace = (props: Partial<Parameters<typeof WorkspaceLayout>[0]> = {}) =>
  render(
    <WorkspaceLayout
      config={config}
      theme="dark"
      settings={<p>Host settings</p>}
      status={{ trigger: <span>Host status</span>, details: <p>Host status details</p> }}
      {...props}
    />,
  );

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

beforeEach(() => {
  localStorage.clear();
  resetSessionExpandedGroup();
  resetSessionSidebarCollapsed();
});

describe("WorkspaceLayout", () => {
  it("starts on the empty state", () => {
    renderWorkspace();
    expect(screen.getByTestId("workspace-empty-state")).toBeVisible();
  });

  it("opens a tool from the search dialog, then closes it", async () => {
    renderWorkspace();
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.type(screen.getByRole("combobox"), "feature");
    await userEvent.click(await screen.findByRole("option", { name: /feature flags/i }));
    expect(await screen.findByText("Feature flags content provided")).toBeVisible();

    await userEvent.click(screen.getByTestId("tool-tab-close"));
    expect(screen.getByTestId("workspace-empty-state")).toBeVisible();
  });

  it("opens and closes a split", async () => {
    renderWorkspace({
      defaultNavigation: { tabs: ["feature-flags", "env"], active: "feature-flags" },
    });
    await userEvent.click(screen.getByRole("button", { name: "Open split" }));
    expect(screen.getAllByTestId("tool-pane")).toHaveLength(2);

    const [splitPane] = screen.getAllByTestId("tool-pane").slice(-1);
    await userEvent.click(within(splitPane).getByRole("button", { name: "Close split" }));
    expect(screen.getAllByTestId("tool-pane")).toHaveLength(1);
  });

  it("pins the open tool", async () => {
    renderWorkspace({ defaultNavigation: { tabs: ["env"], active: "env" } });
    await userEvent.click(screen.getByRole("button", { name: "Pin tool" }));
    expect(screen.getByRole("button", { name: "Unpin tool" })).toBeVisible();
  });

  it("shows the host settings and status slots", async () => {
    renderWorkspace();
    await userEvent.click(screen.getByTestId("settings-popover-trigger"));
    expect(await screen.findByText("Host settings")).toBeVisible();
    await userEvent.click(screen.getByTestId("status-popover-trigger"));
    expect(await screen.findByText("Host status details")).toBeVisible();
  });

  it("ignores the tools of the default navigation that are not in the catalog", async () => {
    renderWorkspace({
      defaultNavigation: { tabs: ["env", "not-in-config"], active: "env", split: "not-in-config" },
    });
    expect(screen.getAllByTestId("tool-pane")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Open split" })).toBeDisabled();
  });

  describe("controlled navigation", () => {
    it("reports the tool a tab focuses as a push, and keeps showing the host's navigation", async () => {
      const onNavigationChange = jest.fn();
      renderWorkspace({
        navigation: { tabs: ["feature-flags", "env"], active: "feature-flags" },
        onNavigationChange,
      });
      expect(await screen.findByText("Feature flags content provided")).toBeVisible();

      await userEvent.click(screen.getByRole("radio", { name: /env/i }));

      expect(onNavigationChange).toHaveBeenCalledWith(
        { tabs: ["feature-flags", "env"], active: "env" },
        { history: "push" },
      );
      expect(screen.getByText("Feature flags content provided")).toBeVisible();
    });

    it("shows the host's navigation without the tools the config does not hold, without reporting it", async () => {
      const onNavigationChange = jest.fn();
      renderWorkspace({
        navigation: { tabs: ["gone", "env"], active: "gone" },
        onNavigationChange,
      });
      expect(await screen.findByText("Environment variables content provided")).toBeVisible();
      expect(onNavigationChange).not.toHaveBeenCalled();
    });
  });
});
