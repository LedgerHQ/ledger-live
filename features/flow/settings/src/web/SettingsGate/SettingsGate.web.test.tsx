import React, { type ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { useFeature } from "@features/platform-feature-flags";
import { I18nWrapper } from "../../__tests__/i18nWrapper";
import type { SettingsSectionId } from "../../logic/settingsSections";
import { SettingsGate, type SettingsGateProps } from "./SettingsGate";

jest.mock("@features/platform-feature-flags", () => ({ useFeature: jest.fn() }));

const mockUseFeature = jest.mocked(useFeature);

const renderGate = (
  subPath: string,
  renderSection?: (section: SettingsSectionId) => ReactNode,
  props: Partial<SettingsGateProps> = {},
) =>
  render(
    <SettingsGate
      subPath={subPath}
      onSelectSection={jest.fn()}
      legacySettings={<span>Legacy settings</span>}
      rowsToHide={[]}
      renderSection={renderSection}
      testID="settings-page"
      {...props}
    />,
    { wrapper: I18nWrapper },
  );

const renderSectionName = (section: SettingsSectionId) => <span>Content of {section}</span>;

describe("SettingsGate", () => {
  it("shows the new Settings page when the flag is on", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderGate("");

    expect(screen.getByTestId("settings-page")).toBeVisible();
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
  });

  it("shows the legacy Settings when the flag is off", () => {
    mockUseFeature.mockReturnValue({ enabled: false });

    renderGate("");

    expect(screen.getByText("Legacy settings")).toBeVisible();
    expect(screen.queryByTestId("settings-page")).not.toBeInTheDocument();
  });

  it("shows the legacy Settings for a section the new ones do not cover yet", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderGate("experimental");

    expect(screen.getByText("Legacy settings")).toBeVisible();
  });

  it("shows the legacy Settings for a Developer QA page", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderGate("developer/info-state-qa", renderSectionName, { developerMode: true });

    expect(screen.getByText("Legacy settings")).toBeVisible();
  });

  it("shows the content the app gives for the selected section", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderGate("security", renderSectionName);

    expect(screen.getByText("Content of security")).toBeVisible();
  });

  it("shows General instead of Debug, without its tab, by default", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderGate("debug", renderSectionName);

    expect(screen.getByText("Content of general")).toBeVisible();
    expect(screen.queryByTestId("settings-tab-debug")).not.toBeInTheDocument();
  });

  it("asks the app to leave an unavailable section", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onReplaceSection = jest.fn();

    renderGate("debug", renderSectionName, { onReplaceSection });

    expect(onReplaceSection).toHaveBeenCalledWith("general");
  });

  it.each(["developer", "debug"])("shows %s with its tab in developer mode", section => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onReplaceSection = jest.fn();

    renderGate(section, renderSectionName, { developerMode: true, onReplaceSection });

    expect(screen.getByText(`Content of ${section}`)).toBeVisible();
    expect(screen.getByTestId(`settings-tab-${section}`)).toBeVisible();
    expect(onReplaceSection).not.toHaveBeenCalled();
  });

  it("shows Asset management for the legacy accounts address and asks the app to replace it", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onReplaceSection = jest.fn();

    renderGate("accounts", renderSectionName, { onReplaceSection });

    expect(screen.getByText("Content of assetManagement")).toBeVisible();
    expect(onReplaceSection).toHaveBeenCalledWith("assetManagement");
  });
});
