import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nWrapper } from "../../testing/i18nWrapper";
import { CustomLockScreenTool } from "./CustomLockScreenTool";

it("launches the flow for the device shown in the graphical preview", async () => {
  const user = userEvent.setup();
  const launch = jest.fn();
  render(
    <CustomLockScreenTool
      launch={launch}
      renderAssets={model => <span>Preview for {model}</span>}
    />,
    { wrapper: I18nWrapper },
  );
  expect(screen.getByLabelText("Device")).toHaveTextContent("Ledger Stax");
  for (const [label, model] of [
    ["Ledger Stax", "stax"],
    ["Ledger Flex", "europa"],
    ["Ledger Nano Gen5", "apex"],
  ]) {
    await user.click(screen.getByRole("option", { name: label }));
    expect(screen.getByText(`Preview for ${model}`)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Test lock screen" }));
    expect(launch).toHaveBeenLastCalledWith(model);
  }
});
