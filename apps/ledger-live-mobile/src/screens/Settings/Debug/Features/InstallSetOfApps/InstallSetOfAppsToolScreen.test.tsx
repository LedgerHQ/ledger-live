import React from "react";
import { render, screen } from "@tests/test-renderer";
import { InstallSetOfAppsToolScreen } from "./InstallSetOfAppsToolScreen";

jest.mock("~/components/SelectDevice2", () => {
  const { Text } = jest.requireActual("react-native");
  return { __esModule: true, default: () => <Text>Select device</Text> };
});

describe("InstallSetOfAppsToolScreen", () => {
  it("toggles the app list source before a device is selected", async () => {
    const { user } = render(<InstallSetOfAppsToolScreen />);

    expect(screen.getByText("Select device")).toBeOnTheScreen();
    await user.press(screen.getByText("Use app list from feature flag"));

    expect(screen.getByText("Use known bad app list")).toBeOnTheScreen();
  });
});
