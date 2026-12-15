import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { act, renderHook } from "@tests/test-renderer";
import { useNetworkState, type NetworkState } from "@shared/network-status";
import {
  useRemoteLiveAppContext,
  useRemoteLiveAppManifest,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { useBorrowLiveConfig } from "LLM/features/Borrow/hooks/useBorrowLiveConfig";
import { getCountryLocale } from "~/helpers/getStakeLabelLocaleBased";
import { useBorrowLifecycleMonitoring } from "~/analytics/useBorrowLifecycleMonitoring";
import { setInfoBottomSheet } from "~/reducers/borrow";
import { createOpenBorrowErrorBottomSheetHandler } from "LLM/features/Borrow/handlers/borrowErrorBottomSheetStore";
import { useBorrowLiveAppViewModel } from "../useBorrowLiveAppViewModel";

jest.mock("~/components/Web3AppWebview/helpers", () => ({
  initialWebviewState: {
    url: "",
    canGoBack: false,
    canGoForward: false,
    title: "",
    loading: false,
  },
}));

jest.mock("@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index", () => ({
  useRemoteLiveAppManifest: jest.fn(),
  useRemoteLiveAppContext: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index", () => ({
  useLocalLiveAppManifest: jest.fn(),
}));

jest.mock("LLM/features/Borrow/hooks/useBorrowLiveConfig", () => ({
  useBorrowLiveConfig: jest.fn(),
}));

jest.mock("~/helpers/getStakeLabelLocaleBased", () => ({
  getCountryLocale: jest.fn(),
}));

jest.mock("~/analytics/useBorrowLifecycleMonitoring", () => ({
  useBorrowLifecycleMonitoring: jest.fn(),
}));

const mockManifest = {
  id: "borrow",
  url: "https://borrow.example.com",
} as unknown as LiveAppManifest;

const setNetworkState = (state: NetworkState) => {
  jest.mocked(useNetworkState).mockReturnValue(state);
};

const setManifests = ({ local, remote }: { local?: LiveAppManifest; remote?: LiveAppManifest }) => {
  jest.mocked(useLocalLiveAppManifest).mockReturnValue(local);
  jest.mocked(useRemoteLiveAppManifest).mockReturnValue(remote);
};

const setRemoteLoadingState = (isLoading: boolean) => {
  jest.mocked(useRemoteLiveAppContext).mockReturnValue({
    state: { isLoading },
  } as ReturnType<typeof useRemoteLiveAppContext>);
};

describe("useBorrowLiveAppViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNetworkState({ isConnected: true });
    setManifests({ remote: mockManifest });
    setRemoteLoadingState(false);
    jest.mocked(useBorrowLiveConfig).mockReturnValue(null);
    jest.mocked(getCountryLocale).mockReturnValue("US");
  });

  it("should return a manifest when remote manifest is available", () => {
    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    expect(result.current.manifest).toEqual(mockManifest);
    expect(result.current.error).toBeNull();
  });

  it("should prefer local manifest over remote", () => {
    const localManifest = {
      id: "borrow-local",
      url: "https://local.example.com",
    } as unknown as LiveAppManifest;
    setManifests({ local: localManifest, remote: mockManifest });

    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    expect(result.current.manifest).toEqual(localManifest);
  });

  it("should return error when no manifest is found", () => {
    setManifests({});

    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    expect(result.current.manifest).toBeUndefined();
    expect(result.current.error).toBeInstanceOf(Error);
  });

  it("should return error when not connected", () => {
    setNetworkState({ isConnected: false });

    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    expect(result.current.error).toBeInstanceOf(Error);
  });

  it("should monitor the Borrow lifecycle while the webview is rendered", () => {
    renderHook(() => useBorrowLiveAppViewModel());
    expect(jest.mocked(useBorrowLifecycleMonitoring)).toHaveBeenLastCalledWith("borrow");
  });

  it("should stop monitoring when connectivity loss replaces the webview", () => {
    const { rerender } = renderHook(() => useBorrowLiveAppViewModel());
    setNetworkState({ isConnected: false });
    rerender({});

    expect(jest.mocked(useBorrowLifecycleMonitoring)).toHaveBeenLastCalledWith(undefined);
  });

  it("should not monitor when no manifest is found", () => {
    setManifests({});

    renderHook(() => useBorrowLiveAppViewModel());
    expect(jest.mocked(useBorrowLifecycleMonitoring)).toHaveBeenLastCalledWith(undefined);
  });

  it("should expose isLoading from remote live app state", () => {
    setRemoteLoadingState(true);

    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    expect(result.current.isLoading).toBe(true);
  });

  it("should not be loading when remote state is idle", () => {
    setRemoteLoadingState(false);

    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    expect(result.current.isLoading).toBe(false);
  });

  it("should use custom manifest_id from borrow config", () => {
    jest.mocked(useBorrowLiveConfig).mockReturnValue({
      enabled: true,
      params: { manifest_id: "custom-borrow" },
    } as ReturnType<typeof useBorrowLiveConfig>);

    renderHook(() => useBorrowLiveAppViewModel());

    expect(jest.mocked(useLocalLiveAppManifest)).toHaveBeenCalledWith("custom-borrow");
    expect(jest.mocked(useRemoteLiveAppManifest)).toHaveBeenCalledWith("custom-borrow");
  });

  it("should provide webview inputs with expected fields", () => {
    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    const { webviewInputs } = result.current;

    expect(webviewInputs).toEqual(
      expect.objectContaining({
        platform: "LLM",
        OS: expect.any(String),
        theme: expect.any(String),
        lang: expect.any(String),
        locale: expect.any(String),
        countryLocale: "US",
        currencyTicker: expect.any(String),
        devMode: expect.any(String),
      }),
    );
  });

  it("should expose safe-area insets as strings", () => {
    const { result } = renderHook(() => useBorrowLiveAppViewModel());

    expect(result.current.webviewInputs).toEqual(
      expect.objectContaining({
        safeAreaTop: "0",
        safeAreaBottom: "0",
        safeAreaLeft: "0",
        safeAreaRight: "0",
      }),
    );
  });

  describe("borrow entry inputs", () => {
    const WBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/wrapped_bitcoin");

    it("should forward no entry param without an entry", () => {
      const { result } = renderHook(() => useBorrowLiveAppViewModel());

      expect(result.current.webviewInputs).not.toHaveProperty("intent");
      expect(result.current.webviewInputs).not.toHaveProperty("source");
    });

    it("should forward no entry param for a plain borrow deep link", () => {
      const { result } = renderHook(() => useBorrowLiveAppViewModel({ source: "deeplink" }));

      expect(result.current.webviewInputs).not.toHaveProperty("intent");
      expect(result.current.webviewInputs).not.toHaveProperty("source");
    });

    it("should forward the deposit entry params", () => {
      const { result } = renderHook(() =>
        useBorrowLiveAppViewModel({
          source: "asset_page",
          intent: "deposit",
          collateralCurrencyId: WBTC,
        }),
      );

      expect(result.current.webviewInputs).toEqual(
        expect.objectContaining({
          source: "asset_page",
          intent: "deposit",
          collateralCurrencyId: WBTC,
          platform: "LLM",
        }),
      );
    });

    it("should keep the host inputs over entry params of the same name", () => {
      const entry = { source: "deeplink", intent: "deposit", safeAreaTop: "999" } as const;
      const { result } = renderHook(() => useBorrowLiveAppViewModel(entry));

      expect(result.current.webviewInputs.safeAreaTop).toBe("0");
    });
  });

  describe("session end", () => {
    it("should close the info bottom sheet when the session ends", () => {
      const { store, unmount } = renderHook(() => useBorrowLiveAppViewModel());
      act(() => {
        store.dispatch(setInfoBottomSheet({ title: "Info", message: "Details" }));
      });

      unmount();

      expect(store.getState().borrow.infoBottomSheet).toBeUndefined();
    });

    it("should dismiss a pending error bottom sheet when the session ends", async () => {
      const { store, unmount } = renderHook(() => useBorrowLiveAppViewModel());
      const openErrorSheet = createOpenBorrowErrorBottomSheetHandler(store.dispatch);
      let result: Promise<{ confirmed: boolean }> | undefined;
      act(() => {
        result = openErrorSheet({
          params: { title: "Error", description: "Details", ctaLabel: "Retry" },
        });
      });
      expect(store.getState().borrow.errorBottomSheet).toBeDefined();

      unmount();

      await expect(result).resolves.toEqual({ confirmed: false });
      expect(store.getState().borrow.errorBottomSheet).toBeUndefined();
    });
  });

  it("should expose a webviewRef", () => {
    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    expect(result.current.webviewRef).toBeDefined();
    expect(result.current.webviewRef.current).toBeNull();
  });

  it("should expose onWebviewStateChange callback that can be called", () => {
    const { result } = renderHook(() => useBorrowLiveAppViewModel());
    expect(() => {
      result.current.onWebviewStateChange({
        url: "https://test.com",
        canGoBack: true,
        canGoForward: false,
        title: "Test",
        loading: false,
      } as Parameters<typeof result.current.onWebviewStateChange>[0]);
    }).not.toThrow();
  });
});
