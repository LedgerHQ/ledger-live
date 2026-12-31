import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@support/jest/devtools/web";
import { SegmentedControl } from "@ledgerhq/lumen-ui-react";
import { ToolTabSegment } from "./ToolTabSegment";

function renderSegment({ isInSplit = false }: { isInSplit?: boolean } = {}) {
  const onClose = jest.fn();
  render(
    <SegmentedControl selectedValue="env" onSelectedChange={jest.fn()}>
      <ToolTabSegment
        value="env"
        label="Environment"
        isInSplit={isInSplit}
        isTabStop
        onClose={onClose}
      />
    </SegmentedControl>,
  );
  return { onClose, segment: screen.getByRole("radio", { name: /Environment/ }) };
}

describe("ToolTabSegment", () => {
  it("shows its label", () => {
    expect(renderSegment().segment).toHaveTextContent("Environment");
  });

  it("is hinted with its label", () => {
    expect(renderSegment().segment).toHaveAttribute("title", "Environment");
  });

  it("marks and hints a tool open in split", () => {
    const { segment } = renderSegment({ isInSplit: true });
    expect(within(segment).getByText("(open in split)")).toBeInTheDocument();
    expect(segment).toHaveAttribute("title", "Environment (open in split)");
  });

  it("has no split marker otherwise", () => {
    const { segment } = renderSegment();
    expect(within(segment).queryByText("(open in split)")).not.toBeInTheDocument();
  });

  it("closes with its close handle", async () => {
    const { onClose, segment } = renderSegment();
    await userEvent.click(within(segment).getByTestId("tool-tab-close"));
    expect(onClose).toHaveBeenCalledWith("env");
  });

  it.each(["Delete", "Backspace"])("closes with %s once focused", async key => {
    const { onClose, segment } = renderSegment();
    segment.focus();
    await userEvent.keyboard(`{${key}}`);
    expect(onClose).toHaveBeenCalledWith("env");
  });

  it("ignores other keys", async () => {
    const { onClose, segment } = renderSegment();
    segment.focus();
    await userEvent.keyboard("a");
    expect(onClose).not.toHaveBeenCalled();
  });
});
