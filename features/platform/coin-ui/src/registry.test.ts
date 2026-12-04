import type { CoinUI } from "./contract";
import { mockCoinUIHost } from "./host.mock";
import { createCoinUIRegistry } from "./registry";

const coinUI: CoinUI = { accountDetail: { Delegations: () => null } };
const host = mockCoinUIHost();
const loadHost = () => Promise.resolve(host);

describe("createCoinUIRegistry", () => {
  it("runs a loader once and returns the same promise", async () => {
    const loader = jest.fn(() => Promise.resolve(coinUI));
    const registry = createCoinUIRegistry({ tron: loader }, loadHost);

    const first = registry.load("tron");
    const second = registry.load("tron");

    expect(second).toBe(first);
    await expect(first).resolves.toBe(coinUI);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("marks the promise fulfilled for React use() once settled", async () => {
    const registry = createCoinUIRegistry({ tron: () => Promise.resolve(coinUI) }, loadHost);

    const promise = registry.load("tron");
    await promise;

    expect(promise).toMatchObject({ status: "fulfilled", value: coinUI });
  });

  it("resolves an unknown family to a shared frozen empty coin UI, already fulfilled", async () => {
    const registry = createCoinUIRegistry({ tron: () => Promise.resolve(coinUI) }, loadHost);

    const promise = registry.load("unknown");

    expect(promise).toMatchObject({ status: "fulfilled" });
    const value = await promise;
    expect(value).toEqual({});
    expect(Object.isFrozen(value)).toBe(true);
    expect(registry.load("other")).toBe(promise);
  });

  it("does not resolve inherited object keys as families", async () => {
    const registry = createCoinUIRegistry({}, loadHost);

    await expect(registry.load("__proto__")).resolves.toEqual({});
    await expect(registry.load("toString")).resolves.toEqual({});
  });

  it("retries a failing loader before giving up, then keeps the rejection for whoever reads it again", async () => {
    const error = new Error("chunk failed");
    const loader = jest.fn(() => Promise.reject(error));
    const registry = createCoinUIRegistry({ tron: loader }, loadHost);

    const promise = registry.load("tron");

    await expect(promise).rejects.toBe(error);
    expect(loader).toHaveBeenCalledTimes(3);
    expect(registry.load("tron")).toBe(promise);
  });

  it("loads a failed family again once the failures are forgotten, and caches the success", async () => {
    const loader = jest.fn<Promise<CoinUI>, []>(() => Promise.reject(new Error("down")));
    const registry = createCoinUIRegistry({ tron: loader }, loadHost);
    await expect(registry.load("tron")).rejects.toThrow("down");
    registry.forgetFailed();
    loader.mockResolvedValue(coinUI);

    const second = registry.load("tron");

    await expect(second).resolves.toBe(coinUI);
    expect(registry.load("tron")).toBe(second);
  });

  it("does not forget a load that succeeded", async () => {
    const registry = createCoinUIRegistry({ tron: () => Promise.resolve(coinUI) }, loadHost);
    const promise = registry.load("tron");
    await promise;

    registry.forgetFailed();

    expect(registry.load("tron")).toBe(promise);
  });

  it("recovers when a retry succeeds", async () => {
    const loader = jest
      .fn()
      .mockRejectedValueOnce(new Error("transient"))
      .mockResolvedValue(coinUI);
    const registry = createCoinUIRegistry({ tron: loader }, loadHost);

    await expect(registry.load("tron")).resolves.toBe(coinUI);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("preload starts the load without a consumer and swallows failures", async () => {
    const loader = jest.fn(() => Promise.resolve(coinUI));
    const failing = jest.fn(() => Promise.reject(new Error("boom")));
    const registry = createCoinUIRegistry({ tron: loader, evm: failing }, loadHost);

    registry.preload("tron");
    registry.preload("evm");
    registry.preload("unknown");

    expect(loader).toHaveBeenCalledTimes(1);
    await expect(registry.load("tron")).resolves.toBe(coinUI);
    await expect(registry.load("evm")).rejects.toThrow("boom");
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("loads the host once, with the first family that has a loader, and not for an unknown family", async () => {
    const hostLoader = jest.fn(loadHost);
    const registry = createCoinUIRegistry({ tron: () => Promise.resolve(coinUI) }, hostLoader);

    registry.load("unknown");
    expect(hostLoader).not.toHaveBeenCalled();

    registry.load("tron");
    registry.preload("tron");

    expect(hostLoader).toHaveBeenCalledTimes(1);
    const promise = registry.loadHost();
    await expect(promise).resolves.toBe(host);
    expect(promise).toMatchObject({ status: "fulfilled", value: host });
    expect(hostLoader).toHaveBeenCalledTimes(1);
  });

  it("retries the host, keeps its rejection, and loads it again once failures are forgotten", async () => {
    const error = new Error("host chunk failed");
    const hostLoader = jest.fn<Promise<typeof host>, []>(() => Promise.reject(error));
    const registry = createCoinUIRegistry({}, hostLoader);

    const promise = registry.loadHost();
    await expect(promise).rejects.toBe(error);
    expect(hostLoader).toHaveBeenCalledTimes(3);
    expect(registry.loadHost()).toBe(promise);

    registry.forgetFailed();
    hostLoader.mockResolvedValue(host);
    await expect(registry.loadHost()).resolves.toBe(host);
  });

  it("does not forget a host that loaded", async () => {
    const registry = createCoinUIRegistry({}, loadHost);
    const promise = registry.loadHost();
    await promise;

    registry.forgetFailed();

    expect(registry.loadHost()).toBe(promise);
  });
});
