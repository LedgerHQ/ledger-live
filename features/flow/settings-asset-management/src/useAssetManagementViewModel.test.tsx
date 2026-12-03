import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { SettingsPortProvider } from "@features/flow-settings";
import {
  BITCOIN,
  STELLAR,
  createFakeAssetManagementPort,
} from "./__tests__/fakeAssetManagementPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { track } from "@shared/analytics";
import type { AssetManagementSettingsValues, HiddenTokenGroup } from "./types";
import { useAssetManagementViewModel } from "./useAssetManagementViewModel";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const HIDDEN_TOKENS: readonly HiddenTokenGroup[] = [
  {
    network: { id: "ethereum", name: "Ethereum" },
    tokens: [
      { id: "ethereum/erc20/usd_tether__erc20_", name: "Tether USD", ticker: "USDT" },
      { id: "ethereum/erc20/link", name: "Chainlink", ticker: "LINK" },
    ],
  },
  {
    network: { id: "polygon", name: "Polygon" },
    tokens: [{ id: "polygon/erc20/usd_coin", name: "USD Coin", ticker: "USDC" }],
  },
];

function renderViewModel(
  initial?: Partial<AssetManagementSettingsValues>,
  hiddenTokens?: readonly HiddenTokenGroup[],
  options?: Parameters<typeof createFakeAssetManagementPort>[2],
) {
  const fake = createFakeAssetManagementPort(initial, hiddenTokens, options);
  const hook = renderHook(() => useAssetManagementViewModel({ testID: "section" }), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nWrapper>
        <SettingsPortProvider value={fake.port}>{children}</SettingsPortProvider>
      </I18nWrapper>
    ),
  });
  const row = (id: string) => hook.result.current.rows.find(candidate => candidate.id === id);
  return { ...fake, ...hook, row };
}

const withAssets = () =>
  renderViewModel(undefined, undefined, { cryptoAssets: [BITCOIN, STELLAR] });

function selectAsset(row: ReturnType<typeof renderViewModel>["row"], assetId: string) {
  act(() => {
    const select = row("cryptoAssets")?.trailing;
    if (select?.type === "select") select.onSelectOption(assetId);
  });
}

describe("useAssetManagementViewModel", () => {
  it("lists the two toggles then the hidden tokens, with their wording", () => {
    const { result } = renderViewModel();

    expect(result.current.rows.map(({ id, title }) => ({ id, title }))).toEqual([
      { id: "hideEmptyTokenAccounts", title: "Hide empty token accounts" },
      { id: "filterTokenOperationsZeroAmount", title: "Hide token transactions when value is 0" },
      { id: "hiddenTokens", title: "Hidden tokens" },
    ]);
    expect(result.current.testID).toBe("section");
  });

  it("reflects the current values in the toggles", () => {
    const { row } = renderViewModel({
      hideEmptyTokenAccounts: true,
      filterTokenOperationsZeroAmount: false,
    });

    expect(row("hideEmptyTokenAccounts")?.trailing).toMatchObject({ type: "toggle", value: true });
    expect(row("filterTokenOperationsZeroAmount")?.trailing).toMatchObject({
      type: "toggle",
      value: false,
    });
  });

  it("sends each toggle change to the port under its own key", () => {
    const { row, updates } = renderViewModel();

    act(() => {
      const hideEmpty = row("hideEmptyTokenAccounts")?.trailing;
      if (hideEmpty?.type === "toggle") hideEmpty.onToggle(true);
    });
    act(() => {
      const filterZero = row("filterTokenOperationsZeroAmount")?.trailing;
      if (filterZero?.type === "toggle") filterZero.onToggle(true);
    });

    expect(updates).toEqual([
      { key: "hideEmptyTokenAccounts", value: true },
      { key: "filterTokenOperationsZeroAmount", value: true },
    ]);
  });

  it("opens the hidden tokens list from the Manage button", () => {
    const { result, row } = renderViewModel(undefined, HIDDEN_TOKENS);

    expect(row("hiddenTokens")?.trailing).toMatchObject({ type: "button", label: "Manage" });
    expect(result.current.hiddenTokens.isOpen).toBe(false);

    act(() => {
      const manage = row("hiddenTokens")?.trailing;
      if (manage?.type === "button") manage.onSelect();
    });

    expect(result.current.hiddenTokens).toMatchObject({
      isOpen: true,
      title: "Hidden tokens",
      description: "Select a token to display it in Ledger Wallet",
      emptyLabel: "You have no hidden tokens.",
    });
  });

  it("groups the hidden tokens by network, each with its show action", () => {
    const { result, showToken } = renderViewModel(undefined, HIDDEN_TOKENS);
    const { groups } = result.current.hiddenTokens;

    expect(
      groups.map(({ network, tokens }) => [network.name, tokens.map(token => token.showLabel)]),
    ).toEqual([
      ["Ethereum", ["Show Tether USD", "Show Chainlink"]],
      ["Polygon", ["Show USD Coin"]],
    ]);

    act(() => groups[1].tokens[0].onShow());

    expect(showToken.mock.calls).toEqual([["polygon/erc20/usd_coin"]]);
  });

  it("tells the app once the hidden tokens list closes", () => {
    const { result, row, onHiddenTokensClosed } = renderViewModel(undefined, HIDDEN_TOKENS);

    act(() => {
      const manage = row("hiddenTokens")?.trailing;
      if (manage?.type === "button") manage.onSelect();
    });
    expect(onHiddenTokensClosed).not.toHaveBeenCalled();

    act(() => result.current.hiddenTokens.onClose());

    expect(result.current.hiddenTokens.isOpen).toBe(false);
    expect(onHiddenTokensClosed).toHaveBeenCalledTimes(1);
  });

  it("closes the hidden tokens list when the app has nothing to run on close", () => {
    const { result, row } = renderViewModel(undefined, HIDDEN_TOKENS, {
      withClosedHandler: false,
    });

    act(() => {
      const manage = row("hiddenTokens")?.trailing;
      if (manage?.type === "button") manage.onSelect();
    });
    expect(result.current.hiddenTokens.isOpen).toBe(true);

    act(() => result.current.hiddenTokens.onClose());

    expect(result.current.hiddenTokens.isOpen).toBe(false);
  });

  describe("crypto assets", () => {
    it("hides the crypto assets when the app gives none", () => {
      const { result } = renderViewModel();

      expect(result.current.rows.map(({ id }) => id)).not.toContain("cryptoAssets");
    });

    it("hides the crypto assets when the user has no account", () => {
      const { row } = renderViewModel(undefined, undefined, { cryptoAssets: [] });

      expect(row("cryptoAssets")).toBeUndefined();
    });

    it("lists the user's assets with a placeholder and no settings until one is picked", () => {
      const { result, row } = withAssets();

      expect(result.current.rows.map(({ id }) => id).slice(-1)).toEqual(["cryptoAssets"]);
      expect(row("cryptoAssets")).toMatchObject({
        title: "Crypto assets",
        description: "Select a crypto asset to edit its settings.",
        trailing: {
          type: "select",
          value: "",
          placeholder: "Select crypto asset",
          search: { placeholder: "Search crypto assets", emptyLabel: "No crypto asset found" },
          options: [
            { value: "bitcoin", label: "Bitcoin", description: "BTC" },
            { value: "stellar", label: "Stellar", description: "XLM" },
          ],
        },
      });
    });

    it("shows the confirmations and the unit of the picked asset", () => {
      const { result, row } = withAssets();

      selectAsset(row, "bitcoin");

      expect(result.current.rows.map(({ id }) => id).slice(-3)).toEqual([
        "cryptoAssets",
        "cryptoAssetConfirmations",
        "cryptoAssetUnit",
      ]);
      expect(row("cryptoAssets")?.trailing).toMatchObject({ value: "bitcoin" });
      expect(row("cryptoAssetConfirmations")).toMatchObject({
        title: "Number of confirmations",
        trailing: {
          type: "stepper",
          value: 2,
          min: 1,
          max: 6,
          decrementLabel: "Decrease the number of confirmations",
          incrementLabel: "Increase the number of confirmations",
        },
      });
      expect(row("cryptoAssetUnit")).toMatchObject({
        title: "Unit",
        trailing: {
          type: "select",
          value: "8",
          options: [
            { value: "8", label: "BTC" },
            { value: "5", label: "mBTC" },
            { value: "0", label: "sat" },
          ],
        },
      });
    });

    it("says an asset without confirmations has no settings, and keeps its unit", () => {
      const { row } = withAssets();

      selectAsset(row, "stellar");

      expect(row("cryptoAssetConfirmations")).toMatchObject({
        title: "No settings for this asset",
      });
      expect(row("cryptoAssetConfirmations")?.trailing).toBeUndefined();
      expect(row("cryptoAssetUnit")?.trailing).toMatchObject({ value: "7" });
    });

    it("sends the confirmations and the unit of the picked asset to the app, and tracks them", () => {
      const { row, setConfirmations, setUnit } = withAssets();
      jest.mocked(track).mockClear();
      selectAsset(row, "bitcoin");

      act(() => {
        const stepper = row("cryptoAssetConfirmations")?.trailing;
        if (stepper?.type === "stepper") stepper.onValueChange(3);
      });
      act(() => {
        const unit = row("cryptoAssetUnit")?.trailing;
        if (unit?.type === "select") unit.onSelectOption("0");
      });

      expect(setConfirmations).toHaveBeenCalledWith("bitcoin", 3);
      expect(setUnit).toHaveBeenCalledWith("bitcoin", "0");
      expect(jest.mocked(track).mock.calls).toEqual([
        [
          "setting_changed",
          {
            setting: "number of confirmations",
            value: "3",
            previousValue: "2",
            page: "Page Settings Asset Management",
          },
        ],
        [
          "setting_changed",
          {
            setting: "unit",
            value: "sat",
            previousValue: "BTC",
            page: "Page Settings Asset Management",
          },
        ],
      ]);
    });
  });
});
