import { configureStore } from "@reduxjs/toolkit";
import { http } from "msw";
import { setupServer } from "msw/node";
import { cloudSyncApi } from "./api";

// Captured at import time: the tests below inject into this same api object.
const OWN_ENDPOINT_NAMES = Object.keys(cloudSyncApi.endpoints);

describe("cloudSyncApi", () => {
  it("has the correct reducer path", () => {
    expect(cloudSyncApi.reducerPath).toBe("cloudSyncApi");
  });

  it("declares no endpoints of its own", () => {
    expect(OWN_ENDPOINT_NAMES).toHaveLength(0);
  });
});

const endpoint = jest.fn<Response, []>();
const server = setupServer(http.all("https://cloud.test/*", () => endpoint()));

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

describe("cloudSyncApi base query", () => {
  // The base query is private, so drive it the way a use case does: through injected endpoints.
  function probeStore() {
    const api = cloudSyncApi.injectEndpoints({
      endpoints: build => ({
        probeQuery: build.query<unknown, string>({ query: url => ({ url }) }),
        probeMutation: build.mutation<unknown, string>({
          query: url => ({ url, method: "POST", body: {} }),
        }),
      }),
      overrideExisting: true,
    });
    const store = configureStore({
      reducer: { [cloudSyncApi.reducerPath]: cloudSyncApi.reducer },
      middleware: gdm => gdm().concat(cloudSyncApi.middleware),
    });
    return { api, store };
  }

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
    endpoint.mockReset().mockImplementation(() => new Response("down", { status: 503 }));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("retries a failed query 3 times, after 1, 2 and 4 seconds", async () => {
    const { api, store } = probeStore();
    const request = store.dispatch(api.endpoints.probeQuery.initiate("https://cloud.test/_info"));

    await jest.advanceTimersByTimeAsync(0);
    expect(endpoint).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(999);
    expect(endpoint).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(endpoint).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1999);
    expect(endpoint).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1);
    expect(endpoint).toHaveBeenCalledTimes(3);
    await jest.advanceTimersByTimeAsync(3999);
    expect(endpoint).toHaveBeenCalledTimes(3);
    await jest.advanceTimersByTimeAsync(1);
    expect(endpoint).toHaveBeenCalledTimes(4);

    expect((await request).isError).toBe(true);
    await jest.advanceTimersByTimeAsync(60_000);
    expect(endpoint).toHaveBeenCalledTimes(4);
  });

  it("retries a query that failed with a client error too", async () => {
    endpoint.mockImplementation(() => new Response("nope", { status: 404 }));
    const { api, store } = probeStore();
    const request = store.dispatch(api.endpoints.probeQuery.initiate("https://cloud.test/_info"));

    await jest.advanceTimersByTimeAsync(60_000);

    expect((await request).isError).toBe(true);
    expect(endpoint).toHaveBeenCalledTimes(4);
  });

  it("waits for the network before retrying a query, and fails only once it is up", async () => {
    endpoint
      .mockImplementationOnce(() => new Response("down", { status: 503 }))
      .mockImplementation(
        () =>
          new Response(JSON.stringify({ up: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      );
    const { api, store } = probeStore();
    const request = store.dispatch(api.endpoints.probeQuery.initiate("https://cloud.test/_info"));
    let isSettled = false;
    void request.then(() => {
      isSettled = true;
    });
    await jest.advanceTimersByTimeAsync(0);
    expect(endpoint).toHaveBeenCalledTimes(1);

    store.dispatch(cloudSyncApi.internalActions.onOffline());
    await jest.advanceTimersByTimeAsync(60_000);
    expect(endpoint).toHaveBeenCalledTimes(1);
    expect(isSettled).toBe(false);

    store.dispatch(cloudSyncApi.internalActions.onOnline());
    await jest.advanceTimersByTimeAsync(1_000);

    expect(endpoint).toHaveBeenCalledTimes(2);
    expect((await request).data).toEqual({ up: true });
  });

  it("sends nothing while the network is down", async () => {
    const { api, store } = probeStore();
    store.dispatch(cloudSyncApi.internalActions.onOffline());

    const request = store.dispatch(api.endpoints.probeQuery.initiate("https://cloud.test/_info"));
    await jest.advanceTimersByTimeAsync(60_000);
    expect(endpoint).not.toHaveBeenCalled();

    request.abort();
    expect((await request).isError).toBe(true);
    expect(endpoint).not.toHaveBeenCalled();
  });

  it("never retries a mutation", async () => {
    const { api, store } = probeStore();
    const request = store.dispatch(api.endpoints.probeMutation.initiate("https://cloud.test/x"));

    await jest.advanceTimersByTimeAsync(60_000);

    expect((await request).error).toBeDefined();
    expect(endpoint).toHaveBeenCalledTimes(1);
  });
});
