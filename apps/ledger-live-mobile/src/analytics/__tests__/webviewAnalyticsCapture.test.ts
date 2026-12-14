import {
  WEBVIEW_ANALYTICS_CAPTURE_SCRIPT,
  WEBVIEW_ANALYTICS_EVENT_TYPE,
  composeInjectedJavaScript,
  handleWebviewAnalyticsMessage,
  subscribeWebviewAnalyticsEvents,
} from "../webviewAnalyticsCapture";

describe("webviewAnalyticsCapture", () => {
  it("parses Segment messages, notifies subscribers, and ignores unrelated messages", () => {
    const listener = jest.fn();
    const unsubscribe = subscribeWebviewAnalyticsEvents(listener);

    expect(handleWebviewAnalyticsMessage({ type: "other" }, "swap")).toBe(false);
    expect(
      handleWebviewAnalyticsMessage(
        {
          type: WEBVIEW_ANALYTICS_EVENT_TYPE,
          payload: {
            url: "https://api.segment.io/v1/t",
            body: JSON.stringify({ event: "Swap", timestamp: "2026-01-01T10:00:00.000Z" }),
          },
        },
        "swap",
      ),
    ).toBe(true);

    expect(listener).toHaveBeenCalledWith({
      eventName: "Swap",
      eventProperties: undefined,
      manifestId: "swap",
      timestamp: Date.parse("2026-01-01T10:00:00.000Z"),
    });

    unsubscribe();
  });

  it("composes injected scripts", () => {
    expect(composeInjectedJavaScript(undefined)).toBeUndefined();
    expect(composeInjectedJavaScript("a();", undefined, "b();")).toBe("a();\nb();\ntrue;");
  });

  it("captures Segment requests in the injected script while forwarding network calls unchanged", async () => {
    const posted: Array<{ type: string; payload: { url: string; body: string } }> = [];
    const origFetch = jest.fn((_input: unknown, _init?: unknown) =>
      Promise.resolve("fetch-result"),
    );
    const origOpen = jest.fn();
    const origSend = jest.fn();
    const origSendBeacon = jest.fn((_url: string, _data?: unknown) => true);

    class FakeXHR {
      declare open: (method: string, url: string) => void;
      declare send: (body?: unknown) => void;
    }
    FakeXHR.prototype.open = origOpen;
    FakeXHR.prototype.send = origSend;

    const fakeWindow = {
      ReactNativeWebView: {
        postMessage: (msg: string) => {
          posted.push(JSON.parse(msg));
        },
      },
      fetch: origFetch,
      XMLHttpRequest: FakeXHR,
    };
    const fakeNavigator = { sendBeacon: origSendBeacon };

    const runScript = new Function("window", "navigator", WEBVIEW_ANALYTICS_CAPTURE_SCRIPT);
    runScript(fakeWindow, fakeNavigator);

    const segmentUrl = "https://api.segment.io/v1/t";
    const payload = JSON.stringify({ event: "Swap" });

    // fetch with string body
    await expect(fakeWindow.fetch(segmentUrl, { method: "POST", body: payload })).resolves.toBe(
      "fetch-result",
    );
    expect(origFetch).toHaveBeenCalledWith(segmentUrl, { method: "POST", body: payload });
    expect(posted).toHaveLength(1);
    expect(posted[0]).toEqual({
      type: WEBVIEW_ANALYTICS_EVENT_TYPE,
      payload: { url: segmentUrl, body: payload },
    });

    // fetch with Request-like object (cloned without consuming original)
    const cloneText = jest.fn(() => Promise.resolve(payload));
    const fakeRequest = {
      url: segmentUrl,
      method: "POST",
      clone: jest.fn(() => ({ text: cloneText })),
    };
    await fakeWindow.fetch(fakeRequest);
    await Promise.resolve();
    expect(fakeRequest.clone).toHaveBeenCalledTimes(1);
    expect(origFetch).toHaveBeenCalledWith(fakeRequest);
    expect(posted).toHaveLength(2);

    // non-Segment fetch is forwarded without capturing
    await fakeWindow.fetch("https://example.com/api", { method: "POST", body: payload });
    expect(posted).toHaveLength(2);

    // XHR POST to Segment
    const xhr = new FakeXHR();
    xhr.open("POST", segmentUrl);
    xhr.send(payload);
    expect(origOpen).toHaveBeenCalledWith("POST", segmentUrl);
    expect(origSend).toHaveBeenCalledWith(payload);
    expect(posted).toHaveLength(3);

    // sendBeacon to Segment
    expect(fakeNavigator.sendBeacon(segmentUrl, payload)).toBe(true);
    expect(origSendBeacon).toHaveBeenCalledWith(segmentUrl, payload);
    expect(posted).toHaveLength(4);
  });
});
