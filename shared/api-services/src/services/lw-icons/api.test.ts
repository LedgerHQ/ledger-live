import { configureStore } from "@reduxjs/toolkit";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { lwIconsApi, lwIconsApiExtra } from "./api";
import type { LwIconsApiExtra } from "./types";

const valid = { lwIconsCdnUrl: "https://lw-icons.test/cdn" };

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

  it("trims the url", () => {
    expect(lwIconsApiExtra({ lwIconsCdnUrl: " https://lw-icons.test/cdn " })).toEqual(valid);
  });

  it("throws when the url is missing or empty", () => {
    // @ts-expect-error — lwIconsCdnUrl is required
    expect(() => lwIconsApiExtra({})).toThrow();
    expect(() => lwIconsApiExtra({ lwIconsCdnUrl: "" })).toThrow();
  });
});

// The base query is private, so drive it the way a use case does: through an injected endpoint.
function probeStore(extra: unknown) {
  const api = lwIconsApi.injectEndpoints({
    endpoints: build => ({
      probe: build.query<unknown, void>({ query: () => "/probe" }),
    }),
    overrideExisting: true,
  });
  const store = configureStore({
    reducer: { [lwIconsApi.reducerPath]: lwIconsApi.reducer },
    middleware: gdm => gdm({ thunk: { extraArgument: extra } }).concat(lwIconsApi.middleware),
  });
  return { api, store };
}

const probe = jest.fn();
const server = setupServer(http.get("https://lw-icons.test/cdn/probe", probe));

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});

beforeEach(() => {
  probe.mockReset().mockImplementation(() => HttpResponse.json({ ok: true }));
});

afterAll(() => {
  server.close();
});

describe("lwIconsBaseQuery", () => {
  it("resolves requests against the configured CDN url", async () => {
    const { api, store } = probeStore(lwIconsApiExtra(valid));
    const result = await store.dispatch(api.endpoints.probe.initiate());

    expect(result.data).toEqual({ ok: true });
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it("sends no custom header, so the CDN read stays a simple request", async () => {
    const { api, store } = probeStore(lwIconsApiExtra(valid));
    await store.dispatch(api.endpoints.probe.initiate());

    const { headers } = probe.mock.calls[0][0].request;
    expect(headers.get("X-Ledger-Client-Version")).toBeNull();
    expect(headers.get("Content-Type")).toBeNull();
  });

  it("does not retry a server error", async () => {
    probe.mockImplementation(() => HttpResponse.json({}, { status: 503 }));

    const { api, store } = probeStore(lwIconsApiExtra(valid));
    const result = await store.dispatch(api.endpoints.probe.initiate());

    expect(result.error).toMatchObject({ status: 503 });
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it("fails without a request when the extraArgument is not configured", async () => {
    const { api, store } = probeStore({} as Partial<LwIconsApiExtra>);
    const result = await store.dispatch(api.endpoints.probe.initiate());

    expect(result.error).toMatchObject({ status: "CUSTOM_ERROR" });
    expect(probe).not.toHaveBeenCalled();
  });
});
