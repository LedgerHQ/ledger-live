import { useCallback, useEffect, useState } from "react";
import {
  webviewLogStore,
  type WebviewNetworkLog,
  type WebviewPageStarted,
} from "./webviewLogStore";

export function useWebviewNetworkLog() {
  const [webview] = useState(() => ({}));

  useEffect(() => () => webviewLogStore.endPendingRequests(webview), [webview]);

  return useCallback(
    (entry: WebviewNetworkLog | WebviewPageStarted) =>
      webviewLogStore.addNetworkLog(entry, webview),
    [webview],
  );
}
