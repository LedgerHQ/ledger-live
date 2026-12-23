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

    const sendConsoleLog = function (level, text) {
      try {
        const entry = { timestamp: new Date().toISOString(), level: level, text: String(text) };
        const msg = JSON.stringify({ type: E2E_CONSOLE_TYPE, payload: entry });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        }
      } catch (e) {}
    };

    const pageId = Math.random().toString(36).slice(2, 8);
    let requestSeq = 0;
    // Announces the page so the app closes the previous one.
    sendNetworkLog({ phase: "page", pageId: pageId });

    // Fetch and XHR upper-case only these methods.
    const NORMALIZED_METHODS = ["DELETE", "GET", "HEAD", "OPTIONS", "POST", "PUT"];
    const normalizeMethod = function (method) {
      const text = String(method || "GET");
      const upper = text.toUpperCase();
      return NORMALIZED_METHODS.indexOf(upper) === -1 ? text : upper;
    };

    const startRequest = function (method, url, transport) {
      requestSeq += 1;
      const startMs = Date.now();
      const request = {
        id: pageId + "-" + requestSeq,
        pageId: pageId,
        method: normalizeMethod(method),
        url: String(url || ""),
        transport: transport,
        startedAt: new Date(startMs).toISOString(),
        startMs: startMs,
      };
      sendNetworkLog({
        phase: "start",
        id: request.id,
        pageId: pageId,
        timestamp: request.startedAt,
        startedAt: request.startedAt,
        method: request.method,
        url: request.url,
        transport: transport,
      });
      return request;
    };

    const endRequest = function (request, result) {
      const entry = {
        phase: "end",
        id: request.id,
        pageId: pageId,
        timestamp: new Date().toISOString(),
        startedAt: request.startedAt,
        method: request.method,
        url: request.url,
        transport: request.transport,
        duration: Date.now() - request.startMs,
      };
      sendNetworkLog(Object.assign(entry, result));
    };

    const errorText = function (err) {
      try {
        return (err && (err.message || String(err))) || "Request failed";
      } catch (e) {
        return "Request failed";
      }
    };

    const fetchFailure = function (err, signal) {
      const name = err && err.name;
      const message = errorText(err);
      if (name === "TimeoutError") return { outcome: "timeout", failureText: "Timeout: " + message };
      if (name === "AbortError" || (signal && signal.aborted)) {
        return { outcome: "aborted", failureText: "Aborted: " + message };
      }
      return { outcome: "error", failureText: message };
    };

    const origFetch = typeof window.fetch === "function" && window.fetch;
    if (origFetch) {
      window.fetch = function (input, init) {
        const url = typeof input === "string" ? input : (input && (input.url || input.href)) || "";
        const method = (init && init.method) || (input && input.method) || "GET";
        const signal = (init && init.signal) || (input && input.signal);
        const request = startRequest(method, url, "fetch");
        let pending;
        try {
          pending = origFetch.apply(this, arguments);
        } catch (err) {
          endRequest(request, fetchFailure(err, signal));
          throw err;
        }
        return pending.then(
          function (response) {
            endRequest(request, { status: response && response.status });
            return response;
          },
          function (err) {
            endRequest(request, fetchFailure(err, signal));
            throw err;
          },
        );
      };
    }

    const XHR_FAILURES = {
      error: { outcome: "error", failureText: "XHR error" },
      abort: { outcome: "aborted", failureText: "XHR aborted" },
      timeout: { outcome: "timeout", failureText: "XHR timeout" },
    };
    const XHR_DONE = 4;

    if (typeof window.XMLHttpRequest !== "undefined") {
      const XHR = window.XMLHttpRequest;
      const origOpen = XHR.prototype.open;
      const origSend = XHR.prototype.send;
      if (typeof origOpen === "function" && typeof origSend === "function") {
        XHR.prototype.open = function (method, url) {
          const finishPrevious = this._e2eFinish;
          if (finishPrevious) {
            this._e2eFinish = undefined;
            if (this.readyState === XHR_DONE) {
              finishPrevious(this.status ? { status: this.status } : XHR_FAILURES.error);
            } else {
              finishPrevious({ outcome: "aborted", failureText: "XHR reopened" });
            }
          }
          this._e2eMethod = method;
          this._e2eUrl = url;
          return origOpen.apply(this, arguments);
        };
        XHR.prototype.send = function () {
          const xhr = this;
          const request = startRequest(xhr._e2eMethod, xhr._e2eUrl, "xhr");
          let finished = false;
          const listeners = {
            load: function () {
              finish({ status: xhr.status });
            },
          };
          Object.keys(XHR_FAILURES).forEach(function (eventName) {
            listeners[eventName] = function () {
              finish(XHR_FAILURES[eventName]);
            };
          });
          const finish = function (result) {
            if (finished) return;
            finished = true;
            Object.keys(listeners).forEach(function (eventName) {
              xhr.removeEventListener(eventName, listeners[eventName], true);
            });
            if (xhr._e2eFinish === finish) xhr._e2eFinish = undefined;
            endRequest(request, result);
          };
          const previousFinish = xhr._e2eFinish;
          xhr._e2eFinish = finish;
          // Capture listeners run before page handlers that may reopen it.
          Object.keys(listeners).forEach(function (eventName) {
            xhr.addEventListener(eventName, listeners[eventName], true);
          });
          try {
            return origSend.apply(xhr, arguments);
          } catch (err) {
            finish({ outcome: "error", failureText: errorText(err) });
            xhr._e2eFinish = previousFinish;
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
