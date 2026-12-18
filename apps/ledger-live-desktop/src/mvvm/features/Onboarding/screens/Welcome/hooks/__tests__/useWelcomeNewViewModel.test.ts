import { renderHook, act, withFlagOverrides } from "tests/testSetup";
import { useNavigate } from "react-router";
import { useWelcomeViewModel } from "../useWelcomeViewModel";
import { AFTER_ONBOARDING_STATE, INITIAL_STATE } from "~/renderer/reducers/settings";
import { openURL } from "~/renderer/linking";
import { urls } from "~/config/urls";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: jest.fn(),
}));

jest.mock("~/renderer/terms", () => ({
  acceptTerms: jest.fn(),
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

jest.mock("~/renderer/hooks/useLocalizedUrls", () => ({
  useLocalizedUrl: (url: string) => url,
}));

jest.mock("LLD/features/AnalyticsOptInPrompt/hooks/useCommonLogic", () => ({
  useAnalyticsOptInPrompt: jest.fn(() => ({
    analyticsOptInPromptProps: {},
    isFeatureFlagsAnalyticsPrefDisplayed: false,
    openAnalyticsOptInPrompt: jest.fn(),
    onSubmit: jest.fn(),
  })),
}));

jest.mock("LLD/features/LedgerSyncEntryPoints/hooks/useActivationDrawer", () => ({
  useActivationDrawer: jest.fn(() => ({
    openDrawer: jest.fn(),
    closeDrawer: jest.fn(),
  })),
}));

const renderWithDeviceOnboarding = (params: Record<string, boolean>, lazyOnboarding = false) =>
  renderHook(() => useWelcomeViewModel(), {
    initialState: {
      settings: { ...INITIAL_STATE, hasCompletedOnboarding: false },
      ...withFlagOverrides({
        lwdWallet40: { enabled: true, params: { lazyOnboarding } },
        deviceOnboarding: { enabled: true, params },
      }),
    },
  });

const mockedUseNavigate = useNavigate as jest.MockedFunction<typeof useNavigate>;

describe("useWelcomeViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseNavigate.mockReturnValue(mockNavigate);
  });

  describe("navigation effect when onboarding is completed", () => {
    it('should navigate to "/" when lazy onboarding and no onboarded/seen device', () => {
      renderHook(() => useWelcomeViewModel(), {
        initialState: {
          settings: {
            ...INITIAL_STATE,
            hasCompletedOnboarding: true,
          },
          ...withFlagOverrides({
            lwdWallet40: {
              enabled: true,
              params: { lazyOnboarding: true },
            },
          }),
        },
      });

      expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
    });

    it('should navigate to "/onboarding/select-device" when lazy onboarding but user has a seen device', () => {
      renderHook(() => useWelcomeViewModel(), {
        initialState: {
          settings: {
            ...INITIAL_STATE,
            hasCompletedOnboarding: true,
            lastSeenDevice: AFTER_ONBOARDING_STATE.lastSeenDevice,
          },
          ...withFlagOverrides({
            lwdWallet40: {
              enabled: true,
              params: { lazyOnboarding: true },
            },
          }),
        },
      });

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device", { replace: true });
    });

    it('should navigate to "/onboarding/select-device" when shouldUseLazyOnboarding is false and onboarding completed', () => {
      renderHook(() => useWelcomeViewModel(), {
        initialState: {
          settings: {
            ...INITIAL_STATE,
            hasCompletedOnboarding: true,
          },
          ...withFlagOverrides({
            lwdWallet40: { enabled: true, params: { lazyOnboarding: false } },
          }),
        },
      });

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device", { replace: true });
    });

    it("should open the connect screen without showing the welcome screen when the new device onboarding is on", () => {
      const { result } = renderHook(() => useWelcomeViewModel(), {
        initialState: {
          settings: { ...INITIAL_STATE, hasCompletedOnboarding: true },
          ...withFlagOverrides({
            lwdWallet40: { enabled: true, params: { lazyOnboarding: false } },
            deviceOnboarding: { enabled: true, params: { connectSeededDevice: true } },
          }),
        },
      });

      expect(result.current.isRedirecting).toBe(true);
      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/device-onboarding", { replace: true });
    });

    it("should show the welcome screen when the onboarding is not done", () => {
      const { result } = renderWithDeviceOnboarding({ connectSeededDevice: true });

      expect(result.current.isRedirecting).toBe(false);
    });
  });

  describe("handleGetStarted with lazy onboarding", () => {
    it('should set hasCompletedOnboarding to true and navigate to "/" when lazy onboarding is enabled', () => {
      const { result, store } = renderHook(() => useWelcomeViewModel(), {
        initialState: {
          settings: {
            ...INITIAL_STATE,
            hasCompletedOnboarding: false,
          },
          ...withFlagOverrides({
            lwdWallet40: {
              enabled: true,
              params: { lazyOnboarding: true },
            },
          }),
        },
      });

      act(() => {
        result.current.handleGetStarted();
      });

      expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });

    it('should navigate to "/onboarding/select-device" when lazy onboarding is disabled', () => {
      const { result } = renderHook(() => useWelcomeViewModel(), {
        initialState: {
          settings: {
            ...INITIAL_STATE,
            hasCompletedOnboarding: false,
          },
          ...withFlagOverrides({
            lwdWallet40: { enabled: true, params: { lazyOnboarding: false } },
          }),
        },
      });

      act(() => {
        result.current.handleGetStarted();
      });

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device");
    });
  });

  describe("handleGetStarted with the new device onboarding", () => {
    it("should open the connect screen when connectSeededDevice is on", () => {
      const { result } = renderWithDeviceOnboarding({ connectSeededDevice: true });

      act(() => {
        result.current.handleGetStarted();
      });

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/device-onboarding");
    });

    it("should open the connect screen when only connectUnseededDevice is on", () => {
      const { result } = renderWithDeviceOnboarding({ connectUnseededDevice: true });

      act(() => {
        result.current.handleGetStarted();
      });

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/device-onboarding");
    });

    it("should open the connect screen instead of skipping the onboarding with lazy onboarding", () => {
      const { result, store } = renderWithDeviceOnboarding({ connectSeededDevice: true }, true);

      act(() => {
        result.current.handleGetStarted();
      });

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/device-onboarding");
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
    });

    it("should keep the device selection when no device can enter the new onboarding", () => {
      const { result } = renderWithDeviceOnboarding({});

      act(() => {
        result.current.handleGetStarted();
      });

      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device");
    });
  });

  describe("handleBuyNew", () => {
    it("opens the Reborn URL", () => {
      const { result } = renderHook(() => useWelcomeViewModel(), {
        initialState: {
          settings: {
            ...INITIAL_STATE,
          },
        },
      });

      act(() => {
        result.current.handleBuyNew();
      });

      expect(openURL).toHaveBeenCalledWith(urls.reborn);
    });
  });
});
