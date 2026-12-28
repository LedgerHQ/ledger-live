import { render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import { FlagListSummary, type FlagListSummaryProps } from "./FlagListSummary";

const baseProps: FlagListSummaryProps = {
  overrideCount: 0,
  numberOfFlags: 10,
  numberOfFilteredFlags: 3,
  hasActiveFilters: false,
  isOverriddenFilterActive: false,
  onToggleOverriddenFilter: jest.fn(),
  onClearFilters: jest.fn(),
  onResetAll: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("FlagListSummary", () => {
  it("renders the filtered/total count", () => {
    render(<FlagListSummary {...baseProps} />);
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText(/of 10 flags/)).toBeInTheDocument();
  });

  it("does not render the override tag or reset button when overrideCount is 0", () => {
    render(<FlagListSummary {...baseProps} />);
    expect(screen.queryByText(/overridden/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reset all" })).not.toBeInTheDocument();
  });

  it("renders the interactive override tag and reset button when overrideCount is greater than 0", async () => {
    const user = userEvent.setup();
    render(<FlagListSummary {...baseProps} overrideCount={5} />);

    const overrideButton = screen.getByRole("button", { name: "5 overridden" });
    expect(overrideButton).toHaveAttribute("aria-pressed", "false");
    await user.click(overrideButton);
    expect(baseProps.onToggleOverriddenFilter).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Reset all" }));
    expect(baseProps.onResetAll).toHaveBeenCalledTimes(1);
  });

  it("renders Clear filters button only when filters are active", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<FlagListSummary {...baseProps} hasActiveFilters={false} />);
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();

    rerender(<FlagListSummary {...baseProps} hasActiveFilters />);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(baseProps.onClearFilters).toHaveBeenCalledTimes(1);
  });
});
