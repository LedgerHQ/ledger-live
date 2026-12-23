import { act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@support/jest/devtools/web";
import { Category, ToolKind, type ToolId } from "@devtools/registry";
import { makeTool } from "jest/fixtures";
import { filterToolsByQuery, groupToolsByCategory } from "../../../utils";
import { STORAGE_KEY, readDevToolsState, serialize } from "../../../utils/devToolsStorageUtils";
import { recentToolIdsStore } from "../../../utils/storedToolIds";
import { KEYBINDINGS, formatKeybinding } from "../../keybindings";
import { ToolSearch } from "./ToolSearch";

const tools = [
  makeTool({
    id: "feature-flags",
    label: "Feature flags",
    category: Category.CONFIGURATION,
    kind: ToolKind.SHARED,
  }),
  makeTool({ id: "env", label: "Environment variables", category: Category.CONFIGURATION }),
  makeTool({
    id: "cloud-sync",
    label: "Ledger Sync",
    category: Category.FEATURES_AND_FLOWS,
    kind: ToolKind.FEATURE,
  }),
];

const categories = groupToolsByCategory(tools);

const catalog = {
  tools,
  findTool: (id: ToolId) => tools.find(tool => tool.id === id),
  search: (query: string) => filterToolsByQuery(categories, query),
};

function renderSearch({
  open = true,
  catalog: dialogCatalog = catalog,
}: { open?: boolean; catalog?: typeof catalog } = {}) {
  const onOpenChange = jest.fn();
  const onOpen = jest.fn();
  const onOpenInSplit = jest.fn();
  const element = (isOpen: boolean) => (
    <ToolSearch
      variant="large"
      open={isOpen}
      onOpenChange={onOpenChange}
      catalog={dialogCatalog}
      onOpen={onOpen}
      onOpenInSplit={onOpenInSplit}
    />
  );
  const view = render(element(open));
  const setOpen = (isOpen: boolean) => view.rerender(element(isOpen));
  return { ...view, setOpen, onOpenChange, onOpen, onOpenInSplit };
}

const searchField = () => screen.getByRole("combobox", { name: "Search tools" });

const resultIds = () =>
  screen
    .queryAllByTestId(/^tool-search-result-/)
    .map(row => row.dataset.testid?.replace("tool-search-result-", ""));

const storeRecent = (recentToolIds: ToolId[]) =>
  localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds }));

const onPlatform = (platform: string) =>
  jest.spyOn(window.navigator, "platform", "get").mockReturnValue(platform);

beforeEach(() => {
  localStorage.clear();
  onPlatform("MacIntel");
});

afterEach(() => jest.restoreAllMocks());

describe("ToolSearch", () => {
  it("shows only the search field while closed", () => {
    renderSearch({ open: false });
    expect(searchField()).toBeInTheDocument();
    expect(screen.queryByTestId("tool-search-popover")).not.toBeInTheDocument();
  });

  it("shows the search shortcut in the field", () => {
    renderSearch({ open: false });
    expect(screen.getByText("⌘K")).toBeVisible();
  });

  it("hides the shortcut once there is a query, leaving room for the clear button", async () => {
    renderSearch();
    await userEvent.type(searchField(), "e");
    expect(screen.queryByText("⌘K")).not.toBeInTheDocument();
  });

  it("asks to open when the field is clicked", async () => {
    const { onOpenChange } = renderSearch({ open: false });
    await userEvent.click(searchField());
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("opens and focuses the field on ⌘K", async () => {
    const { onOpenChange } = renderSearch({ open: false });
    await userEvent.keyboard("{Meta>}k{/Meta}");
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(searchField()).toHaveFocus();
  });

  it("opens on Ctrl+K and says so in the field outside Apple platforms", async () => {
    onPlatform("Win32");
    const { onOpenChange } = renderSearch({ open: false });
    expect(screen.getByText("Ctrl K")).toBeVisible();
    await userEvent.keyboard("{Control>}k{/Control}");
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("opens without moving the selection on ArrowDown while closed", async () => {
    const user = userEvent.setup();
    const { onOpenChange, onOpen } = renderSearch({ open: false });
    await user.type(searchField(), "configuration");
    onOpenChange.mockClear();
    await user.keyboard("{ArrowDown}");
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("points the field at the selected result", async () => {
    const user = userEvent.setup();
    renderSearch();
    await user.type(searchField(), "configuration{ArrowDown}");
    const selected = screen.getByRole("option", { selected: true });
    expect(selected).toHaveAttribute("data-testid", "tool-search-result-env");
    expect(searchField()).toHaveAttribute("aria-activedescendant", selected.id);
  });

  it("asks to open when typing", async () => {
    const { onOpenChange } = renderSearch({ open: false });
    await userEvent.type(searchField(), "e");
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("counts the tools in the search field", () => {
    renderSearch();
    expect(searchField()).toHaveAttribute("placeholder", "Search 3 tools");
  });

  it("counts a single tool in the singular", () => {
    const [featureFlags] = tools;
    renderSearch({ catalog: { ...catalog, tools: [featureFlags] } });
    expect(searchField()).toHaveAttribute("placeholder", "Search 1 tool");
  });

  describe("with an empty query", () => {
    it("lists the recent tools, most recent first", () => {
      storeRecent(["cloud-sync", "env"]);
      renderSearch();
      expect(screen.getByRole("heading", { name: "Recent" })).toBeInTheDocument();
      expect(resultIds()).toEqual(["cloud-sync", "env"]);
    });

    it("follows a tool opened elsewhere in the workspace while it is open", () => {
      storeRecent(["env"]);
      renderSearch();
      act(() => recentToolIdsStore.change(ids => ["feature-flags", ...ids]));
      expect(resultIds()).toEqual(["feature-flags", "env"]);
    });

    it("leaves out a recent tool that is not in the catalog", () => {
      storeRecent(["trustchain", "env"]);
      renderSearch();
      expect(resultIds()).toEqual(["env"]);
    });

    it("says where the recent tools come from when none was opened", () => {
      renderSearch();
      expect(resultIds()).toEqual([]);
      expect(screen.getByText("The tools you open show up here.")).toBeInTheDocument();
    });
  });

  describe("search", () => {
    it("filters the tools as you type", async () => {
      const user = userEvent.setup();
      renderSearch();
      await user.type(searchField(), "ledger");
      expect(resultIds()).toEqual(["cloud-sync"]);
      expect(screen.queryByRole("heading", { name: "Recent" })).not.toBeInTheDocument();
    });

    it("matches the category, and the id when the label says something else", async () => {
      const user = userEvent.setup();
      renderSearch();
      await user.type(searchField(), "configuration");
      expect(resultIds()).toEqual(["feature-flags", "env"]);
      await user.clear(searchField());
      await user.type(searchField(), "cloud");
      expect(resultIds()).toEqual(["cloud-sync"]);
    });

    it("shows each result's category and kind", async () => {
      const user = userEvent.setup();
      renderSearch();
      await user.type(searchField(), "feature flags");
      const row = screen.getByTestId("tool-search-result-feature-flags");
      expect(within(row).getByText("Feature flags")).toBeInTheDocument();
      expect(within(row).getByText(Category.CONFIGURATION)).toBeInTheDocument();
      expect(within(row).getByText(ToolKind.SHARED)).toBeInTheDocument();
    });

    it("says so when nothing matches", async () => {
      const user = userEvent.setup();
      renderSearch();
      await user.type(searchField(), "zzz");
      expect(resultIds()).toEqual([]);
      expect(screen.getByText('No tool matches "zzz"')).toBeInTheDocument();
    });
  });

  describe("opening a tool", () => {
    it("opens it on click and closes", async () => {
      const user = userEvent.setup();
      const { onOpen, onOpenInSplit, onOpenChange } = renderSearch();
      await user.type(searchField(), "ledger");
      await user.click(screen.getByText("Ledger Sync"));
      expect(onOpen).toHaveBeenCalledWith("cloud-sync");
      expect(onOpenInSplit).not.toHaveBeenCalled();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("leaves recording the recent tools to the workspace that opens it", async () => {
      const user = userEvent.setup();
      storeRecent(["env"]);
      renderSearch();
      await user.type(searchField(), "ledger");
      await user.click(screen.getByText("Ledger Sync"));
      expect(readDevToolsState().recentToolIds).toEqual(["env"]);
    });

    it("opens it in split on shift-click", async () => {
      const user = userEvent.setup();
      storeRecent(["env"]);
      const { onOpen, onOpenInSplit, onOpenChange } = renderSearch();
      await user.keyboard("{Shift>}");
      await user.click(screen.getByText("Environment variables"));
      await user.keyboard("{/Shift}");
      expect(onOpenInSplit).toHaveBeenCalledWith("env");
      expect(onOpen).not.toHaveBeenCalled();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("shows the keys to navigate the results, open one, and open it in split", () => {
    renderSearch();
    expect(screen.getByText("↑↓")).toBeInTheDocument();
    expect(screen.getByText("Navigate")).toBeInTheDocument();
    expect(screen.getByText(formatKeybinding(KEYBINDINGS.openSelectedResult))).toBeInTheDocument();
    expect(
      screen.getByText(formatKeybinding(KEYBINDINGS.openSelectedResultInSplit)),
    ).toBeInTheDocument();
    expect(screen.getByText("Open in split")).toBeInTheDocument();
  });

  it("starts each opening on an empty query", async () => {
    const user = userEvent.setup();
    const { setOpen } = renderSearch();
    await user.type(searchField(), "cloud");
    setOpen(false);
    setOpen(true);
    expect(searchField()).toHaveValue("");
  });

  describe("keyboard", () => {
    it("opens the first result with Enter", async () => {
      const user = userEvent.setup();
      const { onOpen } = renderSearch();
      await user.type(searchField(), "configuration{Enter}");
      expect(onOpen).toHaveBeenCalledWith("feature-flags");
    });

    it("moves the selection with the arrows and wraps around", async () => {
      const user = userEvent.setup();
      const { onOpen } = renderSearch();
      await user.type(searchField(), "configuration{ArrowDown}{Enter}");
      expect(onOpen).toHaveBeenCalledWith("env");
    });

    it("goes back to the last result with ArrowUp from the first", async () => {
      const user = userEvent.setup();
      const { onOpen } = renderSearch();
      await user.type(searchField(), "configuration{ArrowUp}{Enter}");
      expect(onOpen).toHaveBeenCalledWith("env");
    });

    it("opens in split with Shift+Enter", async () => {
      const user = userEvent.setup();
      const { onOpenInSplit, onOpen } = renderSearch();
      await user.type(searchField(), "cloud{Shift>}{Enter}{/Shift}");
      expect(onOpenInSplit).toHaveBeenCalledWith("cloud-sync");
      expect(onOpen).not.toHaveBeenCalled();
    });

    it("starts again on the first result when the query changes", async () => {
      const user = userEvent.setup();
      const { onOpen } = renderSearch();
      await user.type(searchField(), "configuration{ArrowDown}");
      await user.clear(searchField());
      await user.type(searchField(), "configuration{Enter}");
      expect(onOpen).toHaveBeenCalledWith("feature-flags");
    });

    it("does nothing on Enter without results", async () => {
      const user = userEvent.setup();
      const { onOpen } = renderSearch();
      await user.type(searchField(), "zzz{Enter}");
      expect(onOpen).not.toHaveBeenCalled();
    });
  });

  it("shows at most five recent tools", () => {
    const many = Array.from({ length: 7 }, (_, index) =>
      makeTool({
        id: `tool-${index}` as ToolId,
        label: `Tool ${index}`,
        category: Category.CONFIGURATION,
      }),
    );
    storeRecent(many.map(tool => tool.id));
    renderSearch({
      catalog: {
        ...catalog,
        tools: many,
        findTool: (id: ToolId) => many.find(tool => tool.id === id),
      },
    });
    expect(resultIds()).toHaveLength(5);
  });

  it("starts again on the first result after closing and reopening", async () => {
    const user = userEvent.setup();
    const { setOpen, onOpen } = renderSearch();
    await user.type(searchField(), "configuration{ArrowDown}");
    setOpen(false);
    setOpen(true);
    await user.type(searchField(), "configuration{Enter}");
    expect(onOpen).toHaveBeenCalledWith("feature-flags");
  });

  it("focuses the field whenever the search opens", () => {
    const { setOpen } = renderSearch({ open: false });
    expect(searchField()).not.toHaveFocus();
    setOpen(true);
    expect(searchField()).toHaveFocus();
  });

  it("opens on ArrowDown even when there is nothing to list", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderSearch({ open: false });
    searchField().focus();
    await user.keyboard("{ArrowDown}");
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("keeps the listbox the field controls when nothing matches", async () => {
    const user = userEvent.setup();
    renderSearch();
    await user.type(searchField(), "zzz");
    const listbox = screen.getByRole("listbox");
    expect(searchField()).toHaveAttribute("aria-controls", listbox.id);
    expect(screen.getByRole("status")).toHaveTextContent('No tool matches "zzz"');
  });

  it("keeps the field above the overlay", () => {
    renderSearch();
    expect(searchField().closest("[data-slot=popover-trigger]")?.className).toContain("z-menu");
  });

  it("stays open when the clear button is pressed", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderSearch();
    await user.type(searchField(), "e");
    onOpenChange.mockClear();
    await user.click(screen.getByRole("button", { name: /clear/i }));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("asks to close on Escape", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderSearch();
    await user.click(searchField());
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
