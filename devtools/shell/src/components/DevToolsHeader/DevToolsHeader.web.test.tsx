import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { DevToolsHeader, INTERNAL_TOOLS_WARNING } from "./DevToolsHeader";

describe("DevToolsHeader", () => {
  it("shows the internal tools warning in a tooltip of the info icon", async () => {
    const user = userEvent.setup();
    render(<DevToolsHeader toolCount={0} />);

    await user.hover(screen.getByRole("button", { name: INTERNAL_TOOLS_WARNING }));

    expect(await screen.findByRole("tooltip")).toHaveTextContent(INTERNAL_TOOLS_WARNING);
  });
});
