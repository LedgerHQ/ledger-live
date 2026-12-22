import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { ToolTabClose } from "./ToolTabClose";

describe("ToolTabClose", () => {
  it("closes on click, without letting the click reach the segment", async () => {
    const onClose = jest.fn();
    const onParentClick = jest.fn();
    render(
      <button type="button" onClick={onParentClick}>
        <ToolTabClose label="Env" onClose={onClose} />
      </button>,
    );
    await userEvent.click(screen.getByTestId("tool-tab-close"));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onParentClick).not.toHaveBeenCalled();
  });

  it("keeps the focus where it is on mouse down", () => {
    render(<ToolTabClose label="Env" onClose={jest.fn()} />);
    const notPrevented = screen
      .getByTestId("tool-tab-close")
      .dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    expect(notPrevented).toBe(false);
  });

  it("names the tab it closes in its hint", () => {
    render(<ToolTabClose label="Env" onClose={jest.fn()} />);
    expect(screen.getByTestId("tool-tab-close")).toHaveAttribute("title", "Close Env");
  });
});
