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
