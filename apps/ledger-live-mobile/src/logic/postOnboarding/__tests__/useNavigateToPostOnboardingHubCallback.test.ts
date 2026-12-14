import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import { NavigatorName, ScreenName } from "~/const";
import { useNavigateToPostOnboardingHubCallback } from "../useNavigateToPostOnboardingHubCallback";

const mockNavigate = jest.fn();
const mockReset = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<typeof import("@react-navigation/native")>("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate, reset: mockReset }),
}));

const portfolioNavigation = {
  screen: NavigatorName.Main,
  params: {
    screen: NavigatorName.Portfolio,
    params: { screen: ScreenName.Portfolio },
  },
};

function stateWithWidget(onboardingWidgetEnabled: boolean) {
  return withFlagOverrides(
    { onboardingWidget: { enabled: onboardingWidgetEnabled } },
    (state: State): State => ({
      ...state,
      settings: { ...state.settings, hasBeenRedirectedToPostOnboarding: false },
    }),
  );
}

function renderNavigateHook(onboardingWidgetEnabled: boolean) {
  return renderHook(() => useNavigateToPostOnboardingHubCallback(), {
    overrideInitialState: stateWithWidget(onboardingWidgetEnabled),
  });
}

describe("useNavigateToPostOnboardingHubCallback", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("when the onboarding widget is enabled", () => {
    it("should open the hub drawer on the portfolio for a user action", () => {
      const { result, store } = renderNavigateHook(true);

      act(() => {
        result.current();
      });

      expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Base, portfolioNavigation);
      expect(store.getState().postOnboardingHubDrawer.isOpen).toBe(true);
      expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(false);
    });

    it("should only land on the portfolio after a device setup", () => {
      const { result, store } = renderNavigateHook(true);

      act(() => {
        result.current(false, { isAutomaticRedirect: true });
      });

      expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Base, portfolioNavigation);
      expect(store.getState().postOnboardingHubDrawer.isOpen).toBe(false);
    });

    it("should mark the post onboarding as redirected after a device setup", () => {
      const { result, store } = renderNavigateHook(true);

      act(() => {
        result.current(false, { isAutomaticRedirect: true });
      });

      expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(true);
    });

    it("should reset the navigation stack to the portfolio without opening the drawer after a device setup", () => {
      const { result, store } = renderNavigateHook(true);

      act(() => {
        result.current(true, { isAutomaticRedirect: true });
      });

      expect(mockReset).toHaveBeenCalledTimes(1);
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(store.getState().postOnboardingHubDrawer.isOpen).toBe(false);
      expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(true);
    });
  });

  describe("when the onboarding widget is disabled", () => {
    it("should navigate to the post onboarding hub screen after a device setup", () => {
      const { result, store } = renderNavigateHook(false);

      act(() => {
        result.current(false, { isAutomaticRedirect: true });
      });

      expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Base, {
        screen: NavigatorName.PostOnboarding,
        params: { screen: ScreenName.PostOnboardingHub },
      });
      expect(store.getState().postOnboardingHubDrawer.isOpen).toBe(false);
      expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(false);
    });
  });
});
