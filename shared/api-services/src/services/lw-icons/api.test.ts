import { configureStore } from "@reduxjs/toolkit";
import { lwIconsApi, lwIconsApiExtra, getLwIconsExtra } from "./api";
import type { LwIconsApiExtra } from "./types";

const valid = { lwIconsCdnUrl: "https://icons.test" };

// Captured at import time: the base query tests below inject into this same api object.
const OWN_ENDPOINT_NAMES = Object.keys(lwIconsApi.endpoints);

describe("lwIconsApi", () => {
  it("has the correct reducer path", () => {
    expect(lwIconsApi.reducerPath).toBe("lwIconsApi");
  });

  it("declares no endpoints of its own", () => {
    expect(OWN_ENDPOINT_NAMES).toHaveLength(0);
  });
});

describe("lwIconsApiExtra", () => {
  it("returns the validated config", () => {
    expect(lwIconsApiExtra(valid)).toEqual(valid);
  });

  it("throws when the url is missing or empty", () => {
    // @ts-expect-error — lwIconsCdnUrl is required
    expect(() => lwIconsApiExtra({})).toThrow();
    expect(() => lwIconsApiExtra({ lwIconsCdnUrl: "" })).toThrow();
  });
});

describe("getLwIconsExtra", () => {
  it("reads the config off the thunk extraArgument", () => {
    expect(getLwIconsExtra({ extra: valid })).toBe(valid);
  });
});

describe("lwIconsBaseQuery", () => {
  let fetchSpy: jest.SpyInstance;

  // The base query is private, so drive it the way a use case does: through an injected endpoint.
  function probeStore(extra: LwIconsApiExtra) {
    const api = lwIconsApi.injectEndpoints({
      endpoints: build => ({ probe: build.query<unknown, void>({ query: () => "/probe" }) }),
      overrideExisting: true,
    });
    const store = configureStore({
      reducer: { [lwIconsApi.reducerPath]: lwIconsApi.reducer },
      middleware: gdm => gdm({ thunk: { extraArgument: extra } }).concat(lwIconsApi.middleware),
    });
    return { api, store };
  }

  afterEach(() => {
    fetchSpy?.mockRestore();
  });

  it("resolves requests against the configured api url", async () => {
    fetchSpy = jest.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const { api, store } = probeStore(lwIconsApiExtra(valid));
    const result = await store.dispatch(api.endpoints.probe.initiate());

    expect(result.data).toEqual({ ok: true });
    expect((fetchSpy.mock.calls[0][0] as Request).url).toBe("https://icons.test/probe");
  });
});
