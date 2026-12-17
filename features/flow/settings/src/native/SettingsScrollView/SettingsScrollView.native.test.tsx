import React from "react";
import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { SettingsScrollView } from "./SettingsScrollView";

const BOTTOM_INSET = 34;
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: BOTTOM_INSET, left: 0, right: 0 }),
}));

describe("SettingsScrollView", () => {
  it("pads the end of the content by the bottom safe area", () => {
    render(
      <SettingsScrollView testID="settings-scroll">
        <Text>Row</Text>
      </SettingsScrollView>,
    );

    expect(screen.getByText("Row")).toBeVisible();
    expect(screen.getByTestId("settings-scroll").props.contentContainerStyle).toEqual({
      paddingBottom: BOTTOM_INSET,
    });
  });

  it("does not bounce when the content fits the screen", () => {
    render(
      <SettingsScrollView testID="settings-scroll">
        <Text>Row</Text>
      </SettingsScrollView>,
    );

    expect(screen.getByTestId("settings-scroll")).toHaveProp("alwaysBounceVertical", false);
  });

  it("closes the keyboard when the content is dragged", () => {
    render(
      <SettingsScrollView testID="settings-scroll">
        <Text>Row</Text>
      </SettingsScrollView>,
    );

    expect(screen.getByTestId("settings-scroll")).toHaveProp("keyboardDismissMode", "on-drag");
  });

  it("keeps the focused input above the keyboard", () => {
    render(
      <SettingsScrollView testID="settings-scroll">
        <Text>Row</Text>
      </SettingsScrollView>,
    );

    expect(screen.getByTestId("settings-scroll")).toHaveProp(
      "automaticallyAdjustKeyboardInsets",
      true,
    );
  });
});
