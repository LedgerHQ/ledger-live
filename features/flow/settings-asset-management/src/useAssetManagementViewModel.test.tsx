import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { SettingsPortProvider } from "@features/flow-settings";
import {
  BITCOIN,
  STELLAR,
  createFakeAssetManagementPort,
} from "./__tests__/fakeAssetManagementPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import type { AssetManagementProps } from "./AssetManagement.types";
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
  props?: Partial<AssetManagementProps>,
) {
  const fake = createFakeAssetManagementPort(initial, hiddenTokens, options);
  const hook = renderHook(() => useAssetManagementViewModel({ testID: "section", ...props }), {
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

function openAssetSettingsRow(row: ReturnType<typeof renderViewModel>["row"]) {
  act(() => {
    const trailing = row("cryptoAssets")?.trailing;
    if (trailing?.type === "chevron") trailing.onSelect();
  });
}

describe("useAssetManagementViewModel", () => {
  it("lists the two toggles then the hidden assets, with their wording", () => {
    const { result } = renderViewModel();

    expect(result.current.rows.map(({ id, title }) => ({ id, title }))).toEqual([
      { id: "hideEmptyTokenAccounts", title: "Hide empty accounts" },
      { id: "filterTokenOperationsZeroAmount", title: "Hide transactions if value is 0" },
      { id: "hiddenTokens", title: "Hidden assets" },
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
      title: "Hidden assets",
      description: "Unhide an asset to display it in Ledger Wallet.",
      emptyLabel: "You have no hidden assets.",
    });
  });

  it("lists the hidden assets of every network in one list, each with its show action", () => {
    const { result, showToken } = renderViewModel(undefined, HIDDEN_TOKENS);
    const { tokens } = result.current.hiddenTokens;

    expect(tokens.map(({ name, showLabel }) => [name, showLabel])).toEqual([
      ["Tether USD", "Show Tether USD"],
      ["Chainlink", "Show Chainlink"],
      ["USD Coin", "Show USD Coin"],
    ]);

    act(() => tokens[2].onShow());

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

  describe("asset settings", () => {
    it("hides the asset settings row when the app gives no asset", () => {
      const { result } = renderViewModel();

      expect(result.current.rows.map(({ id }) => id)).not.toContain("cryptoAssets");
    });

    it("hides the asset settings row when the user has no account", () => {
      const { row } = renderViewModel(undefined, undefined, { cryptoAssets: [] });

      expect(row("cryptoAssets")).toBeUndefined();
    });

    it("shows the asset settings row last, with its wording and a chevron", () => {
      const { result, row } = withAssets();

      expect(result.current.rows.map(({ id }) => id).slice(-1)).toEqual(["cryptoAssets"]);
      expect(row("cryptoAssets")).toMatchObject({
        title: "Asset settings",
        description: "Manage units and number of network confirmations.",
        trailing: { type: "chevron" },
      });
    });

    it("opens the dialog of the section when the app gives no screen", () => {
      const { result, row } = withAssets();
      expect(result.current.assetSettings.isOpen).toBe(false);

      openAssetSettingsRow(row);
      expect(result.current.assetSettings.isOpen).toBe(true);

      act(() => result.current.assetSettings.onClose());
      expect(result.current.assetSettings.isOpen).toBe(false);
    });

    it("opens the app's screen instead of the dialog when the app gives one", () => {
      const onOpenAssetSettings = jest.fn();
      const { result, row } = renderViewModel(
        undefined,
        undefined,
        { cryptoAssets: [BITCOIN, STELLAR] },
        { onOpenAssetSettings },
      );

      openAssetSettingsRow(row);

      expect(onOpenAssetSettings).toHaveBeenCalledTimes(1);
      expect(result.current.assetSettings.isOpen).toBe(false);
    });
  });
});
