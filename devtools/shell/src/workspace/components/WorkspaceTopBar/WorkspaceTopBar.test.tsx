import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { WorkspaceTopBar } from "./WorkspaceTopBar";

const renderBar = (props: Partial<Parameters<typeof WorkspaceTopBar>[0]> = {}) => {
  const handlers = { onToggleSplit: jest.fn() };
  render(
    <WorkspaceTopBar
      variant="large"
      search={<p>Search slot</p>}
      isSplitOpen={false}
      canSplit
      settings={<p>Host settings</p>}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
};

describe("WorkspaceTopBar", () => {
  it.each([
    ["large", true],
    ["standard", false],
    ["small", false],
  ] as const)("in the %s variant, the tabs sit before the actions: %s", (variant, isBefore) => {
    renderBar({ variant, tabs: <p>Tabs slot</p>, status: { trigger: <span>Host status</span> } });
    const tabs = screen.getByText("Tabs slot");
    const status = screen.getByText("Host status");
    const position = tabs.compareDocumentPosition(status);
    expect(Boolean(position & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(isBefore);
  });

  it("shows the search slot", () => {
    renderBar();
    expect(screen.getByText("Search slot")).toBeVisible();
  });

  it("opens a split when none is open", async () => {
    const { onToggleSplit } = renderBar();
    const toggle = screen.getByRole("button", { name: "Open split" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    expect(onToggleSplit).toHaveBeenCalledTimes(1);
  });

  it("closes the split when one is open", async () => {
    const { onToggleSplit } = renderBar({ isSplitOpen: true });
    const toggle = screen.getByRole("button", { name: "Close split" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    expect(onToggleSplit).toHaveBeenCalledTimes(1);
  });

  it("disables the split toggle when there is no tab to split with", () => {
    renderBar({ canSplit: false });
    expect(screen.getByRole("button", { name: "Open split" })).toBeDisabled();
  });

  it("keeps the toggle enabled to close a split", () => {
    renderBar({ isSplitOpen: true, canSplit: false });
    expect(screen.getByRole("button", { name: "Close split" })).toBeEnabled();
  });

  it("shows the host settings in the settings popover", async () => {
    renderBar();
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(await screen.findByText("Host settings")).toBeVisible();
  });

  it("has no settings button without host settings", () => {
    renderBar({ settings: undefined });
    expect(screen.queryByTestId("settings-popover-trigger")).not.toBeInTheDocument();
  });
});
