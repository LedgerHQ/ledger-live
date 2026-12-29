import React from "react";
import { StatusBar } from "react-native";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { render } from "@tests/test-renderer";
import StyledStatusBar from "./StyledStatusBar";

const REMOVED_STATUS_BAR_PROPS = [
  "translucent",
  "backgroundColor",
  "networkActivityIndicatorVisible",
];

function renderStatusBarProps(theme: typeof DefaultTheme, ui: React.ReactElement) {
  const { UNSAFE_getByType } = render(<ThemeProvider value={theme}>{ui}</ThemeProvider>);
  return UNSAFE_getByType(StatusBar).props;
}

describe("StyledStatusBar", () => {
  it("uses light content on the dark theme", () => {
    const props = renderStatusBarProps(DarkTheme, <StyledStatusBar barStyle="dark-content" />);

    expect(props.barStyle).toBe("light-content");
  });

  it("keeps the requested bar style on the light theme", () => {
    const props = renderStatusBarProps(DefaultTheme, <StyledStatusBar barStyle="dark-content" />);

    expect(props.barStyle).toBe("dark-content");
  });

  it("animates bar changes by default", () => {
    const props = renderStatusBarProps(DefaultTheme, <StyledStatusBar />);

    expect(props.animated).toBe(true);
  });

  it("passes none of the props React Native 0.88 removed", () => {
    const props = renderStatusBarProps(DefaultTheme, <StyledStatusBar />);

    REMOVED_STATUS_BAR_PROPS.forEach(prop => expect(props).not.toHaveProperty(prop));
  });
});
