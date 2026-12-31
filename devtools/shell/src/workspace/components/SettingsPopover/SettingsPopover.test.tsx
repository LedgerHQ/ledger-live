import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@support/jest/devtools/web";
import { SettingsPopover } from "./SettingsPopover";

const renderPopover = () => render(<SettingsPopover settings={<p>Host settings</p>} />);
const trigger = () => screen.getByRole("button", { name: "Settings" });

describe("SettingsPopover", () => {
  it("keeps the content hidden until the button is clicked", () => {
    renderPopover();
    expect(screen.queryByText("Host settings")).not.toBeInTheDocument();
  });

  it("shows the settings slot when the button is clicked", async () => {
    renderPopover();
    await userEvent.click(trigger());
    expect(await screen.findByText("Host settings")).toBeVisible();
  });

  it("closes when the button is clicked again", async () => {
    renderPopover();
    await userEvent.click(trigger());
    await screen.findByText("Host settings");
    await userEvent.click(trigger());
    await waitFor(() => expect(screen.queryByText("Host settings")).not.toBeInTheDocument());
  });

  it("closes on Escape and returns the focus to the button", async () => {
    renderPopover();
    await userEvent.click(trigger());
    await screen.findByText("Host settings");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("Host settings")).not.toBeInTheDocument());
    expect(trigger()).toHaveFocus();
  });

  it("closes on a click outside", async () => {
    render(
      <>
        <button type="button">Outside</button>
        <SettingsPopover settings={<p>Host settings</p>} />
      </>,
    );
    await userEvent.click(trigger());
    await screen.findByText("Host settings");
    await userEvent.click(screen.getByRole("button", { name: "Outside" }));
    await waitFor(() => expect(screen.queryByText("Host settings")).not.toBeInTheDocument());
  });
});
