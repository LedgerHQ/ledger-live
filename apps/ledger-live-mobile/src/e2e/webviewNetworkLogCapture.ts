/**
 * Injected script to capture fetch/XHR network traffic inside WebViews during e2e tests.
 * Posts log entries to React Native via postMessage for attachment to Allure (like desktop PageLogCollector).
 * No outer IIFE (RN WebView injects the source as-is); locals are block-scoped with let/const. Ends with `true` for RN WebView.
 */

export const E2E_WEBVIEW_NETWORK_LOG_TYPE = "__E2E_WEBVIEW_NETWORK_LOG__";
export const E2E_WEBVIEW_CONSOLE_LOG_TYPE = "__E2E_WEBVIEW_CONSOLE_LOG__";

export const E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT = `
try {
  if (!window.__LEDGER_E2E_WEBVIEW_CAPTURE__) {
    window.__LEDGER_E2E_WEBVIEW_CAPTURE__ = true;
    const E2E_NETWORK_TYPE = "${E2E_WEBVIEW_NETWORK_LOG_TYPE}";
    const E2E_CONSOLE_TYPE = "${E2E_WEBVIEW_CONSOLE_LOG_TYPE}";

    const sendNetworkLog = function (entry) {
      try {
        const msg = JSON.stringify({ type: E2E_NETWORK_TYPE, payload: entry });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        }
      } catch (e) {}
    };

    sendNetworkLog({ pageStarted: true });

    const pageId = Math.random().toString(36).slice(2);
    let lastRequestId = 0;
    const sendRequestStarted = function (method, url) {
      lastRequestId += 1;
      const id = pageId + "-" + lastRequestId;
      sendNetworkLog({
        id: id,
        timestamp: new Date().toISOString(),
        method: method,
        url: url,
        pending: true,
      });
      return id;
    };

    const sendConsoleLog = function (level, text) {
      try {
        const entry = { timestamp: new Date().toISOString(), level: level, text: String(text) };
        const msg = JSON.stringify({ type: E2E_CONSOLE_TYPE, payload: entry });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        }
      } catch (e) {}
    };

    const origFetch = typeof window.fetch === "function" && window.fetch;
    if (origFetch) {
      window.fetch = function (input, init) {
        const url = typeof input === "string" ? input : (input && input.url) || "";
        const method = (init && init.method) || "GET";
        const start = Date.now();
        const id = sendRequestStarted(method, url);
        return origFetch.apply(this, arguments).then(
          function (response) {
            const duration = Date.now() - start;
            sendNetworkLog({
              id: id,
              timestamp: new Date().toISOString(),
              method: method,
              url: url,
              status: response.status,
              duration: duration,
            });
            return response;
          },
          function (err) {
            const duration = Date.now() - start;
            sendNetworkLog({
              id: id,
              timestamp: new Date().toISOString(),
              method: method,
              url: url,
              failureText: (err && (err.message || String(err))) || "Request failed",
            });
            throw err;
          },
        );
      };
    }

    if (typeof window.XMLHttpRequest !== "undefined") {
      const XHR = window.XMLHttpRequest;
      const origOpen = XHR.prototype.open;
      const origSend = XHR.prototype.send;
      if (typeof origOpen === "function" && typeof origSend === "function") {
        const endRequest = function (xhr, outcome) {
          const request = xhr._e2eRequest;
          if (!request) return;
          xhr._e2eRequest = null;
          sendNetworkLog(
            Object.assign(
              {
                id: request.id,
                timestamp: new Date().toISOString(),
                method: request.method,
                url: request.url,
                duration: Date.now() - request.start,
              },
              outcome,
            ),
          );
        };
        const listenOnce = function (xhr) {
          if (xhr._e2eListening) return;
          xhr._e2eListening = true;
          const onDone = function (name, getOutcome) {
            xhr.addEventListener(name, function () {
              const reopenedByPageListener = xhr.readyState !== 4;
              if (!reopenedByPageListener) endRequest(xhr, getOutcome());
            });
          };
          onDone("load", function () {
            return { status: xhr.status };
          });
          ["error", "abort", "timeout"].forEach(function (failure) {
            onDone(failure, function () {
              return { failureText: "XHR " + failure };
            });
          });
        };
        XHR.prototype.open = function (method, url) {
          const previousStatus = this.readyState === 4 && this.status;
          const result = origOpen.apply(this, arguments);
          endRequest(
            this,
            previousStatus
              ? { status: previousStatus }
              : { failureText: "XHR reopened before the response" },
          );
          this._e2eMethod = method;
          this._e2eUrl = url;
          return result;
        };
        XHR.prototype.send = function () {
          const alreadySent = Boolean(this._e2eRequest);
          if (alreadySent) return origSend.apply(this, arguments);
          const method = this._e2eMethod || "GET";
          const url = this._e2eUrl || "";
          listenOnce(this);
          this._e2eRequest = {
            id: sendRequestStarted(method, url),
            method: method,
            url: url,
            start: Date.now(),
          };
          try {
            return origSend.apply(this, arguments);
          } catch (err) {
            endRequest(this, { failureText: (err && err.message) || "XHR send failed" });
            throw err;
          }
        };
      }
    }

    const levels = ["log", "info", "warn", "error", "debug"];
    for (let i = 0; i < levels.length; i++) {
      const level = levels[i];
      const orig = typeof console[level] === "function" && console[level];
      if (orig) {
        (function (lvl, fn) {
          console[lvl] = function () {
            try {
              const text = Array.prototype.slice
                .call(arguments)
                .map(function (a) {
                  return typeof a === "object" ? JSON.stringify(a) : String(a);
                })
                .join(" ");
              sendConsoleLog(lvl, text);
            } catch (e) {}
            return fn.apply(console, arguments);
          };
        })(level, orig);
      }
    }
  }
} catch (e) {}
true;
`;
