import * as cacheModule from "@ledgerhq/live-network/cache";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { makeBridgeCacheSystem } from "./cache";

const mockBridge = {
  preload: jest.fn(),
  hydrate: jest.fn(),
  getPreloadStrategy: jest.fn(),
};

jest.mock("./", () => ({
  getCurrencyBridge: jest.fn(async () => mockBridge),
}));

const currency = { id: "some_currency" } as CryptoCurrency;

const makeSystem = () =>
  makeBridgeCacheSystem({
    saveData: () => Promise.resolve(),
    getData: () => Promise.resolve(null),
  });

describe("Bridge Cache preload strategy", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockBridge.preload.mockReset().mockResolvedValue({ preloaded: true });
    mockBridge.hydrate.mockReset();
    mockBridge.getPreloadStrategy.mockReset();
  });

  it("awaits a strategy returned as a promise and uses its max age", async () => {
    const makeLRUCache = jest.spyOn(cacheModule, "makeLRUCache");
    mockBridge.getPreloadStrategy.mockResolvedValue({ preloadMaxAge: 1234 });

    await makeSystem().prepareCurrency(currency);

    expect(makeLRUCache).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({ ttl: 1234 }),
    );
  });

  it("still takes a strategy returned synchronously", async () => {
    const makeLRUCache = jest.spyOn(cacheModule, "makeLRUCache");
    mockBridge.getPreloadStrategy.mockReturnValue({ preloadMaxAge: 55 });

    await makeSystem().prepareCurrency(currency);

    expect(makeLRUCache).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({ ttl: 55 }),
    );
  });

  it("keeps the cache while the max age is unchanged", async () => {
    mockBridge.getPreloadStrategy.mockResolvedValue({ preloadMaxAge: 1000 });
    const { prepareCurrency } = makeSystem();

    await prepareCurrency(currency);
    await prepareCurrency(currency);

    expect(mockBridge.preload).toHaveBeenCalledTimes(1);
  });

  it("builds a new cache when the resolved max age changes", async () => {
    mockBridge.getPreloadStrategy
      .mockResolvedValueOnce({ preloadMaxAge: 1000 })
      .mockResolvedValueOnce({ preloadMaxAge: 2000 });
    const { prepareCurrency } = makeSystem();

    await prepareCurrency(currency);
    await prepareCurrency(currency);

    expect(mockBridge.preload).toHaveBeenCalledTimes(2);
  });

  it("keeps the newer max age when an older strategy read resolves last", async () => {
    const makeLRUCache = jest.spyOn(cacheModule, "makeLRUCache");
    let resolveOld: (value: unknown) => void = () => {};
    mockBridge.getPreloadStrategy
      .mockImplementationOnce(() => new Promise(resolve => (resolveOld = resolve)))
      .mockResolvedValueOnce({ preloadMaxAge: 2000 });
    const { prepareCurrency } = makeSystem();

    const oldRequest = prepareCurrency(currency);
    await prepareCurrency(currency);
    resolveOld({ preloadMaxAge: 1000 });
    await oldRequest;

    expect(makeLRUCache).toHaveBeenCalledTimes(1);
    expect(makeLRUCache).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({ ttl: 2000 }),
    );
    expect(mockBridge.preload).toHaveBeenCalledTimes(1);
  });

  it("keeps a reused cache when an older strategy read resolves last", async () => {
    let resolveOld: (value: unknown) => void = () => {};
    mockBridge.getPreloadStrategy
      .mockResolvedValueOnce({ preloadMaxAge: 30_000 })
      .mockImplementationOnce(() => new Promise(resolve => (resolveOld = resolve)))
      .mockResolvedValueOnce({ preloadMaxAge: 30_000 });
    const { prepareCurrency } = makeSystem();
    await prepareCurrency(currency);

    const oldRequest = prepareCurrency(currency);
    await prepareCurrency(currency);
    resolveOld({ preloadMaxAge: 10_000 });
    await oldRequest;

    expect(mockBridge.preload).toHaveBeenCalledTimes(1);
  });

  it("drops the result of a preload that a cache with a newer max age superseded", async () => {
    const saveData = jest.fn(() => Promise.resolve());
    let releaseOld: (value: unknown) => void = () => {};
    mockBridge.preload
      .mockImplementationOnce(() => new Promise(resolve => (releaseOld = resolve)))
      .mockResolvedValueOnce({ generation: "new" });
    mockBridge.getPreloadStrategy
      .mockResolvedValueOnce({ preloadMaxAge: 1000 })
      .mockResolvedValueOnce({ preloadMaxAge: 2000 });
    const { prepareCurrency } = makeBridgeCacheSystem({
      saveData,
      getData: () => Promise.resolve(null),
    });

    const oldRequest = prepareCurrency(currency);
    await prepareCurrency(currency);
    releaseOld({ generation: "old" });
    await oldRequest;

    expect(saveData).toHaveBeenCalledTimes(1);
    expect(saveData).toHaveBeenCalledWith(currency, { generation: "new" });
    expect(mockBridge.hydrate).toHaveBeenCalledTimes(1);
  });

  it("waits for a save in progress before it saves a newer preload", async () => {
    const stored: unknown[] = [];
    const oldData = { generation: "old" };
    const newData = { generation: "new" };
    let oldSaveEntered: () => void = () => {};
    const oldSaveStarted = new Promise<void>(resolve => (oldSaveEntered = resolve));
    let releaseOldSave: () => void = () => {};
    const saveData = jest.fn((_currency: CryptoCurrency, data: unknown) => {
      if (data !== oldData) {
        stored.push(data);
        return Promise.resolve();
      }
      oldSaveEntered();
      return new Promise<void>(resolve => {
        releaseOldSave = () => {
          stored.push(data);
          resolve();
        };
      });
    });
    mockBridge.preload.mockResolvedValueOnce(oldData).mockResolvedValueOnce(newData);
    mockBridge.getPreloadStrategy
      .mockResolvedValueOnce({ preloadMaxAge: 1000 })
      .mockResolvedValueOnce({ preloadMaxAge: 2000 });
    const { prepareCurrency } = makeBridgeCacheSystem({
      saveData,
      getData: () => Promise.resolve(null),
    });

    const oldRequest = prepareCurrency(currency);
    await oldSaveStarted;
    const newRequest = prepareCurrency(currency);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(saveData).toHaveBeenCalledTimes(1);

    releaseOldSave();
    await Promise.all([oldRequest, newRequest]);

    expect(stored).toEqual([oldData, newData]);
  });

  it("drops an older preload of the same cache that resolves after a newer one", async () => {
    const saveData = jest.fn(() => Promise.resolve());
    let releaseOld: (value: unknown) => void = () => {};
    mockBridge.preload
      .mockImplementationOnce(() => new Promise(resolve => (releaseOld = resolve)))
      .mockResolvedValueOnce({ generation: "new" });
    mockBridge.getPreloadStrategy.mockResolvedValue({ preloadMaxAge: 5 });
    const { prepareCurrency } = makeBridgeCacheSystem({
      saveData,
      getData: () => Promise.resolve(null),
    });

    const oldRequest = prepareCurrency(currency);
    // The pending entry expires, so the same cache starts a second preload.
    await new Promise(resolve => setTimeout(resolve, 20));
    await prepareCurrency(currency);
    releaseOld({ generation: "old" });

    await expect(oldRequest).resolves.toEqual({ generation: "old" });
    expect(saveData).toHaveBeenCalledTimes(1);
    expect(saveData).toHaveBeenCalledWith(currency, { generation: "new" });
    expect(mockBridge.hydrate).toHaveBeenCalledTimes(1);
    expect(mockBridge.hydrate).toHaveBeenCalledWith({ generation: "new" }, currency);
  });

  it("rejects the caller whose save failed and still runs the next save", async () => {
    const saveData = jest
      .fn()
      .mockRejectedValueOnce(new Error("disk full"))
      .mockResolvedValueOnce(undefined);
    mockBridge.preload
      .mockResolvedValueOnce({ generation: "old" })
      .mockResolvedValueOnce({ generation: "new" });
    mockBridge.getPreloadStrategy.mockResolvedValue({ preloadMaxAge: 1000 });
    const { prepareCurrency } = makeBridgeCacheSystem({
      saveData,
      getData: () => Promise.resolve(null),
    });

    await expect(prepareCurrency(currency)).rejects.toThrow("disk full");
    await prepareCurrency(currency);

    expect(saveData).toHaveBeenCalledTimes(2);
    expect(saveData).toHaveBeenLastCalledWith(currency, { generation: "new" });
  });

  it("falls back to the default max age without a strategy", async () => {
    const makeLRUCache = jest.spyOn(cacheModule, "makeLRUCache");
    mockBridge.getPreloadStrategy.mockReturnValue(undefined);

    await makeSystem().prepareCurrency(currency);

    expect(makeLRUCache).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({ ttl: 5 * 60 * 1000 }),
    );
  });
});
