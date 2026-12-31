import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@support/jest/devtools/web";
import { StatusPopover } from "./StatusPopover";

const renderPopover = () =>
  render(
    <StatusPopover statusTrigger={<span>Connected</span>} status={<span>lld · Desktop</span>} />,
  );
const trigger = () => screen.getByRole("button", { name: "Status" });

describe("StatusPopover", () => {
  it("shows the host trigger in the button", () => {
    renderPopover();
    expect(trigger()).toHaveTextContent("Connected");
  });

  it("keeps the details hidden until the button is clicked", () => {
    renderPopover();
    expect(screen.queryByText("lld · Desktop")).not.toBeInTheDocument();
  });

  it("shows the status details when clicked", async () => {
    renderPopover();
    await userEvent.click(trigger());
    expect(await screen.findByText("lld · Desktop")).toBeVisible();
  });

  it("is a plain indicator, not a button, without details", () => {
    render(<StatusPopover statusTrigger={<span>Connected</span>} />);
    expect(screen.queryByRole("button", { name: "Status" })).not.toBeInTheDocument();
    expect(screen.getByTestId("status-indicator")).toHaveTextContent("Connected");
  });

  it("closes on Escape and returns the focus to the button", async () => {
    renderPopover();
    await userEvent.click(trigger());
    await screen.findByText("lld · Desktop");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("lld · Desktop")).not.toBeInTheDocument());
    expect(trigger()).toHaveFocus();
  });
});
