import {
  E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT,
  E2E_WEBVIEW_NETWORK_LOG_TYPE,
} from "./webviewNetworkLogCapture";

type Listener = () => void;

function createFakeXhrClass() {
  return class FakeXhr {
    status = 0;
    readyState = 0;
    sendError: Error | undefined = undefined;
    listeners: Record<string, { listener: Listener; capture: boolean }[]> = {};
    open(_method: string, _url: string) {
      this.status = 0;
      this.readyState = 1;
    }
    send() {
      if (this.sendError) throw this.sendError;
    }
    complete(status: number) {
      this.status = status;
      this.readyState = 4;
      this.emit("load");
    }
    addEventListener(type: string, listener: Listener, capture = false) {
      (this.listeners[type] ??= []).push({ listener, capture });
    }
    removeEventListener(type: string, listener: Listener, capture = false) {
      this.listeners[type] = (this.listeners[type] ?? []).filter(
        item => item.listener !== listener || item.capture !== capture,
      );
    }
    emit(type: string) {
      const registered = this.listeners[type] ?? [];
      const captureFirst = [
        ...registered.filter(item => item.capture),
        ...registered.filter(item => !item.capture),
      ];
      captureFirst.forEach(item => item.listener());
    }
  };
}

function setupCapture(fetchImpl: jest.Mock) {
  const postMessage = jest.fn();
  const FakeXhr = createFakeXhrClass();
  const fakeWindow: Record<string, unknown> = {
    ReactNativeWebView: { postMessage },
    fetch: fetchImpl,
    XMLHttpRequest: FakeXhr,
  };
  const fakeConsole = { log: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() };
  new Function("window", "console", E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT)(fakeWindow, fakeConsole);

  const networkMessages = () =>
    postMessage.mock.calls
      .map(([raw]) => JSON.parse(raw))
      .filter(msg => msg.type === E2E_WEBVIEW_NETWORK_LOG_TYPE)
      .map(msg => msg.payload);
  const networkLogs = () => networkMessages().filter(payload => payload.phase !== "page");

  return {
    fetch: fakeWindow.fetch as (input: unknown, init?: unknown) => Promise<unknown>,
    createXhr: () => new FakeXhr(),
    networkMessages,
    networkLogs,
  };
}

function namedError(name: string) {
  return Object.assign(new Error("signal is aborted"), { name });
}

describe("E2E_WEBVIEW_NETWORK_CAPTURE_SCRIPT", () => {
  it("announces the page before any request", () => {
    const { fetch, networkMessages } = setupCapture(jest.fn(() => new Promise(() => {})));

    void fetch("https://swap.ledger.com/v5/quote");

    const [page, start] = networkMessages();
    expect(page).toEqual({ phase: "page", pageId: start.pageId });
  });

  it("posts a start entry before fetch resolves", () => {
    const { fetch, networkLogs } = setupCapture(jest.fn(() => new Promise(() => {})));

    void fetch("https://swap.ledger.com/v5/quote");

    expect(networkLogs()).toEqual([
      expect.objectContaining({
        phase: "start",
        id: expect.any(String),
        startedAt: expect.any(String),
        method: "GET",
        url: "https://swap.ledger.com/v5/quote",
        transport: "fetch",
      }),
    ]);
  });

  it("posts an end entry with the same id when fetch resolves", async () => {
    const response = { status: 200 };
    const { fetch, networkLogs } = setupCapture(jest.fn().mockResolvedValue(response));

    await expect(fetch("https://swap.ledger.com/v5/quote", { method: "post" })).resolves.toBe(
      response,
    );

    const [start, end] = networkLogs();
    expect(end).toEqual(
      expect.objectContaining({
        phase: "end",
        id: start.id,
        pageId: start.pageId,
        startedAt: start.startedAt,
        method: "POST",
        status: 200,
        duration: expect.any(Number),
      }),
    );
  });

  it.each([
    ["AbortError", "aborted", "Aborted: signal is aborted"],
    ["TimeoutError", "timeout", "Timeout: signal is aborted"],
    ["TypeError", "error", "signal is aborted"],
  ])("labels a fetch %s rejection as %s", async (name, outcome, failureText) => {
    const { fetch, networkLogs } = setupCapture(jest.fn().mockRejectedValue(namedError(name)));

    await expect(fetch("https://swap.ledger.com/v5/quote")).rejects.toThrow("signal is aborted");

    expect(networkLogs()[1]).toEqual(
      expect.objectContaining({ phase: "end", outcome, failureText }),
    );
  });

  it("keeps a nonstandard method as the page wrote it", () => {
    const { fetch, networkLogs } = setupCapture(jest.fn(() => new Promise(() => {})));

    void fetch("https://swap.ledger.com/v5/quote", { method: "patch" });

    expect(networkLogs()[0]).toEqual(expect.objectContaining({ method: "patch" }));
  });

  it("returns an undefined response unchanged and logs no status", async () => {
    const { fetch, networkLogs } = setupCapture(jest.fn().mockResolvedValue(undefined));

    await expect(fetch("https://swap.ledger.com/v5/quote")).resolves.toBeUndefined();

    expect(networkLogs()[1]).toEqual(expect.objectContaining({ phase: "end" }));
    expect(networkLogs()[1]).not.toHaveProperty("status");
  });

  it("rethrows a rejection that cannot become a string", async () => {
    const reason = Object.create(null);
    const { fetch, networkLogs } = setupCapture(jest.fn().mockRejectedValue(reason));

    await expect(fetch("https://swap.ledger.com/v5/quote")).rejects.toBe(reason);

    expect(networkLogs()[1]).toEqual(
      expect.objectContaining({ outcome: "error", failureText: "Request failed" }),
    );
  });

  it("rethrows the original rejection to the page", async () => {
    const error = namedError("TypeError");
    const { fetch } = setupCapture(jest.fn().mockRejectedValue(error));

    await expect(fetch("https://swap.ledger.com/v5/quote")).rejects.toBe(error);
  });

  it("calls the original fetch with the same this and arguments", async () => {
    const original = jest.fn().mockResolvedValue({ status: 200 });
    const { fetch } = setupCapture(original);
    const owner = { fetch };
    const init = { method: "GET" };

    await owner.fetch("https://swap.ledger.com/v5/quote", init);

    expect(original.mock.contexts[0]).toBe(owner);
    expect(original).toHaveBeenCalledWith("https://swap.ledger.com/v5/quote", init);
  });

  it.each([
    ["a Request", { url: "https://swap.ledger.com/r", method: "PUT" }, "PUT", "/r"],
    ["a URL", new URL("https://swap.ledger.com/u"), "GET", "/u"],
  ])("reads the method and url of %s", (_, input, method, path) => {
    const { fetch, networkLogs } = setupCapture(jest.fn(() => new Promise(() => {})));

    void fetch(input);

    expect(networkLogs()[0]).toEqual(
      expect.objectContaining({ method, url: `https://swap.ledger.com${path}` }),
    );
  });

  it("labels a rejection after the signal aborted as aborted", async () => {
    const { fetch, networkLogs } = setupCapture(jest.fn().mockRejectedValue("user left"));

    await expect(
      fetch("https://swap.ledger.com/v5/quote", { signal: { aborted: true } }),
    ).rejects.toBe("user left");

    expect(networkLogs()[1]).toEqual(
      expect.objectContaining({ outcome: "aborted", failureText: "Aborted: user left" }),
    );
  });

  it("ends the request when the original fetch throws synchronously", () => {
    const error = new Error("wrapper failed");
    const { fetch, networkLogs } = setupCapture(
      jest.fn(() => {
        throw error;
      }),
    );

    expect(() => fetch("https://swap.ledger.com/v5/quote")).toThrow(error);
    expect(networkLogs()[1]).toEqual(
      expect.objectContaining({ phase: "end", outcome: "error", failureText: "wrapper failed" }),
    );
  });

  it("gives each request its own id", () => {
    const { fetch, networkLogs } = setupCapture(jest.fn(() => new Promise(() => {})));

    void fetch("https://a.example/1");
    void fetch("https://a.example/2");

    const [first, second] = networkLogs();
    expect(first.id).not.toBe(second.id);
  });

  it("posts start and load entries for an XHR", () => {
    const { createXhr, networkLogs } = setupCapture(jest.fn());
    const xhr = createXhr();

    xhr.open("GET", "https://swap.ledger.com/v5/quote");
    xhr.send();
    xhr.complete(200);

    const [start, end] = networkLogs();
    expect(start).toEqual(expect.objectContaining({ phase: "start", transport: "xhr" }));
    expect(end).toEqual(
      expect.objectContaining({ phase: "end", id: start.id, status: 200, transport: "xhr" }),
    );
  });

  it.each([
    ["abort", "aborted", "XHR aborted"],
    ["timeout", "timeout", "XHR timeout"],
    ["error", "error", "XHR error"],
  ])("labels an XHR %s event as %s", (eventName, outcome, failureText) => {
    const { createXhr, networkLogs } = setupCapture(jest.fn());
    const xhr = createXhr();

    xhr.open("GET", "https://swap.ledger.com/v5/quote");
    xhr.send();
    xhr.emit(eventName);

    expect(networkLogs()[1]).toEqual(
      expect.objectContaining({ phase: "end", outcome, failureText, duration: expect.any(Number) }),
    );
  });

  it("posts a single end entry when an XHR fires several terminal events", () => {
    const { createXhr, networkLogs } = setupCapture(jest.fn());
    const xhr = createXhr();

    xhr.open("GET", "https://swap.ledger.com/v5/quote");
    xhr.send();
    xhr.emit("timeout");
    xhr.emit("abort");

    expect(networkLogs().filter(log => log.phase === "end")).toHaveLength(1);
  });

  it("removes its listeners when an XHR request ends", () => {
    const { createXhr } = setupCapture(jest.fn());
    const xhr = createXhr();

    for (const path of ["/poll1", "/poll2", "/poll3"]) {
      xhr.open("GET", `https://a.example${path}`);
      xhr.send();
      xhr.complete(200);
    }

    expect(Object.values(xhr.listeners).flat()).toHaveLength(0);
  });

  it.each([
    ["timeout", "timeout"],
    ["abort", "aborted"],
  ])("keeps the %s outcome when a page handler reuses the XHR", (eventName, outcome) => {
    const { createXhr, networkLogs } = setupCapture(jest.fn());
    const xhr = createXhr();
    xhr.addEventListener(eventName, () => {
      xhr.open("GET", "https://a.example/retry");
      xhr.send();
    });

    xhr.open("GET", "https://a.example/first");
    xhr.send();
    xhr.readyState = 4;
    xhr.emit(eventName);

    const [end] = networkLogs().filter(log => log.phase === "end");
    expect(end).toEqual(expect.objectContaining({ url: "https://a.example/first", outcome }));
  });

  it("ends an XHR as an error when send throws", () => {
    const { createXhr, networkLogs } = setupCapture(jest.fn());
    const xhr = createXhr();
    const error = new Error("InvalidStateError");
    xhr.sendError = error;

    xhr.open("GET", "https://swap.ledger.com/v5/quote");

    expect(() => xhr.send()).toThrow(error);
    expect(networkLogs()[1]).toEqual(
      expect.objectContaining({ phase: "end", outcome: "error", failureText: "InvalidStateError" }),
    );
  });

  it("ends an in-flight XHR as aborted when it is reopened", () => {
    const { createXhr, networkLogs } = setupCapture(jest.fn());
    const xhr = createXhr();

    xhr.open("GET", "https://a.example/one");
    xhr.send();
    xhr.open("GET", "https://a.example/two");
    xhr.send();
    xhr.complete(200);

    const ends = networkLogs().filter(log => log.phase === "end");
    expect(ends).toEqual([
      expect.objectContaining({ url: "https://a.example/one", outcome: "aborted" }),
      expect.objectContaining({ url: "https://a.example/two", status: 200 }),
    ]);
  });

  it("keeps the real status when a load handler reuses the XHR", () => {
    const { createXhr, networkLogs } = setupCapture(jest.fn());
    const xhr = createXhr();
    xhr.addEventListener("load", () => {
      if (xhr.status !== 503) return;
      xhr.open("GET", "https://a.example/poll2");
      xhr.send();
    });

    xhr.open("GET", "https://a.example/poll1");
    xhr.send();
    xhr.complete(503);

    const [end] = networkLogs().filter(log => log.phase === "end");
    expect(end).toEqual(expect.objectContaining({ url: "https://a.example/poll1", status: 503 }));
  });
});
