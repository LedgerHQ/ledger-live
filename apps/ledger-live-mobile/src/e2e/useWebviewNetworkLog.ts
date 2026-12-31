import { useCallback, useEffect, useRef } from "react";
import { webviewLogStore, type WebviewNetworkLog } from "./webviewLogStore";

export interface WebviewPageStart {
  phase: "page";
  pageId: string;
}

export type WebviewNetworkMessage = WebviewNetworkLog | WebviewPageStart;

/** Logs one WebView's requests; closes pages it no longer shows. */
export function useWebviewNetworkLog(
  isWebviewShown: boolean,
): (message: WebviewNetworkMessage) => void {
  const currentPageId = useRef<string | undefined>(undefined);

  const closeCurrentPage = useCallback(() => {
    if (currentPageId.current) webviewLogStore.closePage(currentPageId.current);
    currentPageId.current = undefined;
  }, []);

  useEffect(() => {
    if (!isWebviewShown) closeCurrentPage();
  }, [isWebviewShown, closeCurrentPage]);

  useEffect(() => closeCurrentPage, [closeCurrentPage]);

  return useCallback(
    (message: WebviewNetworkMessage) => {
      if (message.pageId && message.pageId !== currentPageId.current) {
        closeCurrentPage();
        currentPageId.current = message.pageId;
      }
      if (message.phase !== "page") webviewLogStore.addNetworkLog(message);
    },
    [closeCurrentPage],
  );
}
