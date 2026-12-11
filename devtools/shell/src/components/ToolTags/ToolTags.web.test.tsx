import { render, screen } from "@support/jest/devtools/web";
import { ToolKind } from "@devtools/registry";
import { KIND_TAG_APPEARANCE, ToolTags } from "./ToolTags";

describe("ToolTags", () => {
  it("tells the product, entity, API and infrastructure families apart", () => {
    const families = [ToolKind.FEATURE, ToolKind.ENTITY, ToolKind.API, ToolKind.SHARED];
    const appearances = new Set(families.map(kind => KIND_TAG_APPEARANCE[kind]));
    expect(appearances.size).toBe(families.length);
  });

  it("shows the kind as a tag", () => {
    render(<ToolTags kind="feature" />);
    expect(screen.getByText("feature")).toBeInTheDocument();
  });
});
