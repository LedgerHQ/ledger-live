import { Suspense, type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { act, render, renderHook, screen } from "@testing-library/react";
import type { CoinUI, CoinUILoaders } from "./contract";
import { CoinUIHostMissingError } from "./errors";
import { mockCoinUIHost } from "./host.mock";
import { createCoinUIMiddleware } from "./middleware";
import { useCoinUI } from "./useCoinUI";
import { useCoinUIHost } from "./useCoinUIHost";

const coinUI: CoinUI = { accountDetail: { Delegations: () => null } };
const host = mockCoinUIHost();

const makeStore = (loaders: CoinUILoaders, loadHost = async () => host) =>
  configureStore({
    reducer: (state: null = null) => state,
    middleware: getDefault => getDefault().concat(createCoinUIMiddleware({ loaders, loadHost })),
  });

const storeWrapper =
  (store: ReturnType<typeof makeStore>) =>
  ({ children }: { children: ReactNode }) => (
    <Provider store={store}>
      <Suspense fallback={null}>{children}</Suspense>
    </Provider>
  );

const withoutMiddleware = ({ children }: { children: ReactNode }) => (
  <Provider store={configureStore({ reducer: (state: null = null) => state })}>{children}</Provider>
);

const Probe = () => (
  <span>{useCoinUI("tron").accountDetail?.Delegations ? "loaded" : "empty"}</span>
);

describe("useCoinUI", () => {
  it("suspends while the family loads, then returns its coin UI", async () => {
    const resolvers: Array<(value: CoinUI) => void> = [];
    const store = makeStore({
      tron: () => new Promise<CoinUI>(resolve => resolvers.push(resolve)),
    });

    await act(async () => {
      render(
        <Provider store={store}>
          <Suspense fallback={<span>loading</span>}>
            <Probe />
          </Suspense>
        </Provider>,
      );
    });
    expect(screen.getByText("loading")).toBeTruthy();

    await act(async () => {
      resolvers.forEach(resolve => resolve(coinUI));
    });
    expect(screen.getByText("loaded")).toBeTruthy();
  });

  it("returns an empty coin UI for an unknown family without suspending", () => {
    const { result } = renderHook(() => useCoinUI("unknown"), {
      wrapper: storeWrapper(makeStore({})),
    });

    expect(result.current).toEqual({});
  });

  it("returns an empty coin UI without a family", () => {
    const { result } = renderHook(() => useCoinUI(undefined), {
      wrapper: storeWrapper(makeStore({ tron: () => Promise.resolve(coinUI) })),
    });

    expect(result.current).toEqual({});
  });

  it("returns a frozen empty coin UI without the middleware", () => {
    const { result } = renderHook(() => useCoinUI("tron"), { wrapper: withoutMiddleware });

    expect(result.current).toEqual({});
    expect(Object.isFrozen(result.current)).toBe(true);
  });
});

describe("useCoinUIHost", () => {
  it("suspends while the host loads, then returns it", async () => {
    let resolveHost: (value: typeof host) => void = () => undefined;
    const loadHost = jest.fn(() => new Promise<typeof host>(resolve => (resolveHost = resolve)));
    const store = makeStore({}, loadHost);
    const HostProbe = () => <span>{useCoinUIHost().useEarnLabel()}</span>;

    await act(async () => {
      render(
        <Provider store={store}>
          <Suspense fallback={<span>loading</span>}>
            <HostProbe />
          </Suspense>
        </Provider>,
      );
    });
    expect(screen.getByText("loading")).toBeTruthy();

    await act(async () => resolveHost(host));
    expect(screen.getByText("Earn")).toBeTruthy();
    expect(loadHost).toHaveBeenCalledTimes(1);
  });

  it("returns the host loaded by the middleware, loading it once", async () => {
    const loadHost = jest.fn(async () => host);
    const { result } = await act(async () =>
      renderHook(() => useCoinUIHost(), { wrapper: storeWrapper(makeStore({}, loadHost)) }),
    );

    expect(result.current).toBe(host);

    expect(loadHost).toHaveBeenCalledTimes(1);
  });

  it("throws a CoinUIHostMissingError without the middleware", () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => renderHook(() => useCoinUIHost(), { wrapper: withoutMiddleware })).toThrow(
      CoinUIHostMissingError,
    );
    expect(new CoinUIHostMissingError().name).toBe("CoinUIHostMissingError");

    jest.restoreAllMocks();
  });
});
