import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { render, screen, userEvent, within } from "@testing-library/react-native";
import { SettingsPortProvider } from "@features/flow-settings";
import { createFakeAssetManagementPort } from "./__tests__/fakeAssetManagementPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { HiddenAssets } from "./HiddenAssets";
import type { HiddenTokenGroup } from "./types";

jest.mock("@shared/analytics-react", () => ({ TrackScreen: jest.fn(() => null) }));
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

function renderHiddenAssets(hiddenTokens?: readonly HiddenTokenGroup[]) {
  const fake = createFakeAssetManagementPort(undefined, hiddenTokens);
  render(
    <I18nWrapper>
      <SettingsPortProvider value={fake.port}>
        <HiddenAssets testID="settings-asset-management-hidden-tokens" />
      </SettingsPortProvider>
    </I18nWrapper>,
  );
  return { ...fake, user: userEvent.setup() };
}

describe("HiddenAssets on mobile", () => {
  it("tracks the Hidden Assets page", () => {
    renderHiddenAssets();

    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      { category: "Settings", name: "Hidden Assets" },
      undefined,
    );
  });

  it("lists the hidden assets of every network", () => {
    renderHiddenAssets(HIDDEN_TOKENS);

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

  it("shows a hidden asset again from its unhide action", async () => {
    const { user, showToken } = renderHiddenAssets(HIDDEN_TOKENS);

    await user.press(screen.getByLabelText("Show Tether USD"));

    expect(showToken.mock.calls).toEqual([["ethereum/erc20/usd_tether__erc20_"]]);
  });

  it("says when no asset is hidden", () => {
    renderHiddenAssets();

    expect(screen.getByText("You have no hidden assets.")).toBeVisible();
  });
});
