import { renderHook } from "@tests/test-renderer";
import { useWebviewNetworkLog } from "./useWebviewNetworkLog";
import { webviewLogStore, type WebviewNetworkLog } from "./webviewLogStore";

function startLog(pageId: string): WebviewNetworkLog {
  return {
    phase: "start",
    id: `${pageId}-1`,
    pageId,
    timestamp: "2026-12-23T10:00:00.000Z",
    startedAt: "2026-12-23T10:00:00.000Z",
    method: "GET",
    url: "https://swap.ledger.com/v5/quote",
    transport: "fetch",
  };
}

function phasesById() {
  return webviewLogStore.getNetworkLogs().map(log => [log.id, log.phase, log.outcome]);
}

describe("useWebviewNetworkLog", () => {
  beforeEach(() => webviewLogStore.clear());

  it("keeps requests of the current page pending", () => {
    const { result } = renderHook(() => useWebviewNetworkLog(true));

    result.current(startLog("p"));

    expect(phasesById()).toEqual([["p-1", "pending", undefined]]);
  });

  it("abandons requests of the previous page when a new page logs", () => {
    const { result } = renderHook(() => useWebviewNetworkLog(true));

    result.current(startLog("p"));
    result.current(startLog("q"));

    expect(phasesById()).toEqual([
      ["q-1", "pending", undefined],
      ["p-1", "end", "abandoned"],
    ]);
  });

  it("abandons requests of the previous page when a new page starts without requests", () => {
    const { result } = renderHook(() => useWebviewNetworkLog(true));

    result.current(startLog("p"));
    result.current({ phase: "page", pageId: "q" });

    expect(phasesById()).toEqual([["p-1", "end", "abandoned"]]);
  });

  it("abandons requests of the current page when the WebView is hidden", () => {
    let isWebviewShown = true;
    const { result, rerender } = renderHook(() => useWebviewNetworkLog(isWebviewShown));

    result.current(startLog("p"));
    isWebviewShown = false;
    rerender({});

    expect(phasesById()).toEqual([["p-1", "end", "abandoned"]]);
  });

  it("abandons requests of the current page on unmount", () => {
    const { result, unmount } = renderHook(() => useWebviewNetworkLog(true));

    result.current(startLog("p"));
    unmount();

    expect(phasesById()).toEqual([["p-1", "end", "abandoned"]]);
  });

  it("leaves other WebViews' pending requests alone on unmount", () => {
    const first = renderHook(() => useWebviewNetworkLog(true));
    const second = renderHook(() => useWebviewNetworkLog(true));

    first.result.current(startLog("p"));
    second.result.current(startLog("q"));
    first.unmount();

    expect(phasesById()).toEqual([
      ["q-1", "pending", undefined],
      ["p-1", "end", "abandoned"],
    ]);
  });
});
