import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { cloudSyncApi } from "@shared/api-services";
import {
  cloudSyncStatusApi,
  selectIsCloudSyncOnline,
  useGetCloudSyncServiceStatusQuery,
} from "./api";

const BASE_URL = "https://cloud-sync.test";
const INFO_URL = `${BASE_URL}/_info`;

// Wired the way the apps wire it: the store registers the service api, and the endpoint only
// exists because importing this package injected it.
function makeStore() {
  const store = configureStore({
    reducer: { [cloudSyncApi.reducerPath]: cloudSyncApi.reducer },
    middleware: gdm => gdm().concat(cloudSyncApi.middleware),
  });
  return store;
}

describe("cloudSyncStatusApi configuration", () => {
  it("is the Cloud Sync service api, mutated in place by injectEndpoints", () => {
    expect(cloudSyncStatusApi).toBe(cloudSyncApi);
    expect(cloudSyncStatusApi.reducerPath).toBe("cloudSyncApi");
  });

  it("exposes the status endpoint and its hook", () => {
    expect(cloudSyncStatusApi.endpoints.getCloudSyncServiceStatus).toBeDefined();
    expect(useGetCloudSyncServiceStatusQuery).toBeDefined();
  });
});

describe("getCloudSyncServiceStatus", () => {
  const server = setupServer();

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  afterEach(() => {
    server.resetHandlers();
    jest.useRealTimers();
  });
  afterAll(() => {
    server.close();
  });

  it("reads the status from the base url it is given", async () => {
    server.use(
      http.get(INFO_URL, () => HttpResponse.json({ name: "cloud-sync", version: "1.2.3" })),
    );
    const store = makeStore();

    const result = await store.dispatch(
      cloudSyncStatusApi.endpoints.getCloudSyncServiceStatus.initiate(BASE_URL),
    );

    expect(result.data).toEqual({ name: "cloud-sync", version: "1.2.3" });
  });

  it("keeps one cache entry per base url", async () => {
    server.use(
      http.get(INFO_URL, () => HttpResponse.json({ name: "cloud-sync", version: "1.2.3" })),
      http.get("https://staging.test/_info", () =>
        HttpResponse.json({ name: "cloud-sync", version: "9.9.9" }),
      ),
    );
    const store = makeStore();
    const { getCloudSyncServiceStatus } = cloudSyncStatusApi.endpoints;

    const production = await store.dispatch(getCloudSyncServiceStatus.initiate(BASE_URL));
    const staging = await store.dispatch(
      getCloudSyncServiceStatus.initiate("https://staging.test"),
    );

    expect(production.data?.version).toBe("1.2.3");
    expect(staging.data?.version).toBe("9.9.9");
  });

  it.each([
    ["an empty object", {}],
    ["a body with the wrong types", { name: 1, version: null }],
    ["a body without a version", { name: "cloud-sync" }],
  ])("is a query error on %s", async (_label, body) => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
    server.use(http.get(INFO_URL, () => HttpResponse.json(body)));
    const store = makeStore();

    const request = store.dispatch(
      cloudSyncStatusApi.endpoints.getCloudSyncServiceStatus.initiate(BASE_URL),
    );
    await jest.advanceTimersByTimeAsync(7000);
    const result = await request;

    expect(result.isError).toBe(true);
    expect(result.error).toMatchObject({ status: "CUSTOM_ERROR" });
    expect(JSON.stringify(result.error)).toContain("version");
  });

  it("sends a failed request again 3 times, after 1, 2 and 4 seconds", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
    let calls = 0;
    server.use(
      http.get(INFO_URL, () => {
        calls += 1;
        return new HttpResponse(null, { status: 503 });
      }),
    );
    const store = makeStore();

    const request = store.dispatch(
      cloudSyncStatusApi.endpoints.getCloudSyncServiceStatus.initiate(BASE_URL),
    );
    await jest.advanceTimersByTimeAsync(999);
    expect(calls).toBe(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(calls).toBe(2);
    await jest.advanceTimersByTimeAsync(1999);
    expect(calls).toBe(2);
    await jest.advanceTimersByTimeAsync(1);
    expect(calls).toBe(3);
    await jest.advanceTimersByTimeAsync(3999);
    expect(calls).toBe(3);
    await jest.advanceTimersByTimeAsync(1);
    expect(calls).toBe(4);

    expect((await request).error).toMatchObject({ status: 503 });
    await jest.advanceTimersByTimeAsync(60_000);
    expect(calls).toBe(4);
  });
});

describe("selectIsCloudSyncOnline", () => {
  it("is true without the Cloud Sync api in the state", () => {
    expect(selectIsCloudSyncOnline({})).toBe(true);
  });

  it("follows the network as setupListeners reports it", () => {
    const store = makeStore();
    const network = { goOffline: () => {} };
    const teardown = setupListeners(store.dispatch, (dispatch, actions) => {
      network.goOffline = () => dispatch(actions.onOffline());
      return () => {};
    });
    expect(selectIsCloudSyncOnline(store.getState())).toBe(true);

    network.goOffline();

    expect(selectIsCloudSyncOnline(store.getState())).toBe(false);
    teardown();
  });
});
