import { RefObject, useCallback, useRef, useState } from "react";
import type WebView from "react-native-webview";
import Config from "react-native-config";
import { webviewLogStore } from "~/e2e/webviewLogStore";

export const MAX_CONTENT_PROCESS_RELOADS = 3;

type Params = {
  webviewRef: RefObject<WebView | null>;
  manifestId: string;
  manifestUrl: string;
};

/** @see https://github.com/react-native-webview/react-native-webview/blob/master/docs/Reference.md#oncontentprocessdidterminate */
export function useContentProcessTerminationRecovery({
  webviewRef,
  manifestId,
  manifestUrl,
}: Params) {
  const reloadCount = useRef(0);
  const [hasExhaustedReloads, setHasExhaustedReloads] = useState(false);

  const onContentProcessDidTerminate = useCallback(() => {
    if (Config.DETOX) {
      webviewLogStore.addLoadError({
        timestamp: new Date().toISOString(),
        source: "WalletAPIWebview",
        message: "WebView content process terminated",
        details: `manifestId=${manifestId} url=${manifestUrl} reloads=${reloadCount.current}`,
      });
    }
    if (reloadCount.current >= MAX_CONTENT_PROCESS_RELOADS) {
      setHasExhaustedReloads(true);
      return;
    }
    reloadCount.current += 1;
    webviewRef.current?.reload();
  }, [webviewRef, manifestId, manifestUrl]);

  const retryAfterExhaustedReloads = useCallback(() => {
    reloadCount.current = 0;
    setHasExhaustedReloads(false);
  }, []);

  return { onContentProcessDidTerminate, hasExhaustedReloads, retryAfterExhaustedReloads };
}
