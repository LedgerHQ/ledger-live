import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { SettingsHomeTitle } from "./SettingsHomeTitle";

function renderTitle() {
  const onUnlockDeveloperTools = jest.fn();
  render(
    <SettingsHomeTitle
      title="Settings"
      onUnlockDeveloperTools={onUnlockDeveloperTools}
      testID="settings-home-title"
    />,
  );
  return { onUnlockDeveloperTools, title: screen.getByTestId("settings-home-title") };
}

describe("SettingsHomeTitle", () => {
  it("shows the title", () => {
    renderTitle();

    expect(screen.getByText("Settings")).toBeVisible();
  });

  it("unlocks the developer tools on the fifth tap, and not before", async () => {
    const user = userEvent.setup();
    const { onUnlockDeveloperTools, title } = renderTitle();

    for (let tap = 0; tap < 4; tap++) await user.press(title);
    expect(onUnlockDeveloperTools).not.toHaveBeenCalled();

    await user.press(title);
    expect(onUnlockDeveloperTools).toHaveBeenCalledTimes(1);
  });

  it("does not unlock again on the taps after the fifth", async () => {
    const user = userEvent.setup();
    const { onUnlockDeveloperTools, title } = renderTitle();

    for (let tap = 0; tap < 7; tap++) await user.press(title);
    expect(onUnlockDeveloperTools).toHaveBeenCalledTimes(1);
  });
});
