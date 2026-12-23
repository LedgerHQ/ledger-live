import { useCallback, useEffect, useRef } from "react";
import { webviewLogStore, type WebviewNetworkLog } from "./webviewLogStore";

/** Logs one WebView's requests; closes pages it no longer shows. */
export function useWebviewNetworkLog(): (entry: WebviewNetworkLog) => void {
  const currentPageId = useRef<string | undefined>(undefined);

  useEffect(
    () => () => {
      if (currentPageId.current) webviewLogStore.closePage(currentPageId.current);
    },
    [],
  );

  return useCallback((entry: WebviewNetworkLog) => {
    const previousPageId = currentPageId.current;
    if (entry.pageId && entry.pageId !== previousPageId) {
      if (previousPageId) webviewLogStore.closePage(previousPageId);
      currentPageId.current = entry.pageId;
    }
    webviewLogStore.addNetworkLog(entry);
  }, []);
}
