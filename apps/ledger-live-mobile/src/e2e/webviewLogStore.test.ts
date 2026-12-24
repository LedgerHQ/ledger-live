import { webviewLogStore, type WebviewNetworkLog } from "./webviewLogStore";

const QUOTE_URL = "https://swap.ledger.com/v5/quote?amountFrom=1";

function startLog(id: string, url = QUOTE_URL, startedAt = "2026-12-23T10:00:00.000Z") {
  return {
    phase: "start",
    id,
    pageId: id.split("-")[0],
    timestamp: startedAt,
    startedAt,
    method: "GET",
    url,
    transport: "fetch",
  } satisfies WebviewNetworkLog;
}

function endLog(id: string, result: Partial<WebviewNetworkLog>, url = QUOTE_URL) {
  return {
    phase: "end",
    id,
    timestamp: "2026-12-23T10:00:01.000Z",
    startedAt: "2026-12-23T10:00:00.000Z",
    method: "GET",
    url,
    transport: "fetch",
    duration: 1000,
    ...result,
  } satisfies WebviewNetworkLog;
}

describe("webviewLogStore network logs", () => {
  beforeEach(() => webviewLogStore.clear());
  afterEach(() => jest.useRealTimers());

  it("reports a started request without an end as pending with its age at dump time", () => {
    webviewLogStore.addNetworkLog(startLog("p-1"));

    jest.useFakeTimers().setSystemTime(Date.parse("2026-12-23T10:00:30.000Z"));

    expect(webviewLogStore.getNetworkLogs()).toEqual([
      { ...startLog("p-1"), phase: "pending", duration: 30_000 },
    ]);
  });

  it("replaces the pending request with its end entry once it finishes", () => {
    webviewLogStore.addNetworkLog(startLog("p-1"));
    webviewLogStore.addNetworkLog(endLog("p-1", { status: 200 }));

    expect(webviewLogStore.getNetworkLogs()).toEqual([endLog("p-1", { status: 200 })]);
  });

  it("keeps aborted requests as end entries with their outcome", () => {
    const aborted = endLog("p-1", { outcome: "aborted", failureText: "Aborted: signal" });
    webviewLogStore.addNetworkLog(startLog("p-1"));
    webviewLogStore.addNetworkLog(aborted);

    expect(webviewLogStore.getNetworkLogs()).toEqual([aborted]);
  });

  it("lists pending requests before finished ones, newest first", () => {
    webviewLogStore.addNetworkLog(endLog("p-0", { status: 200 }));
    webviewLogStore.addNetworkLog(startLog("p-1"));
    webviewLogStore.addNetworkLog(startLog("p-2"));

    const ids = webviewLogStore.getNetworkLogs().map(log => [log.id, log.phase]);

    expect(ids).toEqual([
      ["p-2", "pending"],
      ["p-1", "pending"],
      ["p-0", "end"],
    ]);
  });

  it("drops start entries for noise urls", () => {
    webviewLogStore.addNetworkLog(startLog("p-1", "https://cdn.segment.com/analytics.js"));

    expect(webviewLogStore.getNetworkLogs()).toEqual([]);
  });

  it("does not spend the finished-request buffer on start entries", () => {
    for (let i = 0; i < 500; i++) {
      webviewLogStore.addNetworkLog(endLog(`done-${i}`, { status: 200 }));
    }
    for (let i = 0; i < 50; i++) {
      webviewLogStore.addNetworkLog(startLog(`open-${i}`));
    }

    const logs = webviewLogStore.getNetworkLogs();

    expect(logs.filter(log => log.phase === "end")).toHaveLength(500);
    expect(logs.filter(log => log.phase === "pending")).toHaveLength(50);
  });

  it("keeps only the newest 200 pending requests", () => {
    for (let i = 0; i < 201; i++) {
      webviewLogStore.addNetworkLog(startLog(`open-${i}`));
    }

    const ids = webviewLogStore.getNetworkLogs().map(log => log.id);

    expect(ids).toHaveLength(200);
    expect(ids).not.toContain("open-0");
    expect(ids[0]).toBe("open-200");
  });

  it("keeps legacy entries without id or phase", () => {
    const legacy = { timestamp: "t", method: "GET", url: QUOTE_URL, status: 200 };
    webviewLogStore.addNetworkLog(legacy);

    expect(webviewLogStore.getNetworkLogs()).toEqual([legacy]);
  });

  it("reports the pending requests of a closed page as abandoned", () => {
    webviewLogStore.addNetworkLog(startLog("p-1"));
    webviewLogStore.addNetworkLog(startLog("q-1"));

    jest.useFakeTimers().setSystemTime(Date.parse("2026-12-23T10:00:05.000Z"));
    webviewLogStore.closePage("p");

    expect(webviewLogStore.getNetworkLogs()).toEqual([
      expect.objectContaining({ id: "q-1", phase: "pending" }),
      {
        ...startLog("p-1"),
        phase: "end",
        timestamp: "2026-12-23T10:00:05.000Z",
        duration: 5000,
        outcome: "abandoned",
        failureText: "Page closed before the response",
      },
    ]);
  });

  it("leaves finished requests alone when their page closes", () => {
    webviewLogStore.addNetworkLog(startLog("p-1"));
    webviewLogStore.addNetworkLog(endLog("p-1", { status: 200 }));
    webviewLogStore.closePage("p");

    expect(webviewLogStore.getNetworkLogs()).toEqual([endLog("p-1", { status: 200 })]);
  });

  it("clears pending requests", () => {
    webviewLogStore.addNetworkLog(startLog("p-1"));
    webviewLogStore.clear();

    expect(webviewLogStore.getNetworkLogs()).toEqual([]);
  });
});
