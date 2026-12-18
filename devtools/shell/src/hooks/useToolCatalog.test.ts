import { renderHook } from "@testing-library/react";
import { Category } from "@devtools/registry";
import { useToolCatalog } from "./useToolCatalog";
import { mockDevToolsConfig } from "../../jest/test-utils";

jest.mock("@devtools/registry", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const actual = jest.requireActual("@devtools/registry");
  return {
    ...actual,
    tools: {
      "native-tool": {
        label: "Native Tool",
        category: actual.Category.DEBUGGING,
        platform: "native",
        loader: () => Promise.resolve({ default: () => null }),
      },
      "web-tool": {
        label: "Web Tool",
        category: actual.Category.CONFIGURATION,
        platform: "web",
        loader: () => Promise.resolve({ default: () => null }),
      },
      "shared-tool": {
        label: "Shared Tool",
        category: actual.Category.DEBUGGING,
        loader: () => Promise.resolve({ default: () => null }),
      },
      "feature-flags": {
        label: "Feature Flags",
        category: actual.Category.CONFIGURATION,
        loader: () => Promise.resolve({ default: () => null }),
      },
    },
  };
});

const config = mockDevToolsConfig([
  { id: "native-tool", config: {} },
  { id: "web-tool", config: {} },
  { id: "shared-tool", config: {} },
  { id: "feature-flags", config: {} },
]);

const renderCatalog = (platform: "web" | "native" = "native") =>
  renderHook(() => useToolCatalog(config, platform)).result.current;

const idsOf = (categories: ReturnType<typeof renderCatalog>["categories"]) =>
  categories.flatMap(({ tools }) => tools.map(tool => tool.id));

describe("useToolCatalog", () => {
  describe("lookup", () => {
    it("resolves each configured id to its registry entry, in config order", () => {
      const { tools } = renderCatalog();
      expect(tools.map(tool => [tool.id, tool.label])).toEqual([
        ["native-tool", "Native Tool"],
        ["shared-tool", "Shared Tool"],
        ["feature-flags", "Feature Flags"],
      ]);
    });

    it("attaches the lazily loaded component to each resolved tool", () => {
      const { tools } = renderCatalog();
      expect(tools.every(tool => tool.component != null)).toBe(true);
    });

    it("finds a catalog tool by id", () => {
      const { findTool } = renderCatalog();
      expect(findTool("shared-tool")?.label).toBe("Shared Tool");
    });

    it("finds no tool for an id outside the platform catalog", () => {
      const { findTool } = renderCatalog("native");
      expect(findTool("web-tool")).toBeUndefined();
    });

    it("throws for an unknown tool id", () => {
      const spy = jest.spyOn(console, "error").mockImplementation(() => {});
      const unknown = mockDevToolsConfig([{ id: "does-not-exist", config: {} }]);
      expect(() => renderHook(() => useToolCatalog(unknown, "native"))).toThrow(
        'Unknown devtools tool id: "does-not-exist"',
      );
      spy.mockRestore();
    });
  });

  describe("platform filter", () => {
    it("drops native-only tools on web", () => {
      expect(renderCatalog("web").tools.map(tool => tool.id)).toEqual([
        "web-tool",
        "shared-tool",
        "feature-flags",
      ]);
    });

    it("drops web-only tools on native", () => {
      expect(renderCatalog("native").tools.map(tool => tool.id)).not.toContain("web-tool");
    });
  });

  describe("grouping", () => {
    it("orders the categories as the registry declares them, not as the config lists them", () => {
      const { categories } = renderCatalog("web");
      expect(categories.map(({ category }) => category)).toEqual([
        Category.CONFIGURATION,
        Category.DEBUGGING,
      ]);
    });

    it("keeps the config order of the tools inside a category", () => {
      const { categories } = renderCatalog("web");
      expect(categories[0].tools.map(tool => tool.id)).toEqual(["web-tool", "feature-flags"]);
    });

    it("leaves out the categories that have no tool on the platform", () => {
      const { categories } = renderHook(() =>
        useToolCatalog(mockDevToolsConfig([{ id: "web-tool", config: {} }]), "native"),
      ).result.current;
      expect(categories).toEqual([]);
    });
  });

  describe("search", () => {
    it("returns every category for an empty query", () => {
      const { categories, search } = renderCatalog();
      expect(search("  ")).toBe(categories);
    });

    it("keeps only the matching tools and their categories", () => {
      const { search } = renderCatalog("web");
      expect(idsOf(search("feature flags"))).toEqual(["feature-flags"]);
      expect(search("feature flags").map(({ category }) => category)).toEqual([
        Category.CONFIGURATION,
      ]);
    });

    it("never matches a tool that is outside the platform catalog", () => {
      const { search } = renderCatalog("native");
      expect(search("web tool")).toEqual([]);
    });
  });
});
