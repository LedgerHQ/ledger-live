import React from "react";
import { render, screen } from "@testing-library/react-native";
import { createFakeSettingsDeveloperPort } from "./__tests__/fakeSettingsDeveloperPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { SettingsDeveloper } from "./SettingsDeveloper";

describe("SettingsDeveloper on mobile", () => {
  it("renders the section with its rows", () => {
    render(
      <I18nWrapper>
        <SettingsDeveloper port={createFakeSettingsDeveloperPort()} testID="settings-developer" />
      </I18nWrapper>,
    );

    expect(screen.getByTestId("settings-developer")).toBeTruthy();
    expect(screen.getByText("Developer mode")).toBeTruthy();
    expect(screen.getByText("Allow debug apps")).toBeTruthy();
    expect(screen.getByText("Allow experimental apps")).toBeTruthy();
    expect(screen.getByText("Mock app update")).toBeTruthy();
    expect(screen.getByText("Exchange dev mode")).toBeTruthy();
  });

  it("shows a toggle on each switch row", () => {
    render(
      <I18nWrapper>
        <SettingsDeveloper port={createFakeSettingsDeveloperPort()} testID="settings-developer" />
      </I18nWrapper>,
    );

    expect(screen.getByTestId("settings-developer-allow-debug-apps-toggle")).toBeTruthy();
    expect(screen.getByTestId("settings-developer-mock-app-update-toggle")).toBeTruthy();
  });
});
