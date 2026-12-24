import { fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { Category } from "@devtools/registry";
import { resetSessionExpandedGroup } from "../../hooks/useSessionExpandedGroup";
import { resetSessionSidebarCollapsed } from "../../hooks/useSessionSidebarCollapsed";
import { WorkspaceSidebar } from "./WorkspaceSidebar";

jest.mock("@shared/ui-animated-logo/web", () => ({
  AnimatedLogo: () => <div data-testid="animated-logo" />,
}));

const groups = [
  {
    key: Category.CONFIGURATION,
    title: Category.CONFIGURATION,
    tools: [
      { id: "feature-flags", label: "Feature flags" },
      { id: "env", label: "Env" },
    ],
  },
  {
    key: Category.FEATURES_AND_FLOWS,
    title: Category.FEATURES_AND_FLOWS,
    tools: [{ id: "cloud-sync", label: "Cloud sync" }],
  },
];

function renderSidebar(props: Partial<Parameters<typeof WorkspaceSidebar>[0]> = {}) {
  const onOpen = jest.fn();
  const onOpenInSplit = jest.fn();
  const view = render(
    <WorkspaceSidebar
      variant="large"
      groups={groups}
      theme="dark"
      onOpen={onOpen}
      onOpenInSplit={onOpenInSplit}
      {...props}
    />,
  );
  return { ...view, onOpen, onOpenInSplit };
}

const expandGroup = (name: RegExp) => userEvent.click(screen.getByRole("button", { name }));

const collapseSidebar = () => userEvent.click(screen.getByRole("button", { name: /collapse/i }));

afterEach(() => {
  resetSessionExpandedGroup();
  resetSessionSidebarCollapsed();
});

describe("WorkspaceSidebar", () => {
  it("shows the animated logo above the groups", () => {
    renderSidebar();
    expect(screen.getByTestId("animated-logo")).toBeInTheDocument();
  });

  it("shows every group of the catalog, collapsed", () => {
    renderSidebar();
    expect(screen.getByRole("button", { name: /Configuration/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Features & flows/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cloud sync/ })).not.toBeInTheDocument();
  });

  it("marks the focused pane's tool active", async () => {
    renderSidebar({ focusedToolId: "env" });
    await expandGroup(/Configuration/);
    expect(screen.getByRole("button", { name: /Env/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: /Feature flags/ })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("opens a tool on click and in split on shift-click, without moving the active tool", async () => {
    const user = userEvent.setup();
    const { onOpen, onOpenInSplit } = renderSidebar({ focusedToolId: "env" });
    await expandGroup(/Configuration/);
    await user.click(screen.getByRole("button", { name: /Feature flags/ }));
    await expandGroup(/Features & flows/);
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("button", { name: /Cloud sync/ }));
    await user.keyboard("{/Shift}");
    expect(onOpen).toHaveBeenCalledWith("feature-flags");
    expect(onOpenInSplit).toHaveBeenCalledWith("cloud-sync");
    expect(screen.getByRole("button", { name: /Configuration/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("closes the open group when another one opens", async () => {
    renderSidebar();
    await expandGroup(/Configuration/);
    await expandGroup(/Features & flows/);
    expect(screen.queryByRole("button", { name: /Env/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cloud sync/ })).toBeInTheDocument();
  });

  it("expands a group and keeps it expanded for the session", async () => {
    const { unmount } = renderSidebar();
    await expandGroup(/Configuration/);
    expect(screen.getByRole("button", { name: /Env/ })).toBeInTheDocument();
    unmount();
    renderSidebar();
    expect(screen.getByRole("button", { name: /Env/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cloud sync/ })).not.toBeInTheDocument();
  });

  it("marks the group of the focused tool active while the group is collapsed", () => {
    renderSidebar({ focusedToolId: "env" });
    expect(screen.getByRole("button", { name: /Configuration/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("drops the sidebar focus when the window loses it", () => {
    renderSidebar();
    const entry = screen.getByRole("button", { name: /Configuration/ });
    entry.focus();
    fireEvent.blur(window);
    expect(entry).not.toHaveFocus();
  });

  it("reaches the collapse toggle with the keyboard", async () => {
    const user = userEvent.setup();
    renderSidebar();
    const toggle = screen.getByRole("button", { name: /collapse/i });
    while (document.activeElement !== toggle) await user.tab();
    expect(toggle).toHaveFocus();
  });

  describe("collapsed", () => {
    it("shows the group entries only, not their tools", async () => {
      renderSidebar();
      await expandGroup(/Configuration/);
      await collapseSidebar();
      expect(screen.getByRole("button", { name: /Configuration/ })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      expect(screen.queryByRole("button", { name: /Env/ })).not.toBeInTheDocument();
    });

    it("marks the group of the focused tool active", async () => {
      renderSidebar({ focusedToolId: "env" });
      await expandGroup(/Configuration/);
      await collapseSidebar();
      expect(screen.getByRole("button", { name: /Configuration/ })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });

    it("expands the sidebar with the group open when a group is clicked", async () => {
      renderSidebar();
      await collapseSidebar();
      await userEvent.click(screen.getByRole("button", { name: /Features & flows/ }));
      expect(screen.getByRole("button", { name: /Cloud sync/ })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /collapse/i })).toBeInTheDocument();
    });

    it("stays collapsed for the next sidebar of the session", async () => {
      const { unmount } = renderSidebar();
      await collapseSidebar();
      unmount();
      renderSidebar();
      expect(screen.getByRole("button", { name: /expand/i })).toBeInTheDocument();
    });
  });
});
