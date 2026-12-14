import React from "react";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import { fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import { SettingsPortProvider } from "@features/flow-settings";
import { createFakeAssetManagementPort } from "./__tests__/fakeAssetManagementPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { AssetManagement } from "./AssetManagement";
import type { AssetManagementSettingsValues, HiddenTokenGroup } from "./types";

jest.mock("@shared/analytics-react", () => ({ TrackScreen: jest.fn(() => null) }));
jest.mock("@shared/analytics", () => ({ track: jest.fn() }));
jest.mock("@ledgerhq/crypto-icons/native", () => () => null);

const HIDDEN_TOKENS: readonly HiddenTokenGroup[] = [
  {
    network: { id: "ethereum", name: "Ethereum" },
    tokens: [{ id: "ethereum/erc20/usd_tether__erc20_", name: "Tether USD", ticker: "USDT" }],
  },
  {
    network: { id: "polygon", name: "Polygon" },
    tokens: [{ id: "polygon/erc20/usd_coin", name: "USD Coin", ticker: "USDC" }],
  },
];

// The Lumen switch is stubbed in package tests: its change event is fired, a press does nothing.
const toggle = (testID: string, value: boolean) =>
  fireEvent(screen.getByTestId(testID), "checkedChange", value);

function renderSection(
  initial?: Partial<AssetManagementSettingsValues>,
  hiddenTokens?: readonly HiddenTokenGroup[],
) {
  const fake = createFakeAssetManagementPort(initial, hiddenTokens);
  render(
    <I18nWrapper>
      <SettingsPortProvider value={fake.port}>
        <AssetManagement testID="settings-assets" />
      </SettingsPortProvider>
    </I18nWrapper>,
  );
  return { ...fake, user: userEvent.setup() };
}

beforeEach(() => jest.mocked(track).mockClear());

describe("AssetManagement on mobile", () => {
  it("tracks the Asset Management page", () => {
    renderSection();

    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      { category: "Settings", name: "Asset Management" },
      undefined,
    );
  });

  it("sends the tracking plan events of the toggles and the Manage button", async () => {
    const { user } = renderSection();

    toggle("setting-hideEmptyTokenAccounts-toggle", true);
    toggle("setting-filterTokenOperationsZeroAmount-toggle", false);
    await user.press(screen.getByText("Manage"));

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        {
          toggle: "hide empty token accounts",
          enabled: true,
          page: "Page Settings Asset Management",
        },
        { mandatory: false },
      ],
      [
        "toggle_clicked",
        {
          toggle: "hide zero value token transactions",
          enabled: false,
          page: "Page Settings Asset Management",
        },
        { mandatory: false },
      ],
      [
        "button_clicked",
        { button: "manage hidden tokens", page: "Page Settings Asset Management" },
      ],
    ]);
  });

  it("shows the three rows with their descriptions", () => {
    renderSection();

    expect(screen.getByTestId("settings-assets")).toBeVisible();
    expect(screen.getByText("Hide empty accounts")).toBeVisible();
    expect(screen.getByText("Hide accounts with zero balance.")).toBeVisible();
    expect(screen.getByText("Hide transactions if value is 0")).toBeVisible();
    expect(screen.getByText("Hidden assets")).toBeVisible();
  });

  it("changes each setting from its toggle", () => {
    const { updates } = renderSection();

    toggle("setting-hideEmptyTokenAccounts-toggle", true);
    toggle("setting-filterTokenOperationsZeroAmount-toggle", true);

    expect(updates).toEqual([
      { key: "hideEmptyTokenAccounts", value: true },
      { key: "filterTokenOperationsZeroAmount", value: true },
    ]);
  });

  it("lists the hidden assets of every network in the Manage sheet", async () => {
    const { user } = renderSection(undefined, HIDDEN_TOKENS);

    await user.press(screen.getByText("Manage"));

    expect(screen.getByTestId("settings-asset-management-hidden-tokens-header")).toHaveProp(
      "description",
      "Remove an asset to display it in Ledger Wallet.",
    );
    expect(screen.queryByText("Ethereum")).not.toBeOnTheScreen();
    expect(
      within(screen.getByTestId("hidden-token-ethereum/erc20/usd_tether__erc20_")).getByText(
        "Tether USD",
      ),
    ).toBeVisible();
    expect(
      within(screen.getByTestId("hidden-token-polygon/erc20/usd_coin")).getByText("USD Coin"),
    ).toBeVisible();
  });

  it("shows a hidden asset again from its remove action", async () => {
    const { user, showToken } = renderSection(undefined, HIDDEN_TOKENS);

    await user.press(screen.getByText("Manage"));
    await user.press(screen.getByLabelText("Show Tether USD"));

    expect(showToken.mock.calls).toEqual([["ethereum/erc20/usd_tether__erc20_"]]);
  });

  it("says when no asset is hidden", async () => {
    const { user } = renderSection();

    await user.press(screen.getByText("Manage"));

    expect(screen.getByText("You have no hidden assets.")).toBeVisible();
  });
});
