import React from "react";
import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { useFeature } from "@features/platform-feature-flags";
import type { LegacySettingsAddress } from "../../logic/legacySettingsDestinations";
import { LegacySettingsGate } from "./LegacySettingsGate";

jest.mock("@features/platform-feature-flags", () => ({ useFeature: jest.fn() }));

const mockUseFeature = jest.mocked(useFeature);

function renderGate(address: LegacySettingsAddress, onReplaceSection = jest.fn()) {
  render(
    <LegacySettingsGate
      address={address}
      legacySettings={<Text>Legacy screen</Text>}
      onReplaceSection={onReplaceSection}
      renderStandalonePage={page => <Text>Page {page}</Text>}
    />,
  );
  return onReplaceSection;
}

describe("LegacySettingsGate", () => {
  it("shows the legacy screen while the new Settings are off", () => {
    mockUseFeature.mockReturnValue({ enabled: false });

    const onReplaceSection = renderGate("accounts");

    expect(screen.getByText("Legacy screen")).toBeVisible();
    expect(onReplaceSection).not.toHaveBeenCalled();
  });

  it("asks the app to replace the legacy screen by the new section and shows nothing meanwhile", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    const onReplaceSection = renderGate("accounts");

    expect(onReplaceSection).toHaveBeenCalledTimes(1);
    expect(onReplaceSection).toHaveBeenCalledWith("assetManagement");
    expect(screen.queryByText("Legacy screen")).toBeNull();
  });

  it("shows the Help page in place for the legacy help address", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    const onReplaceSection = renderGate("help");

    expect(screen.getByText("Page help")).toBeVisible();
    expect(onReplaceSection).not.toHaveBeenCalled();
  });
});
