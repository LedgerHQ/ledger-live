import { configureStore } from "@reduxjs/toolkit";
import type { CoinUI } from "./contract";
import { mockCoinUIHost } from "./host.mock";
import { getCoinUIHost, resolveCoinUI } from "./internals";
import { createCoinUIMiddleware, preloadCoinUI } from "./middleware";

const coinUI: CoinUI = { accountDetail: { Delegations: () => null } };
const host = mockCoinUIHost();

const setup = (loaders: Parameters<typeof createCoinUIMiddleware>[0]["loaders"]) => {
  const reducer = jest.fn((state: null = null) => state);
  const store = configureStore({
    reducer,
    middleware: getDefault =>
      getDefault().concat(createCoinUIMiddleware({ loaders, loadHost: async () => host })),
  });
  reducer.mockClear();
  return { store, reducer };
};

describe("createCoinUIMiddleware", () => {
  it("answers a resolve request with the cached promise of the family, without reaching the reducers", async () => {
    const loader = jest.fn(() => Promise.resolve(coinUI));
    const { store, reducer } = setup({ tron: loader });

    const first = store.dispatch(resolveCoinUI("tron"));
    const second = store.dispatch(resolveCoinUI("tron"));

    expect(second).toBe(first);
    await expect(first).resolves.toBe(coinUI);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(reducer).not.toHaveBeenCalled();
  });

  it("answers a resolve request for an unknown family with a fulfilled empty coin UI", async () => {
    const { store } = setup({});

    const promise = store.dispatch(resolveCoinUI("unknown"));

    expect(promise).toMatchObject({ status: "fulfilled" });
    await expect(promise).resolves.toEqual({});
  });

  it("answers a host request with the cached promise of the host, without reaching the reducers", async () => {
    const { store, reducer } = setup({});

    const first = store.dispatch(getCoinUIHost());
    const second = store.dispatch(getCoinUIHost());

    expect(second).toBe(first);
    await expect(first).resolves.toBe(host);
    expect(reducer).not.toHaveBeenCalled();
  });

  it("starts loading the host with the first family request", async () => {
    const loadHost = jest.fn(async () => host);
    const store = configureStore({
      reducer: (state: null = null) => state,
      middleware: getDefault =>
        getDefault().concat(
          createCoinUIMiddleware({ loaders: { tron: () => Promise.resolve(coinUI) }, loadHost }),
        ),
    });
    expect(loadHost).not.toHaveBeenCalled();

    store.dispatch(resolveCoinUI("tron"));
    store.dispatch(preloadCoinUI("tron"));

    expect(loadHost).toHaveBeenCalledTimes(1);
    await expect(store.dispatch(getCoinUIHost())).resolves.toBe(host);
    expect(loadHost).toHaveBeenCalledTimes(1);
  });

  it("starts the load of a family on preload and swallows its failure", async () => {
    const loader = jest.fn(() => Promise.resolve(coinUI));
    const failing = jest.fn(() => Promise.reject(new Error("boom")));
    const { store, reducer } = setup({ tron: loader, evm: failing });

    store.dispatch(preloadCoinUI("tron"));
    store.dispatch(preloadCoinUI("evm"));

    expect(loader).toHaveBeenCalledTimes(1);
    expect(reducer).not.toHaveBeenCalled();
    await expect(store.dispatch(resolveCoinUI("tron"))).resolves.toBe(coinUI);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("lets every other action through", () => {
    const { store, reducer } = setup({});

    store.dispatch({ type: "other" });

    expect(reducer).toHaveBeenCalledTimes(1);
  });
});
