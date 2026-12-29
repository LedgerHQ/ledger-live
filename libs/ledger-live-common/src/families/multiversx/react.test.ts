/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { listen } from "@ledgerhq/logs";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { multiversxDefaults } from "@ledgerhq/coin-multiversx/config";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { liveConfig } from "../../config/sharedConfig";
import {
  useMultiversXProviders,
  useMultiversXRandomizedProviders,
  useSearchValidators,
} from "./react";

const PROVIDERS_URL = `${multiversxDefaults.elrond.delegationApiEndpoint}/providers`;
const PROVIDERS = ["erd1alpha", "erd1beta", "erd1gamma", "erd1delta"].map(contract => {
  return {
    contract,
    identity: { name: contract },
    maxDelegationCap: "0",
    totalActiveStake: "0",
    withDelegationCap: false,
  };
});

const server = setupServer();
const providersEndpoint = jest.fn(() => HttpResponse.json(PROVIDERS));
const providersHandler = http.get(PROVIDERS_URL, providersEndpoint);

// The hook caches the providers per currency: each test moves the clock past that cache.
const getRealNow = Date.now.bind(Date);
let clockOffset = 0;

describe("MultiversX provider hooks", () => {
  beforeAll(() => {
    LiveConfig.setConfig(liveConfig);
    server.listen({ onUnhandledRequest: "error" });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    clockOffset += 31 * 60 * 1000;
    jest.spyOn(Date, "now").mockImplementation(() => getRealNow() + clockOffset);
    server.use(providersHandler);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    server.resetHandlers();
  });

  afterAll(() => {
    server.close();
  });

  it("returns an empty list until the providers load, then the providers", async () => {
    const { result } = renderHook(() => useMultiversXProviders("elrond"));

    expect(result.current).toEqual([]);
    await waitFor(() => expect(result.current).toEqual(PROVIDERS));
  });

  it("requests the providers once for every screen that reads them", async () => {
    const first = renderHook(() => useMultiversXProviders("elrond"));
    const second = renderHook(() => useMultiversXRandomizedProviders("elrond"));

    await waitFor(() => expect(first.result.current).toEqual(PROVIDERS));
    await waitFor(() => expect(second.result.current).toHaveLength(PROVIDERS.length));
    expect(providersEndpoint).toHaveBeenCalledTimes(1);
  });

  it("keeps an empty list when the request fails, and retries on the next mount", async () => {
    const logs: string[] = [];

    const unsubscribe = listen(entry => {
      if (entry.type === "multiversx/providers") logs.push(entry.message ?? "");
    });

    server.use(http.get(PROVIDERS_URL, () => new HttpResponse(null, { status: 500 })));
    const firstMount = renderHook(() => useMultiversXProviders("elrond"));

    await waitFor(() => expect(logs).toHaveLength(1), { timeout: 10_000 });
    unsubscribe();
    expect(firstMount.result.current).toEqual([]);

    server.use(providersHandler);
    const secondMount = renderHook(() => useMultiversXProviders("elrond"));

    await waitFor(() => expect(secondMount.result.current).toEqual(PROVIDERS));
  }, 15_000);

  it("retries a failed request and updates the mounted screen", async () => {
    jest.useFakeTimers({ doNotFake: ["Date", "nextTick", "queueMicrotask", "setImmediate"] });
    server.use(http.get(PROVIDERS_URL, () => new HttpResponse(null, { status: 400 })));
    const { result } = renderHook(() => useMultiversXProviders("elrond"));

    await waitFor(() => expect(jest.getTimerCount()).toBe(1));
    expect(result.current).toEqual([]);

    server.use(providersHandler);
    await act(() => jest.advanceTimersByTimeAsync(30 * 1000));

    await waitFor(() => expect(result.current).toEqual(PROVIDERS));
  });

  it("returns every provider in the randomized list", async () => {
    const { result } = renderHook(() => useMultiversXRandomizedProviders("elrond"));

    await waitFor(() => expect(result.current).toHaveLength(PROVIDERS.length));
    expect(result.current).toEqual(expect.arrayContaining(PROVIDERS));
  });

  it("keeps the same randomized list across re-renders, before and after loading", async () => {
    const { result, rerender } = renderHook(() => useMultiversXRandomizedProviders("elrond"));
    const loading = result.current;
    rerender();
    expect(result.current).toBe(loading);

    await waitFor(() => expect(result.current).toHaveLength(PROVIDERS.length));
    const loaded = result.current;
    rerender();
    expect(result.current).toBe(loaded);
  });

  it("lets the validator search flag the loaded providers", async () => {
    const { result } = renderHook(() => useSearchValidators(useMultiversXProviders("elrond"), ""));

    await waitFor(() => expect(result.current).toHaveLength(PROVIDERS.length));
    expect(result.current).toEqual(
      PROVIDERS.map(provider => expect.objectContaining({ ...provider, disabled: false })),
    );
  });
});
