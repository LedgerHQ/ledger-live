import userEvent from "@testing-library/user-event";
import { SideBar, SideBarLeading } from "@ledgerhq/lumen-ui-react";
import { render, screen } from "@support/jest/devtools/web";
import { Category } from "@devtools/registry";
import { SidebarGroup } from "./SidebarGroup";

const tools = [
  { id: "feature-flags", label: "Feature flags" },
  { id: "env", label: "Env" },
];

function renderGroup({
  active = "",
  isExpanded = true,
  focusedToolId,
  otherPaneToolId,
}: {
  active?: string;
  isExpanded?: boolean;
  focusedToolId?: string;
  otherPaneToolId?: string;
} = {}) {
  const onToggle = jest.fn();
  const onOpen = jest.fn();
  render(
    <SideBar active={active}>
      <SideBarLeading>
        <SidebarGroup
          groupKey={Category.CONFIGURATION}
          title="Configuration"
          tools={tools}
          isExpanded={isExpanded}
          onToggle={onToggle}
          focusedToolId={focusedToolId}
          otherPaneToolId={otherPaneToolId}
          onOpen={onOpen}
          onOpenInSplit={jest.fn()}
        />
      </SideBarLeading>
    </SideBar>,
  );
  return { onToggle, onOpen, header: screen.getByRole("button", { name: /Configuration/ }) };
}

describe("SidebarGroup", () => {
  it("shows the group name", () => {
    const { header } = renderGroup();
    expect(header).toHaveTextContent(/^Configuration$/);
  });

  it("lists its tools when expanded", () => {
    const { header } = renderGroup();
    expect(header).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Feature flags/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Env/ })).toBeInTheDocument();
  });

  it("hides its tools when collapsed", () => {
    const { header } = renderGroup({ isExpanded: false });
    expect(header).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /Feature flags/ })).not.toBeInTheDocument();
  });

  it("toggles from its entry", async () => {
    const { onToggle, header } = renderGroup();
    await userEvent.click(header);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("is active when the sidebar's active value is the group", () => {
    const { header } = renderGroup({ active: Category.CONFIGURATION, isExpanded: false });
    expect(header).toHaveAttribute("aria-current", "page");
  });

  it("marks the focused tool as the current page", () => {
    renderGroup({ focusedToolId: "env" });
    expect(screen.getByRole("button", { name: /Env/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: /Feature flags/ })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("opens a tool on click", async () => {
    const { onOpen } = renderGroup();
    await userEvent.click(screen.getByRole("button", { name: /Env/ }));
    expect(onOpen).toHaveBeenCalledWith("env");
  });

  it("marks the tool open in the other pane", () => {
    renderGroup({ otherPaneToolId: "env" });
    expect(screen.getByRole("button", { name: /Env/ })).toHaveAccessibleName(
      "Env (open in the other pane)",
    );
  });
});
