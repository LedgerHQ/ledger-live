import React from "react";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import { fireEvent, render, screen, userEvent } from "@testing-library/react-native";
import { SettingsPortProvider } from "@features/flow-settings";
import {
  BITCOIN,
  STELLAR,
  createFakeAssetManagementPort,
} from "./__tests__/fakeAssetManagementPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { AssetSettingsScreen } from "./AssetSettingsScreen";

jest.mock("@shared/analytics-react", () => ({ TrackScreen: jest.fn(() => null) }));
jest.mock("@shared/analytics", () => ({ track: jest.fn() }));
jest.mock("@ledgerhq/crypto-icons/native", () => () => null);

function renderScreen() {
  const fake = createFakeAssetManagementPort(undefined, undefined, {
    cryptoAssets: [BITCOIN, STELLAR],
  });
  render(
    <I18nWrapper>
      <SettingsPortProvider value={fake.port}>
        <AssetSettingsScreen testID="asset-settings-screen" />
      </SettingsPortProvider>
    </I18nWrapper>,
  );
  return { ...fake, user: userEvent.setup() };
}

beforeEach(() => jest.mocked(track).mockClear());

describe("AssetSettingsScreen on mobile", () => {
  it("tracks the Asset Management page and lists the user's assets", () => {
    renderScreen();

    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      { category: "Settings", name: "Asset Management" },
      undefined,
    );
    expect(screen.getByText("Select an asset to manage its settings")).toBeVisible();
    expect(screen.getByText("Bitcoin")).toBeVisible();
    expect(screen.getByText("Stellar")).toBeVisible();
  });

  it("opens the settings of the asset picked, and saves the confirmations entered", async () => {
    const { user, setUnit, setConfirmations } = renderScreen();

    await user.press(screen.getByTestId("asset-settings-bitcoin"));
    const input = screen.getByTestId("asset-settings-confirmations-input");
    expect(input).toHaveProp("value", "2");

    fireEvent.changeText(input, "4");
    await user.press(screen.getByText("Confirm"));

    expect(setConfirmations.mock.calls).toEqual([["bitcoin", 4]]);
    expect(setUnit).not.toHaveBeenCalled();
  });

  it("saves nothing while the confirmations are out of the limits", async () => {
    const { user, setConfirmations } = renderScreen();

    await user.press(screen.getByTestId("asset-settings-bitcoin"));
    fireEvent.changeText(screen.getByTestId("asset-settings-confirmations-input"), "9");
    await user.press(screen.getByText("Confirm"));

    expect(setConfirmations).not.toHaveBeenCalled();
  });
});
