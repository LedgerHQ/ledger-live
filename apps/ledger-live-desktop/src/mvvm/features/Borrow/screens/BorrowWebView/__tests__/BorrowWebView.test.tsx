import React from "react";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { startBorrowLifecycleMonitoring } from "@ledgerhq/transaction-observability";
import { useDeeplinkCustomHandlers } from "~/renderer/components/WebPlatformPlayer/CustomHandlers";
import { BorrowWebView } from "../BorrowWebView";
import type { LiveAppWebviewInputs } from "LLD/hooks/useLiveAppWebviewInputs";

jest.mock("~/renderer/components/WebPlatformPlayer/TopBar", () => ({
  TopBar: () => <div data-testid="borrow-top-bar" />,
}));

jest.mock("~/renderer/components/Web3AppWebview", () => ({
  Web3AppWebview: ({ onStateChange }: { onStateChange: (state: unknown) => void }) => {
    onStateChange({
      url: "https://borrow.example",
      canGoBack: false,
      canGoForward: false,
      title: "Borrow",
      loading: false,
      isAppUnavailable: false,
    });
    return <div data-testid="borrow-web3app-webview" />;
  },
}));

jest.mock("@ledgerhq/transaction-observability", () => ({
  ...jest.requireActual("@ledgerhq/transaction-observability"),
  startBorrowLifecycleMonitoring: jest.fn(),
}));

jest.mock("~/renderer/components/WebPlatformPlayer/CustomHandlers", () => ({
  useDeeplinkCustomHandlers: jest.fn().mockReturnValue({}),
}));

const manifest = { id: "borrow", url: "https://borrow.example" } as LiveAppManifest;
const inputs = {
  devMode: "false",
  theme: "dark",
  lang: "en",
  locale: "en-US",
  countryLocale: "US",
  currencyTicker: "USD",
  OS: "web",
  platform: "LLD",
  discreetMode: "false",
} as LiveAppWebviewInputs;

const defaultProps = {
  manifest,
  inputs,
  webviewAPIRef: { current: null },
  webviewState: {
    url: "",
    canGoBack: false,
    canGoForward: false,
    title: "",
    loading: false,
    isAppUnavailable: false,
  },
  onStateChange: jest.fn(),
};

describe("BorrowWebView", () => {
  it("renders top bar when dev tools are enabled", () => {
    render(<BorrowWebView {...defaultProps} enablePlatformDevTools />);

    expect(screen.getByTestId("borrow-top-bar")).toBeVisible();
    expect(screen.getByTestId("borrow-web3app-webview")).toBeVisible();
    expect(jest.mocked(useDeeplinkCustomHandlers)).toHaveBeenCalled();
  });

  it("does not render top bar when dev tools are disabled", () => {
    render(<BorrowWebView {...defaultProps} enablePlatformDevTools={false} />);

    expect(screen.queryByTestId("borrow-top-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("borrow-web3app-webview")).toBeVisible();
  });

  it("reports the previous session as abandoned when a new session remounts the webview", () => {
    const closeFirstSession = jest.fn();
    jest.mocked(startBorrowLifecycleMonitoring).mockReturnValueOnce(closeFirstSession);
    const initialState = withFlagOverrides({ borrowTxLifecycleMonitoring: { enabled: true } });

    const { rerender } = render(
      <BorrowWebView key="first-open" {...defaultProps} enablePlatformDevTools={false} />,
      { initialState },
    );
    rerender(<BorrowWebView key="first-open" {...defaultProps} enablePlatformDevTools={false} />);
    expect(closeFirstSession).not.toHaveBeenCalled();

    rerender(<BorrowWebView key="second-open" {...defaultProps} enablePlatformDevTools={false} />);

    expect(closeFirstSession).toHaveBeenCalledTimes(1);
    expect(jest.mocked(startBorrowLifecycleMonitoring)).toHaveBeenLastCalledWith(
      "desktop",
      "borrow",
      true,
    );
  });
});
