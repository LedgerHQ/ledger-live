import React from "react";
import { render, screen } from "@testing-library/react";
import { createFakeSettingsDebugPort, FAKE_USER_ID } from "./__tests__/fakeSettingsDebugPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { SettingsDebug } from "./SettingsDebug";

describe("SettingsDebug on desktop", () => {
  it("renders the section with the user id and the two toggles", () => {
    render(
      <I18nWrapper>
        <SettingsDebug port={createFakeSettingsDebugPort()} testID="settings-debug" />
      </I18nWrapper>,
    );

    expect(screen.getByTestId("settings-debug")).toBeInTheDocument();
    expect(screen.getByText("User ID")).toBeInTheDocument();
    expect(screen.getByText(FAKE_USER_ID)).toBeInTheDocument();
    expect(screen.getByText("Allow Analytics Console")).toBeInTheDocument();
    expect(screen.getByText("Display and allow opening analytics console.")).toBeInTheDocument();
    expect(screen.getByText("Theme Toggle")).toBeInTheDocument();
    expect(
      screen.getByText("Display a floating overlay to quickly switch themes."),
    ).toBeInTheDocument();
  });
});
