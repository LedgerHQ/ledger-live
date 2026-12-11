import { render, screen } from "@support/jest/devtools/web";
import { makeTool } from "jest/fixtures";
import { Category } from "@devtools/registry";
import { ToolHeader } from "./ToolHeader";

const tool = makeTool({
  id: "feature-flags",
  label: "Feature flags",
  desc: "Toggle feature flags at runtime.",
  kind: "shared",
  category: Category.CONFIGURATION,
});

describe("ToolHeader", () => {
  it("heads the page with the tool label, description and kind", () => {
    render(<ToolHeader tool={tool} onBack={jest.fn()} backLabel="Back to the tools" />);
    expect(screen.getByRole("heading", { level: 1, name: "Feature flags" })).toBeInTheDocument();
    expect(screen.getByText("Toggle feature flags at runtime.")).toBeInTheDocument();
    expect(screen.getByText("shared")).toBeInTheDocument();
  });
});
