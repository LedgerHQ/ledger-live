import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import { SettingsPortProvider } from "@features/flow-settings";
import {
  BITCOIN,
  STELLAR,
  createFakeAssetManagementPort,
} from "./__tests__/fakeAssetManagementPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { AssetManagement } from "./AssetManagement";
import type { AssetManagementSettingsValues, HiddenTokenGroup } from "./types";

jest.mock("@shared/analytics-react", () => ({ TrackScreen: jest.fn(() => null) }));
jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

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

function renderSection(
  initial?: Partial<AssetManagementSettingsValues>,
  hiddenTokens?: readonly HiddenTokenGroup[],
  options?: Parameters<typeof createFakeAssetManagementPort>[2],
) {
  const fake = createFakeAssetManagementPort(initial, hiddenTokens, options);
  render(
    <I18nWrapper>
      <SettingsPortProvider value={fake.port}>
        <AssetManagement testID="settings-assets" />
      </SettingsPortProvider>
    </I18nWrapper>,
  );
  return fake;
}

async function openHiddenTokens(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Manage" }));
  return screen.findByTestId("settings-asset-management-hidden-tokens");
}

beforeEach(() => jest.mocked(track).mockClear());

describe("AssetManagement (web)", () => {
  it("tracks the Asset Management page", () => {
    renderSection();

    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      { category: "Settings", name: "Asset Management" },
      undefined,
    );
  });

  it("sends button_clicked when the hidden tokens list opens", async () => {
    const user = userEvent.setup();
    renderSection();

    await openHiddenTokens(user);

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "button_clicked",
        { button: "manage hidden tokens", page: "Page Settings Asset Management" },
      ],
    ]);
  });

  it("shows the rows with their descriptions", () => {
    renderSection();

    expect(screen.getByTestId("settings-assets")).toBeVisible();
    expect(screen.getByText("Hide empty accounts")).toBeVisible();
    expect(screen.getByText("Hide accounts with zero balance.")).toBeVisible();
    expect(screen.getByText("Hide transactions if value is 0")).toBeVisible();
    expect(screen.getByText("Hidden assets")).toBeVisible();
  });

  it("names each toggle after its row", () => {
    renderSection();

    expect(screen.getByTestId("setting-hideEmptyTokenAccounts-toggle")).toHaveAttribute(
      "aria-label",
      "Hide empty accounts",
    );
    expect(screen.getByTestId("setting-filterTokenOperationsZeroAmount-toggle")).toHaveAttribute(
      "aria-label",
      "Hide transactions if value is 0",
    );
  });

  it("lists the hidden assets of every network in the Manage dialog", async () => {
    const user = userEvent.setup();
    renderSection(undefined, HIDDEN_TOKENS);

    const dialog = await openHiddenTokens(user);

    expect(within(dialog).getByText("Hidden assets")).toBeVisible();
    expect(
      within(dialog).getByText("Unhide an asset to display it in Ledger Wallet."),
    ).toBeVisible();
    expect(within(dialog).queryByText("Ethereum")).not.toBeInTheDocument();
    expect(
      within(
        within(dialog).getByTestId("hidden-token-ethereum/erc20/usd_tether__erc20_"),
      ).getByText("Tether USD"),
    ).toBeVisible();
    expect(
      within(within(dialog).getByTestId("hidden-token-polygon/erc20/usd_coin")).getByText(
        "USD Coin",
      ),
    ).toBeVisible();
  });

  it("shows a hidden asset again from its remove action", async () => {
    const user = userEvent.setup();
    const { showToken } = renderSection(undefined, HIDDEN_TOKENS);

    const dialog = await openHiddenTokens(user);
    await user.click(within(dialog).getByRole("button", { name: "Show Tether USD" }));

    expect(showToken.mock.calls).toEqual([["ethereum/erc20/usd_tether__erc20_"]]);
  });

  it("says when no asset is hidden", async () => {
    const user = userEvent.setup();
    renderSection();

    const dialog = await openHiddenTokens(user);

    expect(within(dialog).getByText("You have no hidden assets.")).toBeVisible();
  });

  it("tells the app once the dialog closes", async () => {
    const user = userEvent.setup();
    const { onHiddenTokensClosed } = renderSection(undefined, HIDDEN_TOKENS);

    await openHiddenTokens(user);
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onHiddenTokensClosed).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("settings-asset-management-hidden-tokens")).not.toBeInTheDocument();
  });

  it("edits the confirmations and the unit of the asset the user picks, in the asset settings dialog", async () => {
    const user = userEvent.setup();
    const { setConfirmations, setUnit } = renderSection(undefined, undefined, {
      cryptoAssets: [BITCOIN, STELLAR],
    });

    expect(screen.queryByText("Number of confirmation")).not.toBeInTheDocument();
    await user.click(screen.getByTestId("setting-cryptoAssets"));
    const dialog = await screen.findByTestId("settings-asset-management-asset-settings");
    expect(within(dialog).getByText("Select an asset to manage its settings")).toBeVisible();

    await user.click(within(dialog).getByTestId("asset-settings-bitcoin"));
    expect(within(dialog).getByText("Bitcoin settings")).toBeVisible();
    const confirmations = within(dialog).getByRole("textbox");
    expect(confirmations).toHaveValue("2");
    await user.clear(confirmations);
    await user.type(confirmations, "3");
    await user.click(screen.getByRole("option", { name: "sat" }));
    await user.click(within(dialog).getByRole("button", { name: "Confirm" }));

    expect(setConfirmations.mock.calls).toEqual([["bitcoin", 3]]);
    expect(setUnit.mock.calls).toEqual([["bitcoin", "0"]]);
  });

  it("keeps Confirm disabled while the confirmations are out of the limits", async () => {
    const user = userEvent.setup();
    const { setConfirmations } = renderSection(undefined, undefined, {
      cryptoAssets: [BITCOIN],
    });

    await user.click(screen.getByTestId("setting-cryptoAssets"));
    const dialog = await screen.findByTestId("settings-asset-management-asset-settings");
    await user.click(within(dialog).getByTestId("asset-settings-bitcoin"));
    const confirmations = within(dialog).getByRole("textbox");
    await user.clear(confirmations);
    await user.type(confirmations, "9");

    expect(within(dialog).getByRole("button", { name: "Confirm" })).toBeDisabled();
    expect(setConfirmations).not.toHaveBeenCalled();
  });
});
