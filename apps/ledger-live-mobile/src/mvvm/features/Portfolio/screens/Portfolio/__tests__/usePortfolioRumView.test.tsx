import React from "react";
import { act, renderHook } from "@testing-library/react-native";
import { NavigationContext } from "@react-navigation/native";
import { DdRum } from "@datadog/mobile-react-native";
import type { AccountLike } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { ddAddViewLoadingTime } from "LLM/utils/ddAddViewLoadingTime";
import { tagApplicationLaunchView } from "LLM/utils/tagApplicationLaunchView";
import { PORTFOLIO_VIEW_ID } from "~/utils/constants";
import { ScreenName } from "~/const";
import { usePortfolioRumView } from "../usePortfolioRumView";

jest.mock("@datadog/mobile-react-native", () => ({ DdRum: { startView: jest.fn() } }));
jest.mock("LLM/utils/ddAddViewLoadingTime", () => ({ ddAddViewLoadingTime: jest.fn() }));
jest.mock("LLM/utils/tagApplicationLaunchView", () => ({ tagApplicationLaunchView: jest.fn() }));
jest.mock("~/utils/datadogUtils", () => ({ buildFeatureFlagTags: () => ({}) }));

const bitcoin = genAccount("bitcoin-account", { currency: getCryptoCurrencyById("bitcoin") });
const dogecoin = genAccount("dogecoin-account", { currency: getCryptoCurrencyById("dogecoin") });

type FocusEvent = "focus" | "blur";

function createNavigation() {
  let focused = true;
  const listeners: Record<FocusEvent, Set<() => void>> = { focus: new Set(), blur: new Set() };
  const navigation = {
    isFocused: () => focused,
    addListener: (event: FocusEvent, listener: () => void) => {
      listeners[event].add(listener);
      return () => listeners[event].delete(listener);
    },
  };
  const emit = (event: FocusEvent) =>
    act(() => {
      focused = event === "focus";
      listeners[event].forEach(listener => listener());
    });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    // @ts-expect-error partial navigation object
    <NavigationContext.Provider value={navigation}>{children}</NavigationContext.Provider>
  );
  return { wrapper, blur: () => emit("blur"), focus: () => emit("focus") };
}

const renderPortfolioRumView = (accounts: AccountLike[], enabled: boolean) => {
  const navigation = createNavigation();
  renderHook(() => usePortfolioRumView(accounts, enabled), { wrapper: navigation.wrapper });
  return navigation;
};

describe("usePortfolioRumView", () => {
  afterEach(() => jest.clearAllMocks());

  it("starts the Portfolio view tagged with the top chains held", () => {
    renderPortfolioRumView([bitcoin, dogecoin], true);

    expect(DdRum.startView).toHaveBeenCalledWith(
      PORTFOLIO_VIEW_ID,
      ScreenName.Portfolio,
      { topChains: ["Bitcoin"], featureFlags: {} },
      expect.any(Number),
    );
  });

  it("tags Datadog's launch view before the Portfolio view ends it", () => {
    renderPortfolioRumView([bitcoin], true);

    expect(jest.mocked(tagApplicationLaunchView).mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(DdRum.startView).mock.invocationCallOrder[0],
    );
  });

  it("restarts the view when the screen regains focus but records its loading time once", () => {
    const { blur, focus } = renderPortfolioRumView([bitcoin], true);

    blur();
    expect(DdRum.startView).toHaveBeenCalledTimes(1);

    focus();
    expect(DdRum.startView).toHaveBeenCalledTimes(2);
    expect(ddAddViewLoadingTime).toHaveBeenCalledTimes(1);
  });

  it("does nothing while Datadog is disabled", () => {
    const { blur, focus } = renderPortfolioRumView([bitcoin], false);
    blur();
    focus();

    expect(DdRum.startView).not.toHaveBeenCalled();
    expect(ddAddViewLoadingTime).not.toHaveBeenCalled();
    expect(tagApplicationLaunchView).not.toHaveBeenCalled();
  });
});
