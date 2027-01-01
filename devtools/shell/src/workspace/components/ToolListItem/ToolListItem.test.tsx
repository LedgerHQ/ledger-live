import { fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import type { ToolId } from "@devtools/registry";
import { ToolListItem } from "./ToolListItem";

const id = "env" as ToolId;

describe("ToolListItem", () => {
  it("opens the tool on click", async () => {
    const onOpen = jest.fn();
    render(<ToolListItem id={id} label="Env" isActive={false} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: "Env" }));
    expect(onOpen).toHaveBeenCalledWith(id);
  });

  it("opens the tool in split on shift-click when it can", () => {
    const onOpen = jest.fn();
    const onOpenInSplit = jest.fn();
    render(
      <ToolListItem
        id={id}
        label="Env"
        isActive={false}
        onOpen={onOpen}
        onOpenInSplit={onOpenInSplit}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Env" }), { shiftKey: true });
    expect(onOpenInSplit).toHaveBeenCalledWith(id);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("marks the active tool as current", () => {
    render(<ToolListItem id={id} label="Env" isActive onOpen={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Env" })).toHaveAttribute("aria-current", "page");
  });

  it("says when the tool is open in the other pane", () => {
    render(
      <ToolListItem id={id} label="Env" isActive={false} isOpenInOtherPane onOpen={jest.fn()} />,
    );
    expect(screen.getByRole("button", { name: /Env.*other pane/ })).toBeVisible();
  });
});
