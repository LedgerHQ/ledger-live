import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { DeviceOnboardingCloseBar } from "./CloseBar";

describe("DeviceOnboardingCloseBar", () => {
  it("should close from the button", () => {
    const onPress = jest.fn();
    render(<DeviceOnboardingCloseBar label="Close" testID="close" onPress={onPress} />);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("should show no button when the screen cannot be left", () => {
    render(<DeviceOnboardingCloseBar label="Close" testID="close" />);

    expect(screen.queryByTestId("close")).toBeNull();
  });
});
