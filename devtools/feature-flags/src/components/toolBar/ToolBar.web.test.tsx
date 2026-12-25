import { render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import { ToolBar } from "./ToolBar";
import type { ToolBarInput, ToolBarFilters, ToolBarSort, ToolBarActions } from "./types";

interface PropsOverrides {
  filters?: Partial<ToolBarFilters>;
  sort?: Partial<ToolBarSort>;
  actions?: Partial<ToolBarActions>;
}

const makeProps = (overrides: PropsOverrides = {}): ToolBarInput => ({
  filters: {
    search: "",
    setSearch: jest.fn(),
    filter: "all",
    setFilter: jest.fn(),
    counts: { all: 4, enabled: 3, disabled: 2, overridden: 1 },
    ...overrides.filters,
  },
  sort: {
    category: "name",
    direction: "asc",
    setSort: jest.fn(),
    ...overrides.sort,
  },
  actions: {
    clearAllOverrides: jest.fn(),
    exportOverrides: jest.fn(),
    importOverrides: jest.fn(),
    ...overrides.actions,
  },
});

describe("ToolBar", () => {
  it("renders the search input", () => {
    render(<ToolBar {...makeProps()} />);
    expect(screen.getByPlaceholderText("Search flags...")).toBeInTheDocument();
  });

  it("forwards typed search text to setSearch", async () => {
    const setSearch = jest.fn();
    const user = userEvent.setup();
    render(<ToolBar {...makeProps({ filters: { setSearch } })} />);
    await user.type(screen.getByPlaceholderText("Search flags..."), "x");
    expect(setSearch).toHaveBeenCalledWith("x");
  });

  describe("filters", () => {
    it("labels the overridden filter with its long and short label", () => {
      render(<ToolBar {...makeProps()} />);
      expect(screen.getByText("Overridden")).toBeInTheDocument();
      expect(screen.getByText("Over")).toBeInTheDocument();
    });

    it("shows the count for each filter", () => {
      render(
        <ToolBar
          {...makeProps({
            filters: { counts: { all: 4, enabled: 3, disabled: 2, overridden: 1 } },
          })}
        />,
      );
      expect(screen.getByText("4")).toBeInTheDocument();
      expect(screen.getByText("3")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("1")).toBeInTheDocument();
    });

    it("selects a filter when its segmented button is clicked", async () => {
      const setFilter = jest.fn();
      const user = userEvent.setup();
      render(<ToolBar {...makeProps({ filters: { setFilter } })} />);
      await user.click(screen.getByText("Overridden"));
      expect(setFilter).toHaveBeenCalledWith("overridden");
    });
  });

  describe("sort", () => {
    it("labels an ascending name sort as Name (A→Z)", () => {
      render(<ToolBar {...makeProps({ sort: { category: "name", direction: "asc" } })} />);
      expect(screen.getByRole("button", { name: "Name (A→Z)" })).toBeInTheDocument();
    });

    it("labels a descending name sort as Name (Z→A)", () => {
      render(<ToolBar {...makeProps({ sort: { category: "name", direction: "desc" } })} />);
      expect(screen.getByRole("button", { name: "Name (Z→A)" })).toBeInTheDocument();
    });

    it("labels the overridden sort", () => {
      render(<ToolBar {...makeProps({ sort: { category: "overridden" } })} />);
      expect(screen.getByRole("button", { name: "Overridden first" })).toBeInTheDocument();
    });

    it("labels the enabled sort", () => {
      render(<ToolBar {...makeProps({ sort: { category: "enabled" } })} />);
      expect(screen.getByRole("button", { name: "Enabled first" })).toBeInTheDocument();
    });

    it("opens the sort menu with all sort options", async () => {
      const user = userEvent.setup();
      render(<ToolBar {...makeProps()} />);
      await user.click(screen.getByRole("button", { name: "Name (A→Z)" }));
      expect(await screen.findByText("Sort by")).toBeInTheDocument();
      expect(screen.getByRole("menuitemradio", { name: "Name (A→Z)" })).toHaveAttribute(
        "aria-checked",
        "true",
      );
      expect(screen.getByRole("menuitemradio", { name: "Name (Z→A)" })).toBeInTheDocument();
      expect(screen.getByRole("menuitemradio", { name: "Overridden first" })).toBeInTheDocument();
      expect(screen.getByRole("menuitemradio", { name: "Overridden last" })).toBeInTheDocument();
      expect(screen.getByRole("menuitemradio", { name: "Enabled first" })).toBeInTheDocument();
      expect(screen.getByRole("menuitemradio", { name: "Disabled first" })).toBeInTheDocument();
    });

    it("calls setSort and closes the menu when a sort option is selected", async () => {
      const setSort = jest.fn();
      const user = userEvent.setup();
      render(<ToolBar {...makeProps({ sort: { setSort } })} />);
      await user.click(screen.getByRole("button", { name: "Name (A→Z)" }));
      await user.click(await screen.findByRole("menuitemradio", { name: "Overridden last" }));
      expect(setSort).toHaveBeenCalledWith("overridden", "desc");
      expect(
        screen.queryByRole("menuitemradio", { name: "Overridden last" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("actions menu", () => {
    it("exports overrides", async () => {
      const exportOverrides = jest.fn();
      const user = userEvent.setup();
      render(<ToolBar {...makeProps({ actions: { exportOverrides } })} />);
      await user.click(screen.getByRole("button", { name: "Actions" }));
      await user.click(await screen.findByText("Export flags"));
      expect(exportOverrides).toHaveBeenCalledTimes(1);
    });

    it("imports overrides", async () => {
      const importOverrides = jest.fn();
      const user = userEvent.setup();
      render(<ToolBar {...makeProps({ actions: { importOverrides } })} />);
      await user.click(screen.getByRole("button", { name: "Actions" }));
      await user.click(await screen.findByText("Import flags"));
      expect(importOverrides).toHaveBeenCalledTimes(1);
    });

    it("resets all overrides", async () => {
      const clearAllOverrides = jest.fn();
      const user = userEvent.setup();
      render(<ToolBar {...makeProps({ actions: { clearAllOverrides } })} />);
      await user.click(screen.getByRole("button", { name: "Actions" }));
      await user.click(await screen.findByText("Reset all overrides"));
      expect(clearAllOverrides).toHaveBeenCalledTimes(1);
    });
  });
});
