import React from "react";
import { render, screen } from "@testing-library/react-native";
import { createFakeSettingsDebugPort, FAKE_USER_ID } from "./__tests__/fakeSettingsDebugPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { SettingsDebug } from "./SettingsDebug";

describe("SettingsDebug on mobile", () => {
  it("renders the section with the user id and the two toggles", () => {
    render(
      <I18nWrapper>
        <SettingsDebug port={createFakeSettingsDebugPort()} testID="settings-debug" />
      </I18nWrapper>,
    );

    expect(screen.getByTestId("settings-debug")).toBeTruthy();
    expect(screen.getByText("User ID")).toBeTruthy();
    expect(screen.getByText(FAKE_USER_ID)).toBeTruthy();
    expect(screen.getByText("Allow analytics console")).toBeTruthy();
    expect(screen.getByText("Display and allow opening analytics console.")).toBeTruthy();
    expect(screen.getByText("Theme toggle")).toBeTruthy();
    expect(screen.getByText("Display a floating overlay to quickly switch themes.")).toBeTruthy();
  });
});
