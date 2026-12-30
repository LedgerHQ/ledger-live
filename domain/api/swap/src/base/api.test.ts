import { configureStore } from "@reduxjs/toolkit";
import { createAuthMiddleware, type AuthProvider } from "@shared/auth";
import { swapApi, swapApiExtra } from "./api";

const ledgerClientVersion = "1.2.3";

const unauthenticatedProvider: AuthProvider = {
  withToken: ({ queryFn }) => queryFn(),
};

describe("swapApiExtra", () => {
  it("throws when the config is incomplete", () => {
    const getSwapApiBaseUrl = () => "https://swap.test";

    // @ts-expect-error getSwapApiBaseUrl must be a function
    expect(() => swapApiExtra({ getSwapApiBaseUrl: "url", ledgerClientVersion })).toThrow();
    expect(() => swapApiExtra({ getSwapApiBaseUrl, ledgerClientVersion: "" })).toThrow();
  });
});

describe("swapBaseQuery", () => {
  let fetchSpy: jest.SpyInstance;

  function probeStore(getSwapApiBaseUrl: () => string) {
    const api = swapApi.injectEndpoints({
      endpoints: build => ({ probe: build.query<unknown, void>({ query: () => "/probe" }) }),
      overrideExisting: true,
    });
    const store = configureStore({
      reducer: { [swapApi.reducerPath]: swapApi.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware({
          serializableCheck: false,
          thunk: { extraArgument: swapApiExtra({ getSwapApiBaseUrl, ledgerClientVersion }) },
        })
          .concat(
            createAuthMiddleware({
              createAuthProvider: () => unauthenticatedProvider,
              isFeatureEnabled: () => true,
            }),
          )
          .concat(swapApi.middleware),
    });
    return { api, store };
  }

  beforeEach(() => {
    fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({ ok: true }));
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("reads the base url on each request and sends the client version", async () => {
    let baseUrl = "https://swap.test";
    const { api, store } = probeStore(() => baseUrl);

    await store.dispatch(api.endpoints.probe.initiate());
    baseUrl = "https://swap-staging.test";
    const result = await store.dispatch(
      api.endpoints.probe.initiate(undefined, { forceRefetch: true }),
    );

    expect(result.data).toEqual({ ok: true });
    const requests = fetchSpy.mock.calls.map(([request]) => request as Request);
    expect(requests.map(request => request.url)).toEqual([
      "https://swap.test/probe",
      "https://swap-staging.test/probe",
    ]);
    expect(requests[0].headers.get("X-Ledger-Client-Version")).toBe(ledgerClientVersion);
  });

  it("fails without a request when the base url is empty", async () => {
    const { api, store } = probeStore(() => "");

    const result = await store.dispatch(api.endpoints.probe.initiate());

    expect(result.error).toEqual({
      status: "CUSTOM_ERROR",
      error: "getSwapApiBaseUrl() resolved to an empty value",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
