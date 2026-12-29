import { renderHook } from "@testing-library/react-native";
import {
  E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT,
  E2E_WEBVIEW_NETWORK_LOG_TYPE,
} from "./webviewNetworkLogCapture";
import { webviewLogStore } from "./webviewLogStore";
import { useWebviewNetworkLog } from "./useWebviewNetworkLog";

const STAKES_URL = "https://earn.example.com/v1/stakes";
const REWARDS_URL = "https://earn.example.com/v1/rewards";
const PAGE_CLOSED = "Page closed before the response";

const neverAnswers = () => jest.fn(() => new Promise(() => {}));

class FakeXHR {
  status = 0;
  readyState = 0;
  private readonly listeners: Record<string, Array<() => void>> = {};
  open(_method: string, _url: string) {
    this.readyState = 1;
    this.status = 0;
  }
  send() {}
  addEventListener(name: string, listener: () => void) {
    (this.listeners[name] ??= []).push(listener);
  }
  emit(name: string) {
    this.readyState = 4;
    this.status = name === "load" ? 200 : 0;
    this.listeners[name].forEach(listener => listener());
  }
}

function loadPage(fetch: jest.Mock = jest.fn(), webview: object = {}) {
  class PageXHR extends FakeXHR {
    open(method: string, url: string) {
      super.open(method, url);
    }
    send() {}
  }
  const page = {
    fetch,
    XMLHttpRequest: PageXHR,
    ReactNativeWebView: {
      postMessage: (message: string) => {
        const { type, payload } = JSON.parse(message);
        if (type === E2E_WEBVIEW_NETWORK_LOG_TYPE) webviewLogStore.addNetworkLog(payload, webview);
      },
    },
  };
  new Function("window", "console", E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT)(page, {});
  return page;
}

function sendXHR(page: ReturnType<typeof loadPage>) {
  const xhr = new page.XMLHttpRequest();
  xhr.open("GET", STAKES_URL);
  xhr.send();
  return xhr;
}

describe("webview network capture", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-23T02:25:16.000Z") });
    webviewLogStore.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("reports a fetch that never answers as pending, with its age", () => {
    const page = loadPage(neverAnswers());

    page.fetch(STAKES_URL);
    jest.setSystemTime(new Date("2026-12-23T02:26:16.000Z"));

    expect(webviewLogStore.getNetworkLogs()).toEqual([
      expect.objectContaining({ url: STAKES_URL, pending: true, ageMs: 60_000 }),
    ]);
  });

  it("replaces the pending entry once a fetch answers", async () => {
    const page = loadPage(jest.fn().mockResolvedValue({ status: 200 }));

    await page.fetch(STAKES_URL);

    const logs = webviewLogStore.getNetworkLogs();
    expect(logs).toEqual([expect.objectContaining({ url: STAKES_URL, status: 200 })]);
    expect(logs[0].pending).toBeUndefined();
  });

  it("replaces the pending entry once a fetch fails", async () => {
    const page = loadPage(jest.fn().mockRejectedValue(new Error("Fetch is aborted")));

    await expect(page.fetch(STAKES_URL)).rejects.toThrow("Fetch is aborted");

    const logs = webviewLogStore.getNetworkLogs();
    expect(logs).toEqual([expect.objectContaining({ failureText: "Fetch is aborted" })]);
    expect(logs[0].pending).toBeUndefined();
  });

  it("reports an XHR as pending until it loads", () => {
    const xhr = sendXHR(loadPage());
    expect(webviewLogStore.getNetworkLogs()).toEqual([expect.objectContaining({ pending: true })]);

    xhr.emit("load");

    expect(webviewLogStore.getNetworkLogs()).toEqual([
      expect.not.objectContaining({ pending: true }),
    ]);
  });

  it.each(["error", "abort", "timeout"])("records an XHR %s as a failure", failure => {
    const xhr = sendXHR(loadPage());

    xhr.emit(failure);

    expect(webviewLogStore.getNetworkLogs()).toEqual([
      expect.objectContaining({ failureText: `XHR ${failure}` }),
    ]);
  });

  it("keeps the pending requests of two pages apart", () => {
    loadPage(neverAnswers()).fetch(STAKES_URL);
    loadPage(neverAnswers()).fetch(STAKES_URL);

    expect(webviewLogStore.getNetworkLogs()).toHaveLength(2);
  });

  it("keeps the result of a request when its XHR is reused", () => {
    const xhr = sendXHR(loadPage());
    xhr.emit("load");

    xhr.open("GET", REWARDS_URL);
    xhr.send();
    xhr.emit("abort");

    const logs = webviewLogStore.getNetworkLogs();
    expect(logs).toEqual([
      expect.objectContaining({ url: REWARDS_URL, failureText: "XHR abort" }),
      expect.objectContaining({ url: STAKES_URL, status: 200 }),
    ]);
    expect(logs[1].failureText).toBeUndefined();
  });

  it("ends a request whose XHR is reopened before the response", () => {
    const xhr = sendXHR(loadPage());

    xhr.open("GET", REWARDS_URL);

    const logs = webviewLogStore.getNetworkLogs();
    expect(logs).toEqual([
      expect.objectContaining({
        url: STAKES_URL,
        failureText: "XHR reopened before the response",
      }),
    ]);
    expect(logs[0].pending).toBeUndefined();
  });

  it("keeps both requests right when a page reuses its XHR from its own load listener", () => {
    const page = loadPage();
    const xhr = new page.XMLHttpRequest();
    xhr.addEventListener("load", () => {
      xhr.open("GET", REWARDS_URL);
      xhr.send();
    });
    xhr.open("GET", STAKES_URL);
    xhr.send();

    xhr.emit("load");

    expect(webviewLogStore.getNetworkLogs()).toEqual([
      expect.objectContaining({ url: REWARDS_URL, pending: true }),
      expect.objectContaining({ url: STAKES_URL, status: 200 }),
    ]);
  });

  it("ends the pending requests of a page once its webview loads another one", () => {
    const earn = {};
    loadPage(neverAnswers(), earn).fetch(STAKES_URL);
    loadPage(neverAnswers()).fetch(REWARDS_URL);

    loadPage(neverAnswers(), earn);

    const logs = webviewLogStore.getNetworkLogs();
    expect(logs).toEqual([
      expect.objectContaining({ url: REWARDS_URL, pending: true }),
      expect.objectContaining({ url: STAKES_URL, failureText: PAGE_CLOSED }),
    ]);
    expect(logs[1].pending).toBeUndefined();
  });

  it("ends the pending requests of a webview once it unmounts", () => {
    const { result, unmount } = renderHook(() => useWebviewNetworkLog());
    result.current({
      id: "1",
      timestamp: new Date().toISOString(),
      method: "GET",
      url: STAKES_URL,
      pending: true,
    });
    expect(webviewLogStore.getNetworkLogs()).toEqual([expect.objectContaining({ pending: true })]);

    unmount();

    const logs = webviewLogStore.getNetworkLogs();
    expect(logs).toEqual([expect.objectContaining({ failureText: PAGE_CLOSED })]);
    expect(logs[0].pending).toBeUndefined();
  });

  it("limits how many abandoned requests are kept", () => {
    const webview = {};
    const page = loadPage(neverAnswers(), webview);
    for (let i = 0; i < 501; i++) page.fetch(STAKES_URL);

    webviewLogStore.endPendingRequests(webview);

    expect(webviewLogStore.getNetworkLogs()).toHaveLength(500);
  });
});
