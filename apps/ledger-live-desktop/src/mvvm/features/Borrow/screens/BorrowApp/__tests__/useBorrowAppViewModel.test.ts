import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { useLocation } from "react-router";
import {
  useRemoteLiveAppContext,
  useRemoteLiveAppManifest,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { getParsedSystemDeviceLocale } from "~/helpers/systemLocale";
import { useBorrowLifecycleMonitoring } from "~/renderer/analytics/useBorrowLifecycleMonitoring";
import { useBorrowAppViewModel } from "../useBorrowAppViewModel";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
  useLocation: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index", () => ({
  useRemoteLiveAppManifest: jest.fn(),
  useRemoteLiveAppContext: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index", () => ({
  useLocalLiveAppManifest: jest.fn(),
}));

jest.mock("~/helpers/systemLocale", () => ({
  ...jest.requireActual("~/helpers/systemLocale"),
  getParsedSystemDeviceLocale: jest.fn(),
}));

jest.mock("~/renderer/analytics/useBorrowLifecycleMonitoring", () => ({
  useBorrowLifecycleMonitoring: jest.fn(),
}));

const remoteManifest = { id: "borrow-remote", url: "https://remote.example" } as LiveAppManifest;
const localManifest = { id: "borrow-local", url: "https://local.example" } as LiveAppManifest;

const initialState = {
  settings: {
    counterValue: "USD",
    language: "en" as const,
    locale: "en-US" as const,
    developerMode: true,
    enablePlatformDevTools: true,
    discreetMode: false,
    theme: "dark",
  },
};

describe("useBorrowAppViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(useRemoteLiveAppContext).mockReturnValue({
      updateManifests: jest.fn(),
    } as unknown as ReturnType<typeof useRemoteLiveAppContext>);
    jest.mocked(useRemoteLiveAppManifest).mockReturnValue(remoteManifest);
    jest.mocked(useLocalLiveAppManifest).mockReturnValue(undefined);
    jest
      .mocked(getParsedSystemDeviceLocale)
      .mockReturnValue({ region: "US" } as ReturnType<typeof getParsedSystemDeviceLocale>);
    jest.mocked(useLocation).mockReturnValue({
      pathname: "/borrow",
      search: "",
      hash: "",
      state: null,
      key: "default",
    });
  });

  it("prefers local manifest over remote manifest", () => {
    jest.mocked(useLocalLiveAppManifest).mockReturnValue(localManifest);

    const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

    expect(result.current.manifest).toEqual(localManifest);
  });

  it("uses feature flag manifest id when provided", () => {
    renderHook(() => useBorrowAppViewModel(), {
      initialState: {
        ...initialState,
        ...withFlagOverrides({
          ptxBorrowLiveApp: {
            enabled: true,
            params: { manifest_id: "custom-borrow" },
          },
        }),
      },
    });

    expect(jest.mocked(useLocalLiveAppManifest)).toHaveBeenCalledWith("custom-borrow");
    expect(jest.mocked(useRemoteLiveAppManifest)).toHaveBeenCalledWith("custom-borrow");
  });

  it("monitors the Borrow lifecycle while a manifest renders the webview", () => {
    renderHook(() => useBorrowAppViewModel(), { initialState });

    expect(jest.mocked(useBorrowLifecycleMonitoring)).toHaveBeenLastCalledWith("borrow");
  });

  it("stops monitoring when a manifest refresh removes the manifest", () => {
    const { rerender } = renderHook(() => useBorrowAppViewModel(), { initialState });
    jest.mocked(useRemoteLiveAppManifest).mockReturnValue(undefined);
    rerender();

    expect(jest.mocked(useBorrowLifecycleMonitoring)).toHaveBeenLastCalledWith(undefined);
  });

  it("updates webviewState when onStateChange is called", () => {
    const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

    act(() => {
      result.current.onStateChange({
        url: "https://borrow.example/app",
        canGoBack: true,
        canGoForward: false,
        title: "Borrow",
        loading: false,
        isAppUnavailable: false,
      });
    });

    expect(result.current.webviewState).toEqual(
      expect.objectContaining({
        url: "https://borrow.example/app",
        canGoBack: true,
        title: "Borrow",
      }),
    );
  });

  it("builds webview inputs and forwards refresh callback", () => {
    const updateManifests = jest.fn();
    jest.mocked(useRemoteLiveAppContext).mockReturnValue({
      updateManifests,
    } as unknown as ReturnType<typeof useRemoteLiveAppContext>);

    const { result } = renderHook(() => useBorrowAppViewModel(), {
      initialState: {
        ...initialState,
        settings: { ...initialState.settings, discreetMode: true },
      },
    });

    expect(result.current.inputs).toEqual(
      expect.objectContaining({
        devMode: "true",
        theme: "dark",
        lang: "en",
        locale: "en-US",
        countryLocale: "US",
        currencyTicker: "USD",
        OS: "web",
        platform: "LLD",
        discreetMode: "true",
      }),
    );
    expect(result.current.enablePlatformDevTools).toBe(true);
    result.current.refreshManifests();
    expect(updateManifests).toHaveBeenCalled();
  });

  describe("borrow entry inputs", () => {
    const WBTC = "ethereum/erc20/wrapped_bitcoin";
    const USDC = "ethereum/erc20/usd__coin";
    const depositState = {
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: WBTC,
      returnTo: "/asset/bitcoin",
    };

    const mockLocationState = (state: unknown) =>
      jest.mocked(useLocation).mockReturnValue({
        pathname: "/borrow",
        search: "",
        hash: "",
        state,
        key: "default",
      });

    it("restarts the webview for each opening, even with identical params", () => {
      mockLocationState({ ...depositState, openId: "1" });
      const { result, rerender } = renderHook(() => useBorrowAppViewModel(), { initialState });
      expect(result.current.webviewKey).toBe("1");

      mockLocationState({ ...depositState, openId: "2" });
      rerender();

      expect(result.current.webviewKey).toBe("2");
    });

    it("keeps the webview running when the app navigates within the live app", () => {
      mockLocationState({ ...depositState, openId: "1" });
      const { result, rerender } = renderHook(() => useBorrowAppViewModel(), { initialState });

      mockLocationState(null);
      rerender();

      expect(result.current.webviewKey).toBe("1");
    });

    it("forwards no entry param when the state carries no entry", () => {
      const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

      expect(result.current.inputs).not.toHaveProperty("intent");
      expect(result.current.inputs).not.toHaveProperty("source");
    });

    it("forwards the deposit entry params but not returnTo", () => {
      mockLocationState(depositState);

      const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

      expect(result.current.inputs).toEqual(
        expect.objectContaining({
          intent: "deposit",
          collateralCurrencyId: WBTC,
          source: "deeplink",
          platform: "LLD",
        }),
      );
      expect(result.current.inputs).not.toHaveProperty("returnTo");
    });

    it("keeps the deposit entry when an in-webview navigation overwrites the state", () => {
      mockLocationState(depositState);
      const { result, rerender } = renderHook(() => useBorrowAppViewModel(), { initialState });

      mockLocationState({ foo: 1 });
      rerender();

      expect(result.current.inputs).toEqual(
        expect.objectContaining({ intent: "deposit", collateralCurrencyId: WBTC }),
      );
    });

    it("switches to the params of a new deposit entry", () => {
      mockLocationState({ ...depositState, openId: "1" });
      const { result, rerender } = renderHook(() => useBorrowAppViewModel(), { initialState });

      mockLocationState({
        source: "deeplink",
        intent: "deposit",
        loanCurrencyId: USDC,
        openId: "2",
      });
      rerender();

      expect(result.current.inputs).toEqual(expect.objectContaining({ loanCurrencyId: USDC }));
      expect(result.current.inputs).not.toHaveProperty("collateralCurrencyId");
    });

    it("keeps the open session when a plain borrow deep link follows a deposit entry", () => {
      mockLocationState({ ...depositState, openId: "1" });
      const { result, rerender } = renderHook(() => useBorrowAppViewModel(), { initialState });
      const depositInputs = result.current.inputs;

      mockLocationState({ source: "deeplink" });
      rerender();

      expect(result.current.webviewKey).toBe("1");
      expect(result.current.inputs).toBe(depositInputs);
      expect(result.current.inputs).toEqual(
        expect.objectContaining({ intent: "deposit", collateralCurrencyId: WBTC }),
      );
    });

    it("keeps the host inputs over entry params of the same name", () => {
      mockLocationState({ ...depositState, theme: "evil" });

      const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

      expect(result.current.inputs.theme).toBe("dark");
    });
  });

  describe("onBack", () => {
    it("navigates to returnTo from location.state when provided", () => {
      jest.mocked(useLocation).mockReturnValue({
        pathname: "/borrow",
        search: "",
        hash: "",
        state: { returnTo: "/portfolio" },
        key: "default",
      });

      const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

      act(() => result.current.onBack());

      expect(mockNavigate).toHaveBeenCalledWith("/portfolio", { replace: true });
    });

    it("keeps the first returnTo when a deep link restarts Borrow", () => {
      jest.mocked(useLocation).mockReturnValue({
        pathname: "/borrow",
        search: "",
        hash: "",
        state: { source: "asset_page", intent: "deposit", returnTo: "/asset/bitcoin", openId: "1" },
        key: "default",
      });
      const { result, rerender } = renderHook(() => useBorrowAppViewModel(), { initialState });

      jest.mocked(useLocation).mockReturnValue({
        pathname: "/borrow",
        search: "",
        hash: "",
        state: { source: "deeplink", intent: "deposit", openId: "2" },
        key: "next",
      });
      rerender();
      act(() => result.current.onBack());

      expect(mockNavigate).toHaveBeenCalledWith("/asset/bitcoin", { replace: true });
    });

    it('falls back to "/" when no returnTo is provided', () => {
      const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

      act(() => result.current.onBack());

      expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
    });
  });

  describe("onGoToSwap", () => {
    it("builds /swap state with defaultCurrency/Token/AccountId and forwards amount, affiliate and from pathname", () => {
      jest.mocked(useLocation).mockReturnValue({
        pathname: "/borrow/active",
        search: "",
        hash: "",
        state: null,
        key: "default",
      });

      const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

      act(() =>
        result.current.onGoToSwap({
          fromCurrencyId: "ethereum",
          toCurrencyId: "bitcoin",
          fromTokenId: "ethereum/erc20/usdt",
          toTokenId: "bitcoin/erc20/wbtc",
          fromAccountId: "account-from",
          toAccountId: "account-to",
          amountFrom: "12.5",
          affiliate: "borrow-app",
        }),
      );

      expect(mockNavigate).toHaveBeenCalledWith("/swap", {
        state: {
          defaultCurrency: { fromCurrencyId: "ethereum", toCurrencyId: "bitcoin" },
          defaultToken: {
            fromTokenId: "ethereum/erc20/usdt",
            toTokenId: "bitcoin/erc20/wbtc",
          },
          defaultAccountId: {
            fromAccountId: "account-from",
            toAccountId: "account-to",
          },
          defaultAmountFrom: "12.5",
          affiliate: "borrow-app",
          from: "/borrow/active",
        },
      });
    });

    it("omits defaultCurrency / defaultToken / defaultAccountId when no related ids are provided", () => {
      const { result } = renderHook(() => useBorrowAppViewModel(), { initialState });

      act(() => result.current.onGoToSwap({ amountFrom: "1" }));

      expect(mockNavigate).toHaveBeenCalledWith("/swap", {
        state: expect.objectContaining({
          defaultCurrency: undefined,
          defaultToken: undefined,
          defaultAccountId: undefined,
          defaultAmountFrom: "1",
          affiliate: undefined,
        }),
      });
    });
  });
});
