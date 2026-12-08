import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import { act, renderHook } from "tests/testSetup";
import { track } from "@shared/analytics";
import { openURL } from "~/renderer/linking";
import { INITIAL_STATE } from "~/renderer/reducers/settings";
import { EntryPoint } from "LLD/features/AnalyticsOptInPrompt/types/AnalyticsOptInPromptNavigator";
import type { AnalyticsOptInScreenHostProps } from "../../types";
import { useAnalyticsOptInScreenViewModel } from "../useAnalyticsOptInScreenViewModel";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

jest.mock("LLD/features/AnalyticsOptInPrompt/hooks/useCommonLogic", () => ({
  useAnalyticsOptInPrompt: jest.fn(() => ({
    shouldWeTrack: true,
  })),
}));

const renderViewModel = (
  props: Omit<AnalyticsOptInScreenHostProps, "entryPoint"> &
    Partial<Pick<AnalyticsOptInScreenHostProps, "entryPoint">>,
) =>
  renderHook(
    () =>
      useAnalyticsOptInScreenViewModel({
        entryPoint: EntryPoint.onboarding,
        ...props,
      }),
    {
      initialState: {
        settings: INITIAL_STATE,
        settingsPrivacy: settingsPrivacyInitialState,
      },
    },
  );

describe("useAnalyticsOptInScreenViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should apply accept all consent and close the screen", () => {
    const onClose = jest.fn();
    const onSubmit = jest.fn();

    const { result, store } = renderViewModel({
      isOpened: true,
      onClose,
      onSubmit,
    });

    act(() => {
      result.current.handleAcceptAll();
    });

    const privacy = store.getState().settingsPrivacy;
    expect(privacy.analytics).toBe(true);
    expect(privacy.personalizedRecommendations).toBe(true);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "Accept all",
        page: "Analytics opt-in prompt main",
        flow: "consent onboarding",
        entryPoint: "Onboarding",
      }),
      { mandatory: true },
    );
    expect(track).not.toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        variant: expect.anything(),
      }),
      expect.anything(),
    );
  });

  it("should apply refuse all consent and close the screen", () => {
    const onClose = jest.fn();
    const onSubmit = jest.fn();

    const { result, store } = renderViewModel({
      isOpened: true,
      onClose,
      onSubmit,
    });

    act(() => {
      result.current.handleRefuseAll();
    });

    const privacy = store.getState().settingsPrivacy;
    expect(privacy.analytics).toBe(false);
    expect(privacy.personalizedRecommendations).toBe(false);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should open preferences step and confirm custom toggles", () => {
    const onClose = jest.fn();
    const onSubmit = jest.fn();

    const { result, store } = renderViewModel({
      isOpened: true,
      onClose,
      onSubmit,
    });

    act(() => {
      result.current.handleOpenPreferences();
    });
    expect(result.current.step).toBe("preferences");
    expect(result.current.isPreferencesDialogOpen).toBe(true);

    act(() => {
      result.current.setDraftShareAnalytics(true);
      result.current.setDraftSharePersonalized(false);
    });

    act(() => {
      result.current.applyPreferences();
    });

    const privacy = store.getState().settingsPrivacy;
    expect(privacy.analytics).toBe(true);
    expect(privacy.personalizedRecommendations).toBe(false);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should close the screen when user goes back from main step", () => {
    const onClose = jest.fn();

    const { result } = renderViewModel({
      isOpened: true,
      onClose,
    });

    act(() => {
      result.current.handlePrevious();
    });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "Previous",
      }),
      { mandatory: true },
    );
  });

  it("should return to main step when user goes back from preferences", () => {
    const onClose = jest.fn();

    const { result } = renderViewModel({
      isOpened: true,
      onClose,
    });

    act(() => {
      result.current.handleOpenPreferences();
    });
    expect(result.current.step).toBe("preferences");
    expect(result.current.isPreferencesDialogOpen).toBe(true);

    act(() => {
      result.current.handleBackFromPreferences();
    });
    expect(result.current.isPreferencesDialogOpen).toBe(false);
    expect(result.current.step).toBe("preferences");

    act(() => {
      result.current.handlePreferencesDialogClosed();
    });

    expect(result.current.step).toBe("main");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("should open tracking policy from main step", () => {
    const { result } = renderViewModel({
      isOpened: true,
      onClose: jest.fn(),
    });

    act(() => {
      result.current.handleOpenTrackingPolicy();
    });

    expect(openURL).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "Learn more link",
      }),
      { mandatory: true },
    );
  });
});
