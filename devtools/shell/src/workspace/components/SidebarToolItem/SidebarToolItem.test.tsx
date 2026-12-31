import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { SidebarToolItem } from "./SidebarToolItem";

function renderItem({
  isActive = false,
  isOpenInOtherPane = false,
}: { isActive?: boolean; isOpenInOtherPane?: boolean } = {}) {
  const onOpen = jest.fn();
  const onOpenInSplit = jest.fn();
  render(
    <SidebarToolItem
      id="feature-flags"
      label="Feature flags"
      isActive={isActive}
      isOpenInOtherPane={isOpenInOtherPane}
      onOpen={onOpen}
      onOpenInSplit={onOpenInSplit}
    />,
  );
  return { onOpen, onOpenInSplit, item: screen.getByRole("button", { name: /Feature flags/ }) };
}

describe("SidebarToolItem", () => {
  it("opens the tool on click", async () => {
    const { onOpen, onOpenInSplit, item } = renderItem();
    await userEvent.click(item);
    expect(onOpen).toHaveBeenCalledWith("feature-flags");
    expect(onOpenInSplit).not.toHaveBeenCalled();
  });

  it("opens the tool in split on shift-click", async () => {
    const user = userEvent.setup();
    const { onOpen, onOpenInSplit, item } = renderItem();
    await user.keyboard("{Shift>}");
    await user.click(item);
    await user.keyboard("{/Shift}");
    expect(onOpenInSplit).toHaveBeenCalledWith("feature-flags");
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("is the current page when active", () => {
    const { item } = renderItem({ isActive: true });
    expect(item).toHaveAttribute("aria-current", "page");
  });

  it("is not the current page when inactive", () => {
    const { item } = renderItem();
    expect(item).not.toHaveAttribute("aria-current");
  });

  it("marks the tool open in the other pane", () => {
    const { item } = renderItem({ isOpenInOtherPane: true });
    expect(item).toHaveAccessibleName("Feature flags (open in the other pane)");
    expect(item).toHaveAttribute("title", "Feature flags (open in the other pane)");
  });

  it("gives the full name on hover, for a label the sidebar width cuts off", () => {
    const { item } = renderItem();
    expect(item).toHaveAttribute("title", "Feature flags");
  });
});
