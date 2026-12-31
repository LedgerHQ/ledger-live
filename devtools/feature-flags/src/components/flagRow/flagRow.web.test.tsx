import { render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import type { FlagDisplayState } from "../../types";
import { FlagRow } from "../../components";

const baseDisplay: FlagDisplayState = {
  id: "mockFeature",
  resolved: { enabled: false },
  isOverridden: false,
};

describe("FlagRow", () => {
  it("renders the flag id and 'Off' indicator when disabled", () => {
    render(
      <FlagRow
        display={baseDisplay}
        setOverride={jest.fn()}
        clearOverride={jest.fn()}
        onSelect={jest.fn()}
      />,
    );
    expect(screen.getByText("mockFeature")).toBeInTheDocument();
    expect(screen.getByText("Off")).toBeInTheDocument();
  });

  it("renders 'On' indicator when enabled", () => {
    render(
      <FlagRow
        display={{ ...baseDisplay, resolved: { enabled: true } }}
        setOverride={jest.fn()}
        clearOverride={jest.fn()}
        onSelect={jest.fn()}
      />,
    );
    expect(screen.getByText("On")).toBeInTheDocument();
  });

  it("shows a single Overridden tag and no row tint when isOverridden", () => {
    const { container } = render(
      <FlagRow
        display={{ ...baseDisplay, isOverridden: true }}
        setOverride={jest.fn()}
        clearOverride={jest.fn()}
        onSelect={jest.fn()}
      />,
    );
    expect(screen.getByText("Overridden")).toBeInTheDocument();
    expect(container.firstChild).not.toHaveClass("bg-active-subtle");
  });

  it("does not show the Overridden tag or reset button when not overridden", () => {
    render(
      <FlagRow
        display={baseDisplay}
        setOverride={jest.fn()}
        clearOverride={jest.fn()}
        onSelect={jest.fn()}
      />,
    );
    expect(screen.queryByText("Overridden")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reset override" })).not.toBeInTheDocument();
  });

  it("resets the override without selecting the row when the reset button is clicked", async () => {
    const clearOverride = jest.fn();
    const onSelect = jest.fn();
    const user = userEvent.setup();
    render(
      <FlagRow
        display={{ ...baseDisplay, isOverridden: true }}
        setOverride={jest.fn()}
        clearOverride={clearOverride}
        onSelect={onSelect}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Reset override" }));
    expect(clearOverride).toHaveBeenCalledWith("mockFeature");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("does not select the row when pressing Enter on the reset button", async () => {
    const clearOverride = jest.fn();
    const onSelect = jest.fn();
    const user = userEvent.setup();
    render(
      <FlagRow
        display={{ ...baseDisplay, isOverridden: true }}
        setOverride={jest.fn()}
        clearOverride={clearOverride}
        onSelect={onSelect}
      />,
    );
    screen.getByRole("button", { name: "Reset override" }).focus();
    await user.keyboard("{Enter}");
    expect(clearOverride).toHaveBeenCalledWith("mockFeature");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("does not apply overridden background classes when not overridden", () => {
    const { container } = render(
      <FlagRow
        display={baseDisplay}
        setOverride={jest.fn()}
        clearOverride={jest.fn()}
        onSelect={jest.fn()}
      />,
    );
    expect(container.querySelector(".bg-active-subtle")).not.toBeInTheDocument();
  });

  it("calls setOverride with toggled enabled value when switch is clicked", async () => {
    const setOverride = jest.fn();
    const user = userEvent.setup();
    render(
      <FlagRow
        display={baseDisplay}
        setOverride={setOverride}
        clearOverride={jest.fn()}
        onSelect={jest.fn()}
      />,
    );
    await user.click(screen.getByRole("switch"));
    expect(setOverride).toHaveBeenCalledWith("mockFeature", { enabled: true });
  });

  it("merges existing override fields when toggling", async () => {
    const setOverride = jest.fn();
    const user = userEvent.setup();
    render(
      <FlagRow
        display={{
          ...baseDisplay,
          resolved: { enabled: true, params: "value" },
          isOverridden: true,
        }}
        setOverride={setOverride}
        clearOverride={jest.fn()}
        onSelect={jest.fn()}
      />,
    );
    await user.click(screen.getByRole("switch"));
    expect(setOverride).toHaveBeenCalledWith("mockFeature", { params: "value", enabled: false });
  });

  describe("selection", () => {
    it("calls onSelect when the row body is clicked", async () => {
      const onSelect = jest.fn();
      const user = userEvent.setup();
      render(
        <FlagRow
          display={baseDisplay}
          setOverride={jest.fn()}
          clearOverride={jest.fn()}
          onSelect={onSelect}
        />,
      );
      await user.click(screen.getByText("mockFeature"));
      expect(onSelect).toHaveBeenCalled();
    });

    it("does not call onSelect when the switch is clicked", async () => {
      const onSelect = jest.fn();
      const user = userEvent.setup();
      render(
        <FlagRow
          display={baseDisplay}
          setOverride={jest.fn()}
          clearOverride={jest.fn()}
          onSelect={onSelect}
        />,
      );
      await user.click(screen.getByRole("switch"));
      expect(onSelect).not.toHaveBeenCalled();
    });
  });
});
