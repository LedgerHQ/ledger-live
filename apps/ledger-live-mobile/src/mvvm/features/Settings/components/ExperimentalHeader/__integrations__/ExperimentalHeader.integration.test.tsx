import React from "react";
import Config from "react-native-config";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { rejections } from "~/logic/debugReject";
import ExperimentalHeader from "LLM/features/Settings/screens/Experimental/ExperimentalHeader";

const mockNavigate = jest.fn();
const mockUseExperimental = jest.fn(() => false);
const mockEnabledExperimentalFeatures = jest.fn<string[], []>(() => []);

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock("~/experimental", () => ({
  ...jest.requireActual("~/experimental"),
  useExperimental: () => mockUseExperimental(),
  enabledExperimentalFeatures: () => mockEnabledExperimentalFeatures(),
}));

type RenderHeaderOptions = {
  newSettings?: boolean;
  flagsBannerVisible?: boolean;
  hideExperimentalHeader?: boolean;
};

function renderHeader({
  newSettings = true,
  flagsBannerVisible = false,
  hideExperimentalHeader = false,
}: RenderHeaderOptions = {}) {
  return render(<ExperimentalHeader />, {
    overrideInitialState: withFlagOverrides({ newSettings: { enabled: newSettings } }, state => ({
      ...state,
      appstate: { ...state.appstate, debugMenuVisible: false },
      featureFlags: { ...state.featureFlags, bannerVisible: flagsBannerVisible },
      settings: { ...state.settings, hideExperimentalHeader },
    })),
  });
}

describe("ExperimentalHeader", () => {
  const initialMock = Config.MOCK;

  beforeEach(() => {
    mockNavigate.mockClear();
    mockUseExperimental.mockReturnValue(false);
    mockEnabledExperimentalFeatures.mockReturnValue([]);
    Config.MOCK = undefined;
  });

  afterAll(() => {
    Config.MOCK = initialMock;
  });

  it("shows the flags header when overridden and navigates to DebugFeatureFlags", async () => {
    const { user } = renderHeader({ flagsBannerVisible: true });

    await user.press(await screen.findByTestId("experimental-header-flags"));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Base, {
      screen: NavigatorName.Settings,
      params: { screen: ScreenName.DebugFeatureFlags },
    });
  });

  it("hides the banner when no header state is active or hideExperimentalHeader is set", () => {
    renderHeader();
    expect(screen.queryByTestId("experimental-header-flags")).toBeNull();

    mockUseExperimental.mockReturnValue(true);
    renderHeader({ hideExperimentalHeader: true });
    expect(screen.queryByTestId("experimental-header-experimental")).toBeNull();
  });

  it.each([
    { envs: ["MANAGER_DEV_MODE"], section: "developer" },
    { envs: ["ENABLE_NETWORK_LOGS"], section: "debug" },
  ])("opens $section and unlocks debugMenuVisible on press", async ({ envs, section }) => {
    mockUseExperimental.mockReturnValue(true);
    mockEnabledExperimentalFeatures.mockReturnValue(envs);
    const { user, store } = renderHeader();

    await user.press(await screen.findByTestId("experimental-header-experimental"));

    expect(store.getState().appstate.debugMenuVisible).toBe(true);
    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Base, {
      screen: NavigatorName.Settings,
      params: { screen: ScreenName.SettingsSection, params: { section } },
    });
  });

  it("uses the legacy header and ignores hideExperimentalHeader when newSettings is off", async () => {
    mockUseExperimental.mockReturnValue(true);
    const { user, store } = renderHeader({ newSettings: false, hideExperimentalHeader: true });

    await user.press(await screen.findByText(/Experimental/i));

    expect(store.getState().appstate.debugMenuVisible).toBe(false);
    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Base, {
      screen: NavigatorName.Settings,
      params: { screen: ScreenName.ExperimentalSettings },
    });
  });

  it("triggers rejections.next when pressing the MOCK header", async () => {
    Config.MOCK = "1";
    const nextSpy = jest.spyOn(rejections, "next").mockImplementation(() => undefined);
    try {
      const { user } = renderHeader();
      await user.press(await screen.findByTestId("experimental-header-mock"));
      expect(nextSpy).toHaveBeenCalledTimes(1);
    } finally {
      nextSpy.mockRestore();
    }
  });
});
