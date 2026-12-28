import { Category, ToolKind } from "@devtools/registry";
import { filterToolsByQuery, groupToolsByCategory } from "../utils/toolsUtils";
import { makeTool } from "jest/fixtures";

const categories = [
  {
    category: Category.CONFIGURATION,
    tools: [
      makeTool({
        id: "feature-flags",
        label: "feature-flags",
        category: Category.CONFIGURATION,
        kind: ToolKind.SHARED,
      }),
      makeTool({
        id: "env-switcher",
        label: "Env Switcher",
        category: Category.CONFIGURATION,
        owner: "platform",
      }),
    ],
  },
  {
    category: Category.CONNECTIVITY,
    tools: [
      makeTool({
        id: "network-inspector",
        label: "Network Inspector",
        category: Category.CONNECTIVITY,
        owner: "wallet-api",
      }),
    ],
  },
];

describe("filterToolsByQuery", () => {
  it("returns all categories unchanged when query is empty", () => {
    expect(filterToolsByQuery(categories, "")).toBe(categories);
  });

  it("returns all categories unchanged when query is whitespace only", () => {
    expect(filterToolsByQuery(categories, "   ")).toBe(categories);
  });

  it("filters tools by label (case-insensitive)", () => {
    const result = filterToolsByQuery(categories, "feature");
    expect(result).toHaveLength(1);
    expect(result[0].tools.map(t => t.id)).toEqual(["feature-flags"]);
  });

  it("matches a hyphenated label with spaced words", () => {
    const result = filterToolsByQuery(categories, "feature flags");
    expect(result[0].tools.map(t => t.id)).toEqual(["feature-flags"]);
  });

  it("filters tools by kind", () => {
    const result = filterToolsByQuery(categories, "shared");
    expect(result[0].tools.map(t => t.id)).toEqual(["feature-flags"]);
  });

  it("filters tools by category", () => {
    const result = filterToolsByQuery(categories, "connectivity");
    expect(result.map(c => c.tools.map(t => t.id))).toEqual([["network-inspector"]]);
  });

  it("filters tools by id when the label says something else", () => {
    const ledgerSync = makeTool({
      id: "wallet-sync",
      label: "Ledger Sync",
      category: Category.CONFIGURATION,
    });
    const result = filterToolsByQuery(
      [{ category: Category.CONFIGURATION, tools: [ledgerSync] }],
      "wallet sync",
    );
    expect(result[0].tools.map(t => t.id)).toEqual(["wallet-sync"]);
  });

  it("keeps the category when at least one tool matches", () => {
    const result = filterToolsByQuery(categories, "env");
    expect(result[0].category).toBe(Category.CONFIGURATION);
    expect(result[0].tools).toHaveLength(1);
  });

  it("drops categories with no matching tools", () => {
    const result = filterToolsByQuery(categories, "feature");
    const categories_ = result.map(c => c.category);
    expect(categories_).not.toContain(Category.CONNECTIVITY);
  });

  it("returns empty array when nothing matches", () => {
    expect(filterToolsByQuery(categories, "zzznomatch")).toHaveLength(0);
  });

  it("matches across multiple categories", () => {
    const result = filterToolsByQuery(categories, "inspector");
    expect(result).toHaveLength(1);
    expect(result[0].category).toBe(Category.CONNECTIVITY);
  });
});

describe("groupToolsByCategory", () => {
  const debugTool = makeTool({ id: "logs", label: "Logs", category: Category.DEBUGGING });
  const flagsTool = makeTool({ id: "flags", label: "Flags", category: Category.CONFIGURATION });
  const envTool = makeTool({ id: "env", label: "Env", category: Category.CONFIGURATION });

  it("orders the categories as the registry declares them, not as the tools list them", () => {
    const groups = groupToolsByCategory([debugTool, flagsTool]);
    expect(groups.map(({ category }) => category)).toEqual([
      Category.CONFIGURATION,
      Category.DEBUGGING,
    ]);
  });

  it("keeps the order of the tools inside a category", () => {
    const groups = groupToolsByCategory([envTool, debugTool, flagsTool]);
    expect(groups[0].tools.map(tool => tool.id)).toEqual(["env", "flags"]);
  });

  it("leaves out the categories that have no tool", () => {
    const groups = groupToolsByCategory([debugTool]);
    expect(groups.map(({ category }) => category)).toEqual([Category.DEBUGGING]);
  });

  it("returns no category for no tool", () => {
    expect(groupToolsByCategory([])).toEqual([]);
  });
});
