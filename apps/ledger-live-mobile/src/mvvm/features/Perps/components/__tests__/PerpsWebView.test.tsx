import React from "react";
import { Platform, StyleSheet } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { render, screen } from "@tests/test-renderer";
import { PerpsWebView } from "../PerpsWebView/PerpsWebView";
import type { PerpsWebviewInputs } from "../../screens/PerpsLiveApp/usePerpsLiveAppViewModel";

jest.mock("~/components/Web3AppWebview", () => ({
  Web3AppWebview: () => null,
}));

jest.mock("~/components/WebPlatformPlayer/CustomHandlers", () => ({
  useDeeplinkCustomHandlers: () => ({}),
}));

const manifest = { id: "perps-live-app", name: "Perps" } as LiveAppManifest;
const inputs: PerpsWebviewInputs = {
  source: "ledger-live",
  devMode: "false",
  theme: "dark",
  lang: "en",
  locale: "en-US",
  countryLocale: "US",
  currencyTicker: "USD",
  OS: "ios",
  platform: "LLM",
  shareAnalytics: "false",
  hasSeenAnalyticsOptInPrompt: "true",
};

const renderWebView = () =>
  render(
    <SafeAreaInsetsContext.Provider value={{ top: 47, right: 0, bottom: 34, left: 0 }}>
      <PerpsWebView manifest={manifest} setWebviewState={jest.fn()} inputs={inputs} accounts={[]} />
    </SafeAreaInsetsContext.Provider>,
  );

const getContainerPaddingBottom = () =>
  StyleSheet.flatten(screen.getByTestId("perps-webview-container").props.style).paddingBottom;

describe("PerpsWebView", () => {
  const platform = Platform.OS;

  afterEach(() => {
    Platform.OS = platform;
  });

  it("lets the live app draw under the home indicator on iOS", () => {
    Platform.OS = "ios";

    renderWebView();

    expect(getContainerPaddingBottom()).toBeUndefined();
  });

  it("keeps the bottom safe area on Android", () => {
    Platform.OS = "android";

    renderWebView();

    expect(getContainerPaddingBottom()).toBe(34);
  });
});
