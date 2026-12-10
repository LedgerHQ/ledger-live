import { act } from "react";
import { createPortal } from "react-dom";
import { render, screen } from "@support/jest/devtools/web";
import { ToolRowItem } from "./ToolRowItem";
import { makeTool } from "jest/fixtures";
import { Category } from "@devtools/registry";

const tool = makeTool({
  id: "test-tool",
  label: "Test Tool",
  desc: "Inspects something.",
  category: Category.CONFIGURATION,
});

describe("ToolRowItem", () => {
  it("renders the tool label", () => {
    render(<ToolRowItem tool={tool} onSelect={jest.fn()} />);
    expect(screen.getByText("Test Tool")).toBeInTheDocument();
  });

  it("calls onSelect when clicked", () => {
    const onSelect = jest.fn();
    render(<ToolRowItem tool={tool} onSelect={onSelect} />);
    screen.getByRole("button").click();
    expect(onSelect).toHaveBeenCalled();
  });

  it("shows the description in place after a short hover of the info icon in a window of its own", async () => {
    jest.useFakeTimers();
    const popup = document.createElement("iframe");
    document.body.appendChild(popup);
    const popupDocument = popup.contentDocument!;
    const popupWindow = popup.contentWindow as Window & typeof globalThis;
    render(createPortal(<ToolRowItem tool={tool} onSelect={jest.fn()} />, popupDocument.body));
    const row = popupDocument.querySelector("[aria-label=Info]")!;

    act(() => {
      row.dispatchEvent(new popupWindow.MouseEvent("mouseover", { bubbles: true }));
    });
    expect(popupDocument.querySelector("[role=tooltip]")).toBeNull();

    act(() => jest.advanceTimersByTime(200));
    expect(popupDocument.querySelector("[role=tooltip]")).toHaveTextContent("Inspects something.");

    act(() => {
      row.dispatchEvent(new popupWindow.MouseEvent("mouseout", { bubbles: true }));
    });
    expect(popupDocument.querySelector("[role=tooltip]")).toBeNull();
    jest.useRealTimers();
  });
});
