import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { DeviceOnboardingCloseBar } from "./CloseBar";

describe("DeviceOnboardingCloseBar", () => {
  it("should close from the button", async () => {
    const onPress = jest.fn();
    render(<DeviceOnboardingCloseBar label="Close" testID="close" onPress={onPress} />);

    await userEvent.setup().press(screen.getByTestId("close"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("should show no button when the screen cannot be left", () => {
    render(<DeviceOnboardingCloseBar label="Close" testID="close" />);

    expect(screen.queryByTestId("close")).toBeNull();
  });
});
