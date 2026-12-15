import { settingsAssetManagementInitialState } from "@domain/entity-settings-asset-management";
import { renderHook, act } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { track } from "@shared/analytics";
import { useHiddenBannerViewModel } from "../useHiddenBannerViewModel";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";

const btc = getCryptoCurrencyById("bitcoin");

const createInitialState = (blacklistedTokenIds: string[] = []) => ({
  settingsCurrency: { counterValue: "USD" },
  settingsAssetManagement: { ...settingsAssetManagementInitialState, blacklistedTokenIds },
});
const renderViewModel = (currency: CryptoOrTokenCurrency, blacklistedTokenIds: string[] = []) =>
  renderHook(() => useHiddenBannerViewModel({ currency }), {
    initialState: createInitialState(blacklistedTokenIds),
  });

describe("useHiddenBannerViewModel", () => {
  it("reports the asset as not hidden when blacklistedTokenIds is empty", () => {
    const { result } = renderViewModel(btc);

    expect(result.current.isHidden).toBe(false);
  });

  it("reports a coin as hidden when its currency.id is blacklisted", () => {
    const { result } = renderViewModel(btc, ["bitcoin"]);

    expect(result.current.isHidden).toBe(true);
  });

  it("reports a token as hidden when its currency.id is blacklisted", () => {
    const { result } = renderViewModel(usdcToken, [usdcToken.id]);

    expect(result.current.isHidden).toBe(true);
  });

  it("dispatches showToken and tracks analytics when onShowAsset is invoked", () => {
    const { result, store } = renderViewModel(btc, ["bitcoin"]);

    act(() => result.current.onShowAsset());

    expect(store.getState().settingsAssetManagement.blacklistedTokenIds).not.toContain("bitcoin");
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "show_in_portfolio",
      currency: "bitcoin",
      page: "Asset",
    });
  });

  it("exposes localized banner copy", () => {
    const { result } = renderViewModel(btc);

    expect(result.current.description).toBe("This asset is hidden from your portfolio.");
    expect(result.current.primaryActionLabel).toBe("Show asset");
  });
});
