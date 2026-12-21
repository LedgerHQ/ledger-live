import { act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@support/jest/devtools/web";
import { Category, ToolKind, type ToolId } from "@devtools/registry";
import { makeTool } from "jest/fixtures";
import { filterToolsByQuery, groupToolsByCategory } from "../../../utils";
import { STORAGE_KEY, readDevToolsState, serialize } from "../../../utils/devToolsStorageUtils";
import { recentToolIdsStore } from "../../../utils/storedToolIds";
import { ToolSearchDialog } from "./ToolSearchDialog";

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

function renderDialog({
  open = true,
  catalog: dialogCatalog = catalog,
}: { open?: boolean; catalog?: typeof catalog } = {}) {
  const onOpenChange = jest.fn();
  const onOpen = jest.fn();
  const onOpenInSplit = jest.fn();
  const element = (isOpen: boolean) => (
    <ToolSearchDialog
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

const searchField = () => screen.getByRole("textbox", { name: "Search tools" });

const resultIds = () =>
  screen
    .queryAllByTestId(/^tool-search-result-/)
    .map(row => row.dataset.testid?.replace("tool-search-result-", ""));

const storeRecent = (recentToolIds: ToolId[]) =>
  localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds }));

beforeEach(() => localStorage.clear());

describe("ToolSearchDialog", () => {
  it("renders nothing while closed", () => {
    renderDialog({ open: false });
    expect(screen.queryByTestId("tool-search-dialog")).not.toBeInTheDocument();
  });

  it("focuses the search field, which counts the tools", () => {
    renderDialog();
    expect(searchField()).toHaveFocus();
    expect(searchField()).toHaveAttribute("placeholder", "Search 3 tools");
  });

  it("counts a single tool in the singular", () => {
    const [featureFlags] = tools;
    renderDialog({ catalog: { ...catalog, tools: [featureFlags] } });
    expect(searchField()).toHaveAttribute("placeholder", "Search 1 tool");
  });

  describe("with an empty query", () => {
    it("lists the recent tools, most recent first", () => {
      storeRecent(["cloud-sync", "env"]);
      renderDialog();
      expect(screen.getByRole("heading", { name: "Recent" })).toBeInTheDocument();
      expect(resultIds()).toEqual(["cloud-sync", "env"]);
    });

    it("follows a tool opened elsewhere in the workspace while it is open", () => {
      storeRecent(["env"]);
      renderDialog();
      act(() => recentToolIdsStore.change(ids => ["feature-flags", ...ids]));
      expect(resultIds()).toEqual(["feature-flags", "env"]);
    });

    it("leaves out a recent tool that is not in the catalog", () => {
      storeRecent(["trustchain", "env"]);
      renderDialog();
      expect(resultIds()).toEqual(["env"]);
    });

    it("says where the recent tools come from when none was opened", () => {
      renderDialog();
      expect(resultIds()).toEqual([]);
      expect(screen.getByText("The tools you open show up here.")).toBeInTheDocument();
    });
  });

  describe("search", () => {
    it("filters the tools as you type", async () => {
      const user = userEvent.setup();
      renderDialog();
      await user.type(searchField(), "ledger");
      expect(resultIds()).toEqual(["cloud-sync"]);
      expect(screen.queryByRole("heading", { name: "Recent" })).not.toBeInTheDocument();
    });

    it("matches the category, and the id when the label says something else", async () => {
      const user = userEvent.setup();
      renderDialog();
      await user.type(searchField(), "configuration");
      expect(resultIds()).toEqual(["feature-flags", "env"]);
      await user.clear(searchField());
      await user.type(searchField(), "cloud");
      expect(resultIds()).toEqual(["cloud-sync"]);
    });

    it("shows each result's category and kind", async () => {
      const user = userEvent.setup();
      renderDialog();
      await user.type(searchField(), "feature flags");
      const row = screen.getByTestId("tool-search-result-feature-flags");
      expect(within(row).getByText("Feature flags")).toBeInTheDocument();
      expect(within(row).getByText(Category.CONFIGURATION)).toBeInTheDocument();
      expect(within(row).getByText(ToolKind.SHARED)).toBeInTheDocument();
    });

    it("says so when nothing matches", async () => {
      const user = userEvent.setup();
      renderDialog();
      await user.type(searchField(), "zzz");
      expect(resultIds()).toEqual([]);
      expect(screen.getByText('No tool matches "zzz"')).toBeInTheDocument();
    });
  });

  describe("opening a tool", () => {
    it("opens it on click and closes", async () => {
      const user = userEvent.setup();
      const { onOpen, onOpenInSplit, onOpenChange } = renderDialog();
      await user.type(searchField(), "ledger");
      await user.click(screen.getByText("Ledger Sync"));
      expect(onOpen).toHaveBeenCalledWith("cloud-sync");
      expect(onOpenInSplit).not.toHaveBeenCalled();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("leaves recording the recent tools to the workspace that opens it", async () => {
      const user = userEvent.setup();
      storeRecent(["env"]);
      renderDialog();
      await user.type(searchField(), "ledger");
      await user.click(screen.getByText("Ledger Sync"));
      expect(readDevToolsState().recentToolIds).toEqual(["env"]);
    });

    it("opens it in split on shift-click", async () => {
      const user = userEvent.setup();
      storeRecent(["env"]);
      const { onOpen, onOpenInSplit, onOpenChange } = renderDialog();
      await user.keyboard("{Shift>}");
      await user.click(screen.getByText("Environment variables"));
      await user.keyboard("{/Shift}");
      expect(onOpenInSplit).toHaveBeenCalledWith("env");
      expect(onOpen).not.toHaveBeenCalled();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("shows how to open a tool, and how to open it in split", () => {
    renderDialog();
    expect(screen.getByText("Click")).toBeInTheDocument();
    expect(screen.getByText("⇧ Click")).toBeInTheDocument();
    expect(screen.getByText("Open in split")).toBeInTheDocument();
  });

  it("starts each opening on an empty query", async () => {
    const user = userEvent.setup();
    const { setOpen } = renderDialog();
    await user.type(searchField(), "cloud");
    setOpen(false);
    setOpen(true);
    expect(searchField()).toHaveValue("");
  });

  it("asks to close on Escape", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
