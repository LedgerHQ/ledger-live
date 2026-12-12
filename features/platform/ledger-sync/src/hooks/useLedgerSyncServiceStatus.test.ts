/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions": [""]}
 */
import { createElement, type ComponentProps, type ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { setupListeners } from "@reduxjs/toolkit/query";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { Provider } from "react-redux";
import { createKeyRingClient } from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { createKeyRingV1DeviceBridge } from "@features/platform-key-ring/v1";
import { LEDGER_SYNC_TEST_BACKENDS, deferred, freshKeyRingRuntime } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { ledgerSyncBackendsExtra } from "../backends";
import { useLedgerSyncServiceStatus } from "./useLedgerSyncServiceStatus";

const KEY_RING_URL = LEDGER_SYNC_TEST_BACKENDS.keyRingApiBaseUrl;
const CLOUD_SYNC_URL = LEDGER_SYNC_TEST_BACKENDS.cloudSyncApiBaseUrl;
const endpoints = {
  keyRingStatus: jest.fn<Response, [{ request: Request }]>(),
  cloudSyncStatus: jest.fn<Response, [{ request: Request }]>(),
};
const server = setupServer(
  http.get(`${KEY_RING_URL}/_info`, info => endpoints.keyRingStatus(info)),
  http.get(`${CLOUD_SYNC_URL}/_info`, info => endpoints.cloudSyncStatus(info)),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
afterEach(() => jest.useRealTimers());
beforeEach(() => {
  endpoints.keyRingStatus
    .mockReset()
    .mockImplementation(() => HttpResponse.json({ name: "trustchain-backend", version: "1.0.0" }));
  endpoints.cloudSyncStatus
    .mockReset()
    .mockImplementation(() => HttpResponse.json({ name: "cloud-sync", version: "1.0.0" }));
});

// The app client: its status call is the real one, on the client's backend.
const client = createKeyRingClient({
  mock: false,
  instanceName: "Test instance",
  apiBaseUrl: KEY_RING_URL,
  deviceBridge: createKeyRingV1DeviceBridge({
    withDevice: jest.fn(),
    createSessionTransport: jest.fn(),
  }),
  runtime: freshKeyRingRuntime(),
});

function renderStatus(enabled?: boolean) {
  return renderLedgerSyncHook(() => useLedgerSyncServiceStatus({ client, enabled }));
}

describe("useLedgerSyncServiceStatus", () => {
  it("should report both backends up", async () => {
    const { result } = renderStatus();

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toEqual({ error: null, isLoading: false, isError: false });
    expect(endpoints.keyRingStatus).toHaveBeenCalledTimes(1);
    expect(endpoints.cloudSyncStatus).toHaveBeenCalledTimes(1);
  });

  it("should read the Cloud Sync status from the backend of the store", async () => {
    const otherCloudSync = jest.fn<Response, [{ request: Request }]>(() =>
      HttpResponse.json({ name: "cloud-sync", version: "2.0.0" }),
    );
    server.use(http.get("https://other-cloudsync.test/_info", info => otherCloudSync(info)));

    const { result } = renderLedgerSyncHook(() => useLedgerSyncServiceStatus({ client }), {
      extraArgument: ledgerSyncBackendsExtra({
        ...LEDGER_SYNC_TEST_BACKENDS,
        cloudSyncApiBaseUrl: "https://other-cloudsync.test",
      }),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(otherCloudSync).toHaveBeenCalledTimes(1);
    expect(endpoints.cloudSyncStatus).not.toHaveBeenCalled();
  });

  it("should keep each status in the cache of its own api", async () => {
    const { result, store } = renderStatus();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const keyRingCache = Object.values(store.getState().ledgerSyncApi.queries).map(e => e?.data);
    const cloudSyncCache = Object.values(store.getState().cloudSyncApi.queries).map(e => e?.data);
    expect(keyRingCache).toEqual([{ name: "trustchain-backend", version: "1.0.0" }]);
    expect(cloudSyncCache).toEqual([{ name: "cloud-sync", version: "1.0.0" }]);
  });

  it("should report the failure of the key ring backend as the client rejects it", async () => {
    endpoints.keyRingStatus.mockImplementation(() =>
      HttpResponse.json({ message: "unknown route" }, { status: 404 }),
    );
    startRetryClock();
    const { result } = renderStatus();

    await waitFor(() => expect(result.current.isError).toBe(true), RETRIES_DONE);
    expect(result.current.error).toMatchObject({ name: "LedgerAPI4xx", message: "unknown route" });
  });

  it("should report the failure of one backend", async () => {
    endpoints.cloudSyncStatus.mockImplementation(() => HttpResponse.json({}, { status: 500 }));
    startRetryClock();
    const { result } = renderStatus();

    await waitFor(() => expect(result.current.isError).toBe(true), RETRIES_DONE);
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.isLoading).toBe(false);
  });

  it("should fetch nothing when the app disables it", async () => {
    const { result } = renderStatus(false);

    await new Promise(resolve => setTimeout(resolve, 20));
    expect(endpoints.keyRingStatus).not.toHaveBeenCalled();
    expect(endpoints.cloudSyncStatus).not.toHaveBeenCalled();
    expect(result.current).toEqual({ error: null, isLoading: false, isError: false });
  });

  it("should fetch both statuses when the app enables it", async () => {
    const { result } = renderStatus(true);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(endpoints.keyRingStatus).toHaveBeenCalledTimes(1);
    expect(endpoints.cloudSyncStatus).toHaveBeenCalledTimes(1);
  });

  it("should retry a failure 3 times, as the query library did by default", async () => {
    endpoints.cloudSyncStatus.mockImplementation(() => HttpResponse.json({}, { status: 500 }));
    startRetryClock();
    const { result } = renderStatus();

    await waitFor(() => expect(result.current.isError).toBe(true), RETRIES_DONE);
    expect(endpoints.cloudSyncStatus).toHaveBeenCalledTimes(4);
    expect(endpoints.keyRingStatus).toHaveBeenCalledTimes(1);
  });

  it("should retry a client error of the Cloud Sync status 3 times, like the key ring status", async () => {
    endpoints.cloudSyncStatus.mockImplementation(() => HttpResponse.json({}, { status: 404 }));
    startRetryClock();
    const { result } = renderStatus();

    await waitFor(() => expect(result.current.isError).toBe(true), RETRIES_DONE);
    expect(endpoints.cloudSyncStatus).toHaveBeenCalledTimes(4);
  });

  it("should fetch both statuses again when the window gets the focus", async () => {
    const { result, store } = renderStatus();
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    await waitFor(() => expect(endpoints.cloudSyncStatus).toHaveBeenCalledTimes(2));
    expect(endpoints.keyRingStatus).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it("should fetch both statuses again when the screen mounts again on the same store", async () => {
    const { result, store, unmount } = renderStatus();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    unmount();

    const remounted = renderHook(() => useLedgerSyncServiceStatus({ client }), {
      wrapper: function StoreProvider({ children }: Readonly<{ children: ReactNode }>) {
        return createElement(Provider, { store } as ComponentProps<typeof Provider>, children);
      },
    });

    await waitFor(() => expect(endpoints.keyRingStatus).toHaveBeenCalledTimes(2));
    expect(endpoints.cloudSyncStatus).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(remounted.result.current.isLoading).toBe(false));
  });

  it("should fetch both statuses again when the network comes back after a success", async () => {
    const { result, store } = renderStatus();
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    await waitFor(() => expect(endpoints.keyRingStatus).toHaveBeenCalledTimes(2));
    expect(endpoints.cloudSyncStatus).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it("should keep the failure when the network goes down", async () => {
    endpoints.keyRingStatus.mockImplementation(() =>
      HttpResponse.json({ message: "unknown route" }, { status: 404 }),
    );
    startRetryClock();
    const { result, store } = renderStatus();
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(result.current.isError).toBe(true), RETRIES_DONE);
    const failure = result.current.error;

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    await act(() => jest.advanceTimersByTimeAsync(50));
    expect(result.current).toEqual({ error: failure, isLoading: false, isError: true });
    unsubscribe();
  });

  it("should keep the failure and the status while the network stays down longer than the cache lifetime", async () => {
    endpoints.keyRingStatus.mockImplementation(() =>
      HttpResponse.json({ message: "unknown route" }, { status: 404 }),
    );
    startRetryClock();
    const { result, store } = renderStatus();
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(result.current.isError).toBe(true), RETRIES_DONE);
    const failure = result.current.error;

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    await act(() => jest.advanceTimersByTimeAsync(301_000));

    expect(result.current).toEqual({ error: failure, isLoading: false, isError: true });
    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toHaveLength(1);
    expect(Object.keys(store.getState().cloudSyncApi.queries)).toHaveLength(1);
    unsubscribe();
  });

  it("should fetch the key ring status through the new client once the client is rebuilt, also on focus", async () => {
    const status = { name: "trustchain-backend", version: "1.0.0" };
    const statusOld = jest.fn().mockResolvedValue(status);
    const statusNew = jest.fn().mockResolvedValue(status);
    const { result, store, rerender } = renderLedgerSyncHook(
      ({ client: current }) => useLedgerSyncServiceStatus({ client: current }),
      { initialProps: { client: fakeKeyRingClient({ serviceStatus: statusOld }) } },
    );
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(statusOld).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rerender({ client: fakeKeyRingClient({ serviceStatus: statusNew }) });
    await waitFor(() => expect(statusNew).toHaveBeenCalledTimes(1));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    await waitFor(() => expect(statusNew).toHaveBeenCalledTimes(2));
    expect(statusOld).toHaveBeenCalledTimes(1);
    // One status per client: the health of the old backend is not the one of the new.
    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toHaveLength(2);
    unsubscribe();
  });

  it("should keep the failure of a status request when the app disables it", async () => {
    endpoints.cloudSyncStatus.mockImplementation(() => HttpResponse.json({}, { status: 500 }));
    startRetryClock();
    const { result, rerender } = renderLedgerSyncHook(
      ({ enabled }: Readonly<{ enabled: boolean }>) =>
        useLedgerSyncServiceStatus({ client, enabled }),
      { initialProps: { enabled: true } },
    );
    await waitFor(() => expect(result.current.isError).toBe(true), RETRIES_DONE);

    rerender({ enabled: false });

    expect(result.current.isError).toBe(true);
    expect(result.current.error).not.toBeNull();
  });

  it("should be loading while the status of a rebuilt client is fetched", async () => {
    const status = { name: "trustchain-backend", version: "1.0.0" };
    const rebuilt = deferred<typeof status>();
    const { result, rerender } = renderLedgerSyncHook(
      ({ client: current }) => useLedgerSyncServiceStatus({ client: current }),
      {
        initialProps: {
          client: fakeKeyRingClient({ serviceStatus: jest.fn().mockResolvedValue(status) }),
        },
      },
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rerender({ client: fakeKeyRingClient({ serviceStatus: () => rebuilt.promise }) });

    await waitFor(() => expect(result.current.isLoading).toBe(true));
    rebuilt.resolve(status);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });

  it("should wait for the network to fetch the statuses", async () => {
    const { result, store, rerender } = renderLedgerSyncHook(
      ({ enabled }: Readonly<{ enabled: boolean }>) =>
        useLedgerSyncServiceStatus({ client, enabled }),
      { initialProps: { enabled: false } },
    );
    const unsubscribe = setupListeners(store.dispatch);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    rerender({ enabled: true });

    await new Promise(resolve => setTimeout(resolve, 50));
    expect(endpoints.keyRingStatus).not.toHaveBeenCalled();
    expect(result.current).toEqual({ error: null, isLoading: false, isError: false });

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => expect(endpoints.cloudSyncStatus).toHaveBeenCalledTimes(1));
    expect(endpoints.keyRingStatus).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});

// The retries wait 1, 2 and 4 seconds: on a fake clock that waitFor moves on.
const RETRIES_DONE = { timeout: 10_000 };

function startRetryClock() {
  jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
}
