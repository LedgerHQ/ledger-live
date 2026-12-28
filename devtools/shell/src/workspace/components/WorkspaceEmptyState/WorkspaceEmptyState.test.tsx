import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { WorkspaceEmptyState } from "./WorkspaceEmptyState";

describe("WorkspaceEmptyState", () => {
  afterEach(() => jest.restoreAllMocks());

  it("says no tool is open", () => {
    render(<WorkspaceEmptyState onSearch={jest.fn()} />);
    expect(screen.getByRole("heading", { name: "No tool open" })).toBeVisible();
  });

  it("hints at the sidebar and the search shortcut", () => {
    jest.spyOn(window.navigator, "platform", "get").mockReturnValue("MacIntel");
    render(<WorkspaceEmptyState onSearch={jest.fn()} />);
    expect(screen.getByText(/sidebar/)).toHaveTextContent("⌘K");
  });

  it("calls onSearch when Search tools is clicked", async () => {
    const onSearch = jest.fn();
    render(<WorkspaceEmptyState onSearch={onSearch} />);
    await userEvent.click(screen.getByRole("button", { name: "Search tools" }));
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
});
