import {
  E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT,
  E2E_WEBVIEW_NETWORK_LOG_TYPE,
} from "./webviewNetworkLogCapture";
import { webviewLogStore } from "./webviewLogStore";

const STAKES_URL = "https://earn.example.com/v1/stakes";

const neverAnswers = () => jest.fn(() => new Promise(() => {}));

class FakeXHR {
  status = 200;
  private readonly listeners: Record<string, () => void> = {};
  open(_method: string, _url: string) {}
  send() {}
  addEventListener(name: string, listener: () => void) {
    this.listeners[name] = listener;
  }
  emit(name: string) {
    this.listeners[name]();
  }
}

function loadPage(fetch: jest.Mock = jest.fn()) {
  class PageXHR extends FakeXHR {
    open(_method: string, _url: string) {}
    send() {}
  }
  const page = {
    fetch,
    XMLHttpRequest: PageXHR,
    ReactNativeWebView: {
      postMessage: (message: string) => {
        const { type, payload } = JSON.parse(message);
        if (type === E2E_WEBVIEW_NETWORK_LOG_TYPE) webviewLogStore.addNetworkLog(payload);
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
});
