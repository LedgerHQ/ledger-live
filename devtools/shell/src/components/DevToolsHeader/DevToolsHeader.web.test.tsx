import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { DevToolsHeader } from "./DevToolsHeader";

describe("DevToolsHeader", () => {
  it("renders the title", () => {
    render(<DevToolsHeader />);
    expect(screen.getByRole("heading", { name: "DevTools" })).toBeInTheDocument();
  });

  it("shows the back button only when the host can go back", async () => {
    const user = userEvent.setup();
    const onBack = jest.fn();
    const { rerender } = render(<DevToolsHeader />);
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();

    rerender(<DevToolsHeader onBack={onBack} />);
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
