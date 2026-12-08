import { render, screen } from "@support/jest/devtools/web";
import { ToolKind } from "@devtools/registry";
import { KIND_TAG_APPEARANCE, ToolTags } from "./ToolTags";

describe("ToolTags", () => {
  it("colors each layer differently", () => {
    const layers = [ToolKind.FEATURE, ToolKind.ENTITY, ToolKind.SHARED, ToolKind.TOOL];
    const appearances = new Set(layers.map(kind => KIND_TAG_APPEARANCE[kind]));
    expect(appearances.size).toBe(layers.length);
  });

  it("shows the kind as a tag", () => {
    render(<ToolTags kind="feature" />);
    expect(screen.getByText("feature")).toBeInTheDocument();
  });
});
