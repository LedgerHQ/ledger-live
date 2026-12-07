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
});
