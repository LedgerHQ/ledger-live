import Config from "react-native-config";
import type WebView from "react-native-webview";
import { act, renderHook } from "@tests/test-renderer";
import { webviewLogStore } from "../../e2e/webviewLogStore";
import {
  MAX_CONTENT_PROCESS_RELOADS,
  useContentProcessTerminationRecovery,
} from "./useContentProcessTerminationRecovery";

const renderRecoveryHook = () => {
  const reload = jest.fn();
  const webviewRef = { current: { reload } as unknown as WebView };
  const { result } = renderHook(() =>
    useContentProcessTerminationRecovery({
      webviewRef,
      manifestId: "earn",
      manifestUrl: "https://earn.example.com",
    }),
  );
  return { result, reload };
};

describe("useContentProcessTerminationRecovery", () => {
  afterEach(() => {
    Object.assign(Config, { DETOX: undefined });
    webviewLogStore.clear();
  });

  it("reloads the webview when its content process terminates", () => {
    const { result, reload } = renderRecoveryHook();

    act(() => result.current.onContentProcessDidTerminate());

    expect(reload).toHaveBeenCalledTimes(1);
    expect(result.current.hasExhaustedReloads).toBe(false);
  });

  it("stops reloading and reports exhaustion after the reload budget is spent", () => {
    const { result, reload } = renderRecoveryHook();

    for (let i = 0; i <= MAX_CONTENT_PROCESS_RELOADS; i++) {
      act(() => result.current.onContentProcessDidTerminate());
    }

    expect(reload).toHaveBeenCalledTimes(MAX_CONTENT_PROCESS_RELOADS);
    expect(result.current.hasExhaustedReloads).toBe(true);
  });

  it("restores the reload budget on retry", () => {
    const { result, reload } = renderRecoveryHook();
    for (let i = 0; i <= MAX_CONTENT_PROCESS_RELOADS; i++) {
      act(() => result.current.onContentProcessDidTerminate());
    }

    act(() => result.current.retryAfterExhaustedReloads());
    act(() => result.current.onContentProcessDidTerminate());

    expect(result.current.hasExhaustedReloads).toBe(false);
    expect(reload).toHaveBeenCalledTimes(MAX_CONTENT_PROCESS_RELOADS + 1);
  });

  it("records the termination in the e2e webview log store under Detox", () => {
    Object.assign(Config, { DETOX: "1" });
    const { result } = renderRecoveryHook();

    act(() => result.current.onContentProcessDidTerminate());

    expect(webviewLogStore.getLoadErrors()).toEqual([
      expect.objectContaining({
        source: "WalletAPIWebview",
        message: "WebView content process terminated",
        details: "manifestId=earn url=https://earn.example.com reloads=0",
      }),
    ]);
  });

  it("does not record the termination outside Detox", () => {
    const { result } = renderRecoveryHook();

    act(() => result.current.onContentProcessDidTerminate());

    expect(webviewLogStore.getLoadErrors()).toEqual([]);
  });
});
