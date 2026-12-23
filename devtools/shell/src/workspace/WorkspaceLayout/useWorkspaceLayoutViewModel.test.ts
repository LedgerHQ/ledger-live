import { Category, type ToolId } from "@devtools/registry";
import { makeTool } from "jest/fixtures";
import { navigationInCatalog } from "./useWorkspaceLayoutViewModel";

const catalog = new Map(
  ["env", "feature-flags"].map(id => [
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

  it("drops the tools the catalog does not hold", () => {
    expect(
      navigationInCatalog({ tabs: ["gone", "env"], active: "gone", split: "gone" }, findTool),
    ).toEqual({ tabs: ["env"], active: "env" });
  });
});
