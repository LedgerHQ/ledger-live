import { Category, type ToolId } from "@devtools/registry";
import { makeTool } from "jest/fixtures";
import { navigationInCatalog } from "./useWorkspaceLayoutViewModel";

const catalog = new Map(
  ["env", "feature-flags", "cloud-sync"].map(id => [
    id,
    makeTool({ id, label: id, category: Category.CONFIGURATION }),
  ]),
);
const findTool = (id: ToolId) => catalog.get(id);

describe("navigationInCatalog", () => {
  it("keeps a navigation whose tools are all in the catalog", () => {
    const navigation = { tabs: ["env", "feature-flags"], active: "env", split: "feature-flags" };
    expect(navigationInCatalog(navigation, findTool)).toEqual(navigation);
  });

  it("drops the tabs and the split tool missing from the catalog", () => {
    expect(
      navigationInCatalog({ tabs: ["env", "gone"], active: "env", split: "gone" }, findTool),
    ).toEqual({ tabs: ["env"], active: "env" });
  });

  it("hands the main pane to a remaining tab when the active tool is missing", () => {
    expect(
      navigationInCatalog({ tabs: ["gone", "env", "feature-flags"], active: "gone" }, findTool),
    ).toEqual({ tabs: ["env", "feature-flags"], active: "env" });
  });

  it("keeps the split tool in split when another tab takes the main pane", () => {
    expect(
      navigationInCatalog(
        { tabs: ["gone", "env", "feature-flags"], active: "gone", split: "env" },
        findTool,
      ),
    ).toEqual({ tabs: ["env", "feature-flags"], active: "feature-flags", split: "env" });
  });

  it("moves the split tool to the main pane when it is the only tab left", () => {
    expect(
      navigationInCatalog({ tabs: ["gone", "env"], active: "gone", split: "env" }, findTool),
    ).toEqual({ tabs: ["env"], active: "env" });
  });

  it("ignores an active or split id that is not one of the tabs", () => {
    expect(
      navigationInCatalog(
        { tabs: ["env"], active: "cloud-sync", split: "feature-flags" },
        findTool,
      ),
    ).toEqual({ tabs: ["env"], active: "env" });
  });
});
