import React from "react";
import { render, screen } from "@testing-library/react";
import { createFakeSettingsDeveloperPort } from "./__tests__/fakeSettingsDeveloperPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { SettingsDeveloper } from "./SettingsDeveloper";

describe("SettingsDeveloper on desktop", () => {
  it("renders the section with its rows", () => {
    render(
      <I18nWrapper>
        <SettingsDeveloper port={createFakeSettingsDeveloperPort()} testID="settings-developer" />
      </I18nWrapper>,
    );

    expect(screen.getByTestId("settings-developer")).toBeInTheDocument();
    expect(screen.getByText("Developer mode")).toBeInTheDocument();
    expect(screen.getByText("Allow debug apps")).toBeInTheDocument();
    expect(screen.getByText("Allow experimental apps")).toBeInTheDocument();
    expect(screen.getByText("Mock app update")).toBeInTheDocument();
    expect(screen.getByText("Exchange dev mode")).toBeInTheDocument();
  });

  it("shows a toggle on each switch row", () => {
    render(
      <I18nWrapper>
        <SettingsDeveloper port={createFakeSettingsDeveloperPort()} testID="settings-developer" />
      </I18nWrapper>,
    );

    expect(screen.getByTestId("settings-developer-allow-debug-apps-toggle")).toBeInTheDocument();
    expect(screen.getByTestId("settings-developer-mock-app-update-toggle")).toBeInTheDocument();
  });

  it("shows the provider info field while Exchange dev mode is on", () => {
    render(
      <I18nWrapper>
        <SettingsDeveloper
          port={createFakeSettingsDeveloperPort({ exchangeDevMode: true })}
          testID="settings-developer"
        />
      </I18nWrapper>,
    );

    expect(screen.getByTestId("settings-developer-exchange-provider-info-input")).toBeVisible();
    expect(screen.getByTestId("settings-developer-exchange-provider-info-submit")).toBeDisabled();
  });
});
