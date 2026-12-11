import { configureStore } from "@reduxjs/toolkit";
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

describe("cloudSyncApi base query", () => {
  let fetchSpy: jest.SpyInstance;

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
    jest.useFakeTimers();
    fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(new Response("down", { status: 503 })));
  });

  afterEach(() => {
    jest.useRealTimers();
    fetchSpy.mockRestore();
  });

  it("retries a failed query 3 times, after 1, 2 and 4 seconds", async () => {
    const { api, store } = probeStore();
    const request = store.dispatch(api.endpoints.probeQuery.initiate("https://cloud.test/_info"));

    await jest.advanceTimersByTimeAsync(0);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(999);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1999);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    await jest.advanceTimersByTimeAsync(3999);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    await jest.advanceTimersByTimeAsync(1);
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    expect((await request).isError).toBe(true);
    await jest.advanceTimersByTimeAsync(60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it("retries a query that failed with a client error too", async () => {
    fetchSpy.mockImplementation(() => Promise.resolve(new Response("nope", { status: 404 })));
    const { api, store } = probeStore();
    const request = store.dispatch(api.endpoints.probeQuery.initiate("https://cloud.test/_info"));

    await jest.advanceTimersByTimeAsync(60_000);

    expect((await request).isError).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it("never retries a mutation", async () => {
    const { api, store } = probeStore();
    const request = store.dispatch(api.endpoints.probeMutation.initiate("https://cloud.test/x"));

    await jest.advanceTimersByTimeAsync(60_000);

    expect((await request).error).toBeDefined();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
