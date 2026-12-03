import React from "react";
import { Platform, StatusBar } from "react-native";
import { DarkTheme, ThemeProvider } from "@react-navigation/native";
import { render, screen } from "@tests/test-renderer";
import { useIsSplashScreenHidden } from "LLM/features/LaunchScreen/splashScreenVisibility";
import StyledStatusBar from "./StyledStatusBar";

jest.mock("LLM/features/LaunchScreen/splashScreenVisibility", () => ({
  useIsSplashScreenHidden: jest.fn(),
}));

const mockedUseIsSplashScreenHidden = jest.mocked(useIsSplashScreenHidden);

function renderedStatusBarProps() {
  return screen.UNSAFE_getByType(StatusBar).props;
}

describe("StyledStatusBar", () => {
  beforeEach(() => {
    mockedUseIsSplashScreenHidden.mockReturnValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("hides the status bar on Android while the splash screen is visible", () => {
    jest.replaceProperty(Platform, "OS", "android");
    mockedUseIsSplashScreenHidden.mockReturnValue(false);

    render(<StyledStatusBar />);

    expect(renderedStatusBarProps().hidden).toBe(true);
  });

  it("shows the status bar on Android once the splash screen is gone", () => {
    jest.replaceProperty(Platform, "OS", "android");

    render(<StyledStatusBar />);

    expect(renderedStatusBarProps().hidden).toBe(false);
  });

  it("never hides the status bar on iOS", () => {
    jest.replaceProperty(Platform, "OS", "ios");
    mockedUseIsSplashScreenHidden.mockReturnValue(false);

    render(<StyledStatusBar />);

    expect(renderedStatusBarProps().hidden).toBe(false);
  });

  it("uses light content in the dark theme", () => {
    render(
      <ThemeProvider value={DarkTheme}>
        <StyledStatusBar barStyle="dark-content" />
      </ThemeProvider>,
    );

    expect(renderedStatusBarProps().barStyle).toBe("light-content");
  });

  it("keeps the requested content style in the light theme", () => {
    render(<StyledStatusBar barStyle="dark-content" />);

    expect(renderedStatusBarProps().barStyle).toBe("dark-content");
  });
});
