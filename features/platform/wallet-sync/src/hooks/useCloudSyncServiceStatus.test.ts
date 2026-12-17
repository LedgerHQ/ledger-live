/**
 * @jest-environment jsdom
 */
import "./useCloudSyncServiceStatus.jsdomGlobals";
import { createElement, type ComponentProps, type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { Provider } from "react-redux";
import { cloudSyncApi } from "@shared/api-services";
import { CloudSyncServiceStatusError } from "../errors";
import { useCloudSyncServiceStatus } from "./useCloudSyncServiceStatus";

const BASE_URL = "https://cloud-sync.test";
const INFO_URL = `${BASE_URL}/_info`;

// The `logic` tsconfig has no DOM lib: the jsdom window is read as the event target it is.
const browserWindow: EventTarget = Reflect.get(globalThis, "window");

function fireWindowEvent(type: "focus" | "online" | "offline") {
  browserWindow.dispatchEvent(new Event(type));
}

function makeStore() {
  return configureStore({
    reducer: { [cloudSyncApi.reducerPath]: cloudSyncApi.reducer },
    middleware: getDefaultMiddleware => getDefaultMiddleware().concat(cloudSyncApi.middleware),
  });
}

function providerOf(store: ReturnType<typeof makeStore>) {
  return function StoreProvider({ children }: Readonly<{ children: ReactNode }>) {
    return createElement(Provider, { store } as ComponentProps<typeof Provider>, children);
  };
}

function renderStatus(options: Readonly<{ enabled: boolean }> = { enabled: true }) {
  const store = makeStore();
  const stopListeners = setupListeners(store.dispatch);
  const rendered = renderHook(() => useCloudSyncServiceStatus(BASE_URL, options), {
    wrapper: providerOf(store),
  });
  return { ...rendered, store, stopListeners };
}

// A failing status is sent again 3 times, after 1, 2 and 4 seconds, before it is an error.
const FAILED_ATTEMPTS = 4;
const RETRIES_TIMEOUT_MS = 10_000;
const FAILURE_TEST_TIMEOUT_MS = 15_000;

async function renderFailedStatus() {
  const rendered = renderStatus();
  await waitFor(() => expect(rendered.result.current.isError).toBe(true), {
    timeout: RETRIES_TIMEOUT_MS,
  });
  return rendered;
}

describe("useCloudSyncServiceStatus", () => {
  const server = setupServer();
  let requests: number;
  let respondWith: () => Response;

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  beforeEach(() => {
    requests = 0;
    respondWith = () => HttpResponse.json({ name: "cloud-sync", version: "1.2.3" });
    server.use(
      http.get(INFO_URL, () => {
        requests += 1;
        return respondWith();
      }),
    );
  });
  afterEach(() => {
    server.resetHandlers();
  });
  afterAll(() => {
    server.close();
  });

  it("returns the status, loading first", async () => {
    const { result, stopListeners } = renderStatus();

    expect(result.current).toMatchObject({
      state: "checking",
      data: undefined,
      isLoading: true,
      isError: false,
    });
    await waitFor(() =>
      expect(result.current.data).toEqual({ name: "cloud-sync", version: "1.2.3" }),
    );
    expect(result.current).toMatchObject({
      state: "available",
      error: null,
      isLoading: false,
      isError: false,
    });
    stopListeners();
  });

  it("keeps the identity of its data across renders that change nothing", async () => {
    const { result, rerender, stopListeners } = renderStatus();
    await waitFor(() => expect(result.current.state).toBe("available"));
    const { data } = result.current;

    rerender();
    rerender();

    expect(result.current.data).toBe(data);
    stopListeners();
  });

  it(
    "keeps the identity of its error across renders that change nothing",
    async () => {
      respondWith = () => HttpResponse.json({ name: "cloud-sync" });
      const { result, rerender, stopListeners } = await renderFailedStatus();
      const { error } = result.current;

      rerender();
      rerender();

      expect(error).toBeInstanceOf(CloudSyncServiceStatusError);
      expect(result.current.error).toBe(error);
      stopListeners();
    },
    FAILURE_TEST_TIMEOUT_MS,
  );

  it("never renders a ready state before the first status", async () => {
    const store = makeStore();
    const stopListeners = setupListeners(store.dispatch);
    const states: string[] = [];
    const { result } = renderHook(
      () => {
        const status = useCloudSyncServiceStatus(BASE_URL, { enabled: true });
        states.push(`${status.state}:${String(status.isLoading)}`);
        return status;
      },
      { wrapper: providerOf(store) },
    );

    await waitFor(() => expect(result.current.state).toBe("available"));

    // Every render before the status is a check in progress, the first one included.
    expect(
      states.slice(0, states.indexOf("available:false")).every(s => s === "checking:true"),
    ).toBe(true);
    expect(states[0]).toBe("checking:true");
    stopListeners();
  });

  it("fetches again on focus", async () => {
    const { result, stopListeners } = renderStatus();
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(requests).toBe(1);

    act(() => {
      fireWindowEvent("focus");
    });

    await waitFor(() => expect(requests).toBe(2));
    stopListeners();
  });

  it("fetches again when the network comes back", async () => {
    const { result, stopListeners } = renderStatus();
    await waitFor(() => expect(result.current.data).toBeDefined());

    act(() => {
      fireWindowEvent("offline");
    });
    act(() => {
      fireWindowEvent("online");
    });

    await waitFor(() => expect(requests).toBe(2));
    stopListeners();
  });

  it("does not request while the network is down, and keeps the status it shows", async () => {
    const { result, stopListeners } = renderStatus();
    await waitFor(() => expect(result.current.data).toBeDefined());

    act(() => {
      fireWindowEvent("offline");
    });
    act(() => {
      fireWindowEvent("focus");
    });

    await new Promise(resolve => setTimeout(resolve, 50));
    expect(requests).toBe(1);
    expect(result.current.data).toEqual({ name: "cloud-sync", version: "1.2.3" });
    expect(result.current.isError).toBe(false);
    stopListeners();
  });

  it("keeps the status it shows while the network stays down longer than the cache lifetime", async () => {
    const { result, store, stopListeners } = renderStatus();
    await waitFor(() => expect(result.current.data).toBeDefined());
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });

    act(() => {
      fireWindowEvent("offline");
    });
    await act(() => jest.advanceTimersByTimeAsync(301_000));
    jest.useRealTimers();

    expect(result.current.data).toEqual({ name: "cloud-sync", version: "1.2.3" });
    expect(Object.keys(store.getState()[cloudSyncApi.reducerPath].queries)).toHaveLength(1);
    expect(requests).toBe(1);
    stopListeners();
  });

  it(
    "keeps the failure when the network goes down, until a request succeeds",
    async () => {
      respondWith = () => new HttpResponse(null, { status: 503 });
      const { result, stopListeners } = await renderFailedStatus();
      const failure = result.current.error;

      act(() => {
        fireWindowEvent("offline");
      });

      await new Promise(resolve => setTimeout(resolve, 50));
      expect(result.current).toMatchObject({ isError: true, isLoading: false });
      expect(result.current.error?.message).toBe(failure?.message);
      expect(requests).toBe(FAILED_ATTEMPTS);
      stopListeners();
    },
    FAILURE_TEST_TIMEOUT_MS,
  );

  it("waits for the network instead of failing when it starts offline", async () => {
    const store = makeStore();
    const stopListeners = setupListeners(store.dispatch);
    act(() => {
      fireWindowEvent("offline");
    });
    const { result } = renderHook(() => useCloudSyncServiceStatus(BASE_URL, { enabled: true }), {
      wrapper: providerOf(store),
    });

    await new Promise(resolve => setTimeout(resolve, 50));
    expect(requests).toBe(0);
    expect(result.current).toMatchObject({
      state: "checking",
      data: undefined,
      isLoading: false,
      isError: false,
    });

    act(() => {
      fireWindowEvent("online");
    });
    await waitFor(() => expect(result.current.data).toBeDefined());
    stopListeners();
  });

  it("does not show the status of the previous url while the status of the new one loads", async () => {
    const otherUrl = "https://other-cloud-sync.test";
    const gate = { release: () => {} };
    const gated = new Promise<void>(resolve => {
      gate.release = resolve;
    });
    server.use(
      http.get(`${otherUrl}/_info`, async () => {
        await gated;
        return HttpResponse.json({ name: "other-cloud-sync", version: "9.9.9" });
      }),
    );
    const store = makeStore();
    const stopListeners = setupListeners(store.dispatch);
    const { result, rerender } = renderHook(
      ({ url }) => useCloudSyncServiceStatus(url, { enabled: true }),
      {
        wrapper: providerOf(store),
        initialProps: { url: BASE_URL },
      },
    );
    await waitFor(() => expect(result.current.data?.name).toBe("cloud-sync"));

    rerender({ url: otherUrl });

    expect(result.current).toMatchObject({ data: undefined, isLoading: true });
    gate.release();
    await waitFor(() => expect(result.current.data?.name).toBe("other-cloud-sync"));
    stopListeners();
  });

  it("keeps the last status it showed when it gets disabled", async () => {
    const store = makeStore();
    const stopListeners = setupListeners(store.dispatch);
    const { result, rerender } = renderHook(
      ({ enabled }) => useCloudSyncServiceStatus(BASE_URL, { enabled }),
      {
        wrapper: providerOf(store),
        initialProps: { enabled: true },
      },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());

    rerender({ enabled: false });

    expect(result.current.data).toEqual({ name: "cloud-sync", version: "1.2.3" });
    stopListeners();
  });

  it(
    "keeps the failure it showed when it gets disabled",
    async () => {
      respondWith = () => HttpResponse.json({ name: "cloud-sync" });
      const store = makeStore();
      const stopListeners = setupListeners(store.dispatch);
      const { result, rerender } = renderHook(
        ({ enabled }) => useCloudSyncServiceStatus(BASE_URL, { enabled }),
        { wrapper: providerOf(store), initialProps: { enabled: true } },
      );
      await waitFor(() => expect(result.current.isError).toBe(true), {
        timeout: RETRIES_TIMEOUT_MS,
      });
      const failure = result.current.error;

      rerender({ enabled: false });

      expect(result.current).toMatchObject({ isError: true, isLoading: false });
      expect(result.current.error?.message).toBe(failure?.message);
      stopListeners();
    },
    FAILURE_TEST_TIMEOUT_MS,
  );

  it("requests nothing when disabled", async () => {
    const { result, stopListeners } = renderStatus({ enabled: false });

    await new Promise(resolve => setTimeout(resolve, 50));

    expect(requests).toBe(0);
    expect(result.current).toMatchObject({
      state: "disabled",
      data: undefined,
      isLoading: false,
      isError: false,
    });
    stopListeners();
  });

  it(
    "reports a malformed response as an invalid-response error, never as available",
    async () => {
      respondWith = () => HttpResponse.json({ name: "cloud-sync" });
      const { result, stopListeners } = await renderFailedStatus();

      expect(result.current.error).toBeInstanceOf(CloudSyncServiceStatusError);
      expect(result.current.error).toMatchObject({ kind: "invalid-response" });
      // Checked once the request settled: a malformed body is not sent again.
      expect(requests).toBe(1);
      expect(result.current.error?.message).toMatch(/rejected: version: [^;]*$/);
      expect(result.current).toMatchObject({ state: "failed", data: undefined, isLoading: false });
      stopListeners();
    },
    FAILURE_TEST_TIMEOUT_MS,
  );

  it(
    "reports an HTTP failure with its status and nothing of the response",
    async () => {
      respondWith = () => HttpResponse.json({ secret: "internal-detail-4242" }, { status: 503 });
      const { result, stopListeners } = await renderFailedStatus();

      expect(result.current.state).toBe("failed");
      expect(result.current.error).toMatchObject({ kind: "http", httpStatus: 503 });
      const shown = JSON.stringify({
        message: result.current.error?.message,
        error: result.current.error,
      });
      expect(shown).not.toContain("internal-detail-4242");
      expect(shown).not.toContain(BASE_URL);
      stopListeners();
    },
    FAILURE_TEST_TIMEOUT_MS,
  );

  it(
    "reports an unreachable backend as a network error without its url",
    async () => {
      respondWith = () => HttpResponse.error();
      const { result, stopListeners } = await renderFailedStatus();

      expect(result.current.error).toMatchObject({ kind: "network", httpStatus: undefined });
      expect(result.current.error?.message).not.toContain(BASE_URL);
      stopListeners();
    },
    FAILURE_TEST_TIMEOUT_MS,
  );

  it(
    "keeps the failure while the next request runs, until one succeeds",
    async () => {
      respondWith = () => new HttpResponse(null, { status: 503 });
      const { result, stopListeners } = await renderFailedStatus();
      const gate = { release: () => {} };
      const gated = new Promise<void>(resolve => {
        gate.release = resolve;
      });
      server.use(
        http.get(INFO_URL, async () => {
          requests += 1;
          await gated;
          return HttpResponse.json({ name: "cloud-sync", version: "2.0.0" });
        }),
      );

      act(() => {
        fireWindowEvent("focus");
      });
      await waitFor(() => expect(requests).toBe(FAILED_ATTEMPTS + 1));

      expect(result.current).toMatchObject({ isError: true, isLoading: false });
      gate.release();
      await waitFor(() => expect(result.current.data?.version).toBe("2.0.0"));
      expect(result.current).toMatchObject({ error: null, isError: false });
      stopListeners();
    },
    FAILURE_TEST_TIMEOUT_MS,
  );
});
