import React from "react";
import { Text } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { LottieToolScreen } from "./LottieToolScreen";

jest.mock("~/components/Animation", () => ({
  __esModule: true,
  default: ({ source }: { source: unknown }) => (
    <Text>{`animation ${JSON.stringify(source)}`}</Text>
  ),
}));
jest.mock("~/helpers/getDeviceAnimation", () => ({
  getAnimationKeysForDeviceModelId: (modelId: string) =>
    modelId === "nanoS" ? ["plugAndPinCode", "quitApp"] : ["quitApp", "openApp"],
  getDeviceAnimation: ({ modelId, key, theme }: { modelId: string; key: string; theme: string }) =>
    `${modelId}-${key}-${theme}`,
}));
jest.mock("../../../../../../screens/Onboarding/shared/infoPagesData", () => ({
  getAnimationKeysForDeviceModelId: () => ["welcome"],
  getOnboardingDeviceAnimation: ({ key, theme }: { key: string; theme: string }) =>
    `onboarding-${key}-${theme}`,
}));

describe("LottieToolScreen", () => {
  it("previews the first animation of the first device in light and dark", () => {
    render(<LottieToolScreen />);

    expect(screen.getByText("Showing 'plugAndPinCode'")).toBeOnTheScreen();
    expect(screen.getByText('animation "nanoS-plugAndPinCode-light"')).toBeOnTheScreen();
    expect(screen.getByText('animation "nanoS-plugAndPinCode-dark"')).toBeOnTheScreen();
  });

  it("steps through the animations, onboarding ones included", async () => {
    const { user } = render(<LottieToolScreen />);
    expect(screen.getByLabelText("Previous animation")).toBeDisabled();

    await user.press(screen.getByLabelText("Next animation"));
    await user.press(screen.getByLabelText("Next animation"));

    expect(screen.getByText("Showing 'welcome'")).toBeOnTheScreen();
    expect(screen.getByText('animation "onboarding-welcome-light"')).toBeOnTheScreen();
    expect(screen.getByLabelText("Next animation")).toBeDisabled();
  });
});
