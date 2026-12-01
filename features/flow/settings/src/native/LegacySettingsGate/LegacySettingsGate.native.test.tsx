import React from "react";
import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { useFeature } from "@features/platform-feature-flags";
import type { LegacySettingsAddress } from "../../logic/legacySettingsDestinations";
import { LegacySettingsGate } from "./LegacySettingsGate";

jest.mock("@features/platform-feature-flags", () => ({ useFeature: jest.fn() }));

const mockUseFeature = jest.mocked(useFeature);

function renderGate(address: LegacySettingsAddress) {
  render(
    <LegacySettingsGate
      address={address}
      legacySettings={<Text>Legacy screen</Text>}
      renderSection={section => <Text>Section {section}</Text>}
      renderStandalonePage={page => <Text>Page {page}</Text>}
    />,
  );
}

describe("LegacySettingsGate", () => {
  it("shows the legacy screen while the new Settings are off", () => {
    mockUseFeature.mockReturnValue({ enabled: false });

    renderGate("accounts");

    expect(screen.getByText("Legacy screen")).toBeVisible();
    expect(screen.queryByText(/Section/)).toBeNull();
  });

  it.each([
    ["general", "general"],
    ["accounts", "assetManagement"],
    ["about", "about"],
    ["notifications", "notifications"],
  ] as const)("shows the new %s section for the legacy %s address", (address, section) => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderGate(address);

    expect(screen.getByText(`Section ${section}`)).toBeVisible();
    expect(screen.queryByText("Legacy screen")).toBeNull();
  });

  it("shows the Help page for the legacy help address", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderGate("help");

    expect(screen.getByText("Page help")).toBeVisible();
    expect(screen.queryByText("Legacy screen")).toBeNull();
  });
});
