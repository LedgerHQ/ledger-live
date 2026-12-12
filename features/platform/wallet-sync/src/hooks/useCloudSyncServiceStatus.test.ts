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

function renderStatus(options?: Readonly<{ enabled?: boolean }>) {
  const store = makeStore();
  const stopListeners = setupListeners(store.dispatch);
  const rendered = renderHook(() => useCloudSyncServiceStatus(BASE_URL, options), {
    wrapper: providerOf(store),
  });
  return { ...rendered, store, stopListeners };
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

    expect(result.current).toMatchObject({ data: undefined, isLoading: true, isError: false });
    await waitFor(() =>
      expect(result.current.data).toEqual({ name: "cloud-sync", version: "1.2.3" }),
    );
    expect(result.current).toMatchObject({ error: null, isLoading: false, isError: false });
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

  it("keeps the failure when the network goes down, until a request succeeds", async () => {
    respondWith = () => HttpResponse.json({ name: "cloud-sync" });
    const { result, stopListeners } = renderStatus();
    await waitFor(() => expect(result.current.isError).toBe(true));
    const failure = result.current.error;

    act(() => {
      fireWindowEvent("offline");
    });

    await new Promise(resolve => setTimeout(resolve, 50));
    expect(result.current).toMatchObject({ isError: true, isLoading: false });
    expect(result.current.error?.message).toBe(failure?.message);
    expect(requests).toBe(1);
    stopListeners();
  });

  it("waits for the network instead of failing when it starts offline", async () => {
    const store = makeStore();
    const stopListeners = setupListeners(store.dispatch);
    act(() => {
      fireWindowEvent("offline");
    });
    const { result } = renderHook(() => useCloudSyncServiceStatus(BASE_URL), {
      wrapper: providerOf(store),
    });

    await new Promise(resolve => setTimeout(resolve, 50));
    expect(requests).toBe(0);
    expect(result.current).toMatchObject({ data: undefined, isLoading: false, isError: false });

    act(() => {
      fireWindowEvent("online");
    });
    await waitFor(() => expect(result.current.data).toBeDefined());
    stopListeners();
  });

  it("requests nothing when disabled", async () => {
    const { result, stopListeners } = renderStatus({ enabled: false });

    await new Promise(resolve => setTimeout(resolve, 50));

    expect(requests).toBe(0);
    expect(result.current).toMatchObject({ data: undefined, isLoading: false, isError: false });
    stopListeners();
  });

  it("reports a malformed response as an error, with the error of its own type", async () => {
    respondWith = () => HttpResponse.json({ name: "cloud-sync" });
    const { result, stopListeners } = renderStatus();

    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 10_000 });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toContain("version");
    expect(result.current).toMatchObject({ data: undefined, isLoading: false });
    stopListeners();
  });
  it("keeps the failure while the next request runs, until one succeeds", async () => {
    respondWith = () => HttpResponse.json({ name: "cloud-sync" });
    const { result, stopListeners } = renderStatus();
    await waitFor(() => expect(result.current.isError).toBe(true));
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
    await waitFor(() => expect(requests).toBe(2));

    expect(result.current).toMatchObject({ isError: true, isLoading: false });
    gate.release();
    await waitFor(() => expect(result.current.data?.version).toBe("2.0.0"));
    expect(result.current).toMatchObject({ error: null, isError: false });
    stopListeners();
  });
});
