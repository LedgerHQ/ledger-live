import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@support/jest/devtools/web";
import { StatusPopover } from "./StatusPopover";

const renderPopover = (openToolCount = 2) =>
  render(
    <StatusPopover
      statusTrigger={<span>Connected</span>}
      status={<span>lld · Desktop</span>}
      openToolCount={openToolCount}
    />,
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

  it("shows the status slot and the open tool count when clicked", async () => {
    renderPopover();
    await userEvent.click(trigger());
    expect(await screen.findByText("lld · Desktop")).toBeVisible();
    expect(screen.getByTestId("status-popover-count")).toHaveTextContent("2 tools open");
  });

  it("uses the singular for one open tool", async () => {
    renderPopover(1);
    await userEvent.click(trigger());
    expect(await screen.findByTestId("status-popover-count")).toHaveTextContent("1 tool open");
  });

  it("renders only the count without a status slot", async () => {
    render(<StatusPopover statusTrigger={<span>Connected</span>} openToolCount={0} />);
    await userEvent.click(trigger());
    expect(await screen.findByTestId("status-popover-count")).toHaveTextContent("0 tools open");
    expect(screen.queryByTestId("status-popover-slot")).not.toBeInTheDocument();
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
