import { Suspense, type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { act, render, screen } from "@testing-library/react";
import type { CoinUI, CoinUIHost, CoinUILoaders } from "./contract";
import { mockCoinUIHost } from "./host.mock";
import { CoinUIErrorBoundary } from "./CoinUIErrorBoundary";
import { createCoinUIMiddleware } from "./middleware";
import { useCoinUI } from "./useCoinUI";
import { useCoinUIHost } from "./useCoinUIHost";

const makeStore = (loaders: CoinUILoaders, loadHost = async () => mockCoinUIHost()) =>
  configureStore({
    reducer: (state: null = null) => state,
    middleware: getDefault => getDefault().concat(createCoinUIMiddleware({ loaders, loadHost })),
  });

const Probe = () => (
  <span>{useCoinUI("tron").accountDetail?.Delegations ? "loaded" : "empty"}</span>
);

const Failing = () => {
  throw new Error("slot failed");
};

const within = (store: ReturnType<typeof makeStore>, children: ReactNode) => (
  <Provider store={store}>
    <CoinUIErrorBoundary>
      <Suspense fallback={null}>{children}</Suspense>
    </CoinUIErrorBoundary>
  </Provider>
);

describe("CoinUIErrorBoundary", () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it("renders its children", () => {
    render(within(makeStore({}), <p>slot</p>));

    expect(screen.getByText("slot")).toBeTruthy();
  });

  it("renders nothing and warns when a child throws", () => {
    const { container } = render(within(makeStore({}), <Failing />));

    expect(container.innerHTML).toBe("");
    expect(warn).toHaveBeenCalledWith("coin UI slot failed to render", expect.any(Error));
  });

  it("renders nothing when the family fails to load, then loads it again on a remount", async () => {
    const loader = jest
      .fn<Promise<CoinUI>, []>()
      .mockRejectedValueOnce(new Error("chunk"))
      .mockRejectedValueOnce(new Error("chunk"))
      .mockRejectedValueOnce(new Error("chunk"))
      .mockResolvedValue({ accountDetail: { Delegations: () => null } });
    const store = makeStore({ tron: loader });
    const mount = (key: string) => (
      <Provider store={store}>
        <CoinUIErrorBoundary key={key}>
          <Suspense fallback={null}>
            <Probe />
          </Suspense>
        </CoinUIErrorBoundary>
      </Provider>
    );

    const { container, rerender } = await act(async () => render(mount("first")));
    await act(async () => undefined);

    expect(container.innerHTML).toBe("");
    expect(warn).toHaveBeenCalledWith("coin UI slot failed to render", expect.any(Error));
    expect(loader).toHaveBeenCalledTimes(3);

    await act(async () => rerender(mount("remounted")));

    expect(screen.getByText("loaded")).toBeTruthy();
    expect(loader).toHaveBeenCalledTimes(4);
  });

  it("renders nothing when the host fails to load, then loads it again on a remount", async () => {
    const loadHost = jest
      .fn<Promise<CoinUIHost>, []>()
      .mockRejectedValueOnce(new Error("chunk"))
      .mockRejectedValueOnce(new Error("chunk"))
      .mockRejectedValueOnce(new Error("chunk"))
      .mockResolvedValue(mockCoinUIHost());
    const store = makeStore({}, loadHost);
    const HostProbe = () => <span>{useCoinUIHost().useEarnLabel()}</span>;
    const mount = (key: string) => (
      <Provider store={store}>
        <CoinUIErrorBoundary key={key}>
          <Suspense fallback={null}>
            <HostProbe />
          </Suspense>
        </CoinUIErrorBoundary>
      </Provider>
    );

    const { container, rerender } = await act(async () => render(mount("first")));
    await act(async () => undefined);

    expect(container.innerHTML).toBe("");
    expect(warn).toHaveBeenCalledWith("coin UI slot failed to render", expect.any(Error));
    expect(loadHost).toHaveBeenCalledTimes(3);

    await act(async () => rerender(mount("remounted")));

    expect(screen.getByText("Earn")).toBeTruthy();
    expect(loadHost).toHaveBeenCalledTimes(4);
  });
});
