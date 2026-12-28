import { parseSegmentPayload, type WalletAppAnalyticsEvent } from "@features/flow-settings-debug";

export const WEBVIEW_ANALYTICS_EVENT_TYPE = "__LLM_WEBVIEW_ANALYTICS_EVENT__";

type Listener = (event: WalletAppAnalyticsEvent) => void;

const listeners = new Set<Listener>();

export function emitWebviewAnalyticsEvent(event: WalletAppAnalyticsEvent): void {
  listeners.forEach(listener => listener(event));
}

export function subscribeWebviewAnalyticsEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function handleWebviewAnalyticsMessage(
  msg: { type?: unknown; payload?: unknown } | null | undefined,
  manifestId: string,
): boolean {
  if (msg?.type !== WEBVIEW_ANALYTICS_EVENT_TYPE) return false;

  const payload = msg.payload as { url?: unknown; body?: unknown } | null | undefined;
  if (typeof payload?.url !== "string" || typeof payload?.body !== "string") {
    return true;
  }

  const events = parseSegmentPayload(payload.url, payload.body, manifestId);
  for (const event of events) {
    emitWebviewAnalyticsEvent(event);
  }
  return true;
}

export function composeInjectedJavaScript(
  ...scripts: ReadonlyArray<string | undefined>
): string | undefined {
  const active = scripts.filter((script): script is string => Boolean(script));
  if (active.length === 0) return undefined;
  return `${active.join("\n")}\ntrue;`;
}

export const WEBVIEW_ANALYTICS_CAPTURE_SCRIPT = String.raw`
try {
  if (!window.__LEDGER_WEBVIEW_ANALYTICS_CAPTURE__) {
    window.__LEDGER_WEBVIEW_ANALYTICS_CAPTURE__ = true;
    const EVENT_TYPE = "${WEBVIEW_ANALYTICS_EVENT_TYPE}";
    const MAX_BODY_LENGTH = 131072;
    const SEGMENT_PATH_RE = /\/v1\/(?:t|track|p|page|b|batch)(?:\?|$)/;

    const isSegmentUrl = function (url) {
      return typeof url === "string" && SEGMENT_PATH_RE.test(url);
    };

    const postSegmentBody = function (url, body) {
      try {
        if (!isSegmentUrl(url) || typeof body !== "string" || body.length === 0 || body.length > MAX_BODY_LENGTH) {
          return;
        }
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(
            JSON.stringify({ type: EVENT_TYPE, payload: { url: url, body: body } }),
          );
        }
      } catch (e) {}
    };

    const origFetch = typeof window.fetch === "function" && window.fetch;
    if (origFetch) {
      window.fetch = function (input, init) {
        try {
          const url = typeof input === "string" ? input : (input && input.url) || "";
          const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
          if (method === "POST" && isSegmentUrl(url)) {
            const rawBody = init && init.body;
            if (rawBody === undefined && input && typeof input.clone === "function") {
              input.clone().text().then(function (text) {
                postSegmentBody(url, text);
              }).catch(function () {});
            } else if (typeof rawBody === "string") {
              postSegmentBody(url, rawBody);
            } else if (typeof Blob !== "undefined" && rawBody instanceof Blob && typeof rawBody.text === "function") {
              rawBody.text().then(function (text) {
                postSegmentBody(url, text);
              }).catch(function () {});
            }
          }
        } catch (e) {}
        return origFetch.apply(this, arguments);
      };
    }

    if (typeof window.XMLHttpRequest !== "undefined") {
      const XHR = window.XMLHttpRequest;
      const origOpen = XHR.prototype.open;
      const origSend = XHR.prototype.send;
      if (typeof origOpen === "function" && typeof origSend === "function") {
        XHR.prototype.open = function (method, url) {
          this._llAnalyticsMethod = typeof method === "string" ? method.toUpperCase() : "GET";
          this._llAnalyticsUrl = typeof url === "string" ? url : "";
          return origOpen.apply(this, arguments);
        };
        XHR.prototype.send = function (body) {
          try {
            if (this._llAnalyticsMethod === "POST" && isSegmentUrl(this._llAnalyticsUrl)) {
              if (typeof body === "string") {
                postSegmentBody(this._llAnalyticsUrl, body);
              }
            }
          } catch (e) {}
          return origSend.apply(this, arguments);
        };
      }
    }

    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const origSendBeacon = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = function (url, data) {
        try {
          if (isSegmentUrl(url)) {
            if (typeof data === "string") {
              postSegmentBody(url, data);
            } else if (typeof Blob !== "undefined" && data instanceof Blob && typeof data.text === "function") {
              data.text().then(function (text) {
                postSegmentBody(url, text);
              }).catch(function () {});
            }
          }
        } catch (e) {}
        return origSendBeacon(url, data);
      };
    }
  }
} catch (e) {}
true;
`;
