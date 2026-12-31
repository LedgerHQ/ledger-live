import React from "react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { evmDefaults } from "@ledgerhq/coin-evm/config";
import { Button } from "@ledgerhq/lumen-ui-rnative";
import { act, render, screen, waitFor } from "@tests/test-renderer";
import { server, http, HttpResponse, delay } from "@tests/server";
import { RegionRestrictedDrawer } from "LLM/features/Accounts/components/RegionRestrictedDrawer";
import { closeCurrencyRegionRestrictedDrawer } from "~/reducers/currencyRegionRestrictedDrawer";
import { useRegionGate } from "../hooks/useRegionGate";

const adi = getCryptoCurrencyById("adi");
const ethereum = getCryptoCurrencyById("ethereum");
const rpcUri = evmDefaults.adi.node.type === "external" ? evmDefaults.adi.node.uri : "";
const adiChainId = `0x${evmDefaults.adi.chainId.toString(16)}`;
const open = jest.fn();
const onCloseNavigation = jest.fn();

const status = (code: number) => () => new HttpResponse(null, { status: code });
const rpcAnswers = () => HttpResponse.json({ jsonrpc: "2.0", id: 1, result: adiChainId });

let adiRequests: string[] = [];

function mockAdi(
  explorer: () => Response | Promise<Response>,
  rpc: () => Response | Promise<Response>,
) {
  server.use(
    http.get("*/api/v2/config/backend-version", ({ request }) => {
      adiRequests.push(request.url);
      return explorer();
    }),
    http.post(rpcUri, ({ request }) => {
      adiRequests.push(request.url);
      return rpc();
    }),
  );
}

function Gate({ currency }: { currency: typeof adi | typeof ethereum }) {
  const gated = useRegionGate(open);
  return (
    <>
      <Button testID="start" onPress={() => gated({ currency, onCloseNavigation })}>
        Start
      </Button>
      <RegionRestrictedDrawer />
    </>
  );
}

async function start(currency: typeof adi | typeof ethereum = adi) {
  const view = render(<Gate currency={currency} />);
  await view.user.press(screen.getByTestId("start"));
  return view;
}

describe("useRegionGate", () => {
  beforeEach(() => {
    open.mockReset();
    onCloseNavigation.mockReset();
    adiRequests = [];
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the ADI block and closes the flow when the region is restricted", async () => {
    mockAdi(status(403), rpcAnswers);

    await start();

    expect(
      await screen.findByText(
        "ADI can't be reached from your region or network, so you can't add an ADI account right now.",
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText(`${adi.name} is not available in your region`)).toBeOnTheScreen();
    expect(open).not.toHaveBeenCalled();
    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
  });

  it("opens the flow without any message when the explorer answers", async () => {
    mockAdi(status(200), rpcAnswers);

    const { store } = await start();

    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    expect(store.getState().currencyRegionRestrictedDrawer.isOpen).toBe(false);
    expect(onCloseNavigation).not.toHaveBeenCalled();
  });

  it("opens the flow when the explorer and the rpc both fail", async () => {
    mockAdi(status(500), status(500));

    const { store } = await start();

    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    expect(store.getState().currencyRegionRestrictedDrawer.isOpen).toBe(false);
  });

  it("opens the flow without a loader when the probe answers quickly", async () => {
    mockAdi(status(200), rpcAnswers);

    await start();

    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId("region-check-loading")).toBeNull();
  });

  it("shows a loader for a slow probe, then closes it before opening the flow", async () => {
    mockAdi(async () => {
      await delay(700);
      return status(200)();
    }, rpcAnswers);

    const { store } = await start();

    expect(await screen.findByTestId("region-check-loading")).toBeOnTheScreen();
    expect(open).not.toHaveBeenCalled();
    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    expect(store.getState().currencyRegionRestrictedDrawer.isOpen).toBe(false);
  });

  it("turns the loader into the block when the slow probe says restricted", async () => {
    mockAdi(async () => {
      await delay(700);
      return status(403)();
    }, rpcAnswers);

    await start();

    expect(await screen.findByTestId("region-check-loading")).toBeOnTheScreen();
    expect(await screen.findByTestId("region-restricted-learn-more")).toBeOnTheScreen();
    expect(screen.queryByTestId("region-check-loading")).toBeNull();
    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
  });

  it("ignores a late result and cancels the flow when the loader is dismissed", async () => {
    mockAdi(async () => {
      await delay(900);
      return status(200)();
    }, rpcAnswers);

    const { store } = await start();
    await screen.findByTestId("region-check-loading");
    act(() => {
      store.dispatch(closeCurrencyRegionRestrictedDrawer());
    });

    await waitFor(() => expect(onCloseNavigation).toHaveBeenCalledTimes(1));
    expect(open).not.toHaveBeenCalled();
  });

  it("runs one check and opens the flow once when started twice during a slow probe", async () => {
    mockAdi(async () => {
      await delay(700);
      return status(200)();
    }, rpcAnswers);

    const { user, store } = await start();
    await user.press(screen.getByTestId("start"));

    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    expect(onCloseNavigation).not.toHaveBeenCalled();
    expect(store.getState().currencyRegionRestrictedDrawer.isOpen).toBe(false);
    expect(adiRequests.filter(url => url.includes("backend-version"))).toHaveLength(1);
  });

  it("lets a new start take over from a check whose loader was dismissed", async () => {
    mockAdi(async () => {
      await delay(900);
      return status(200)();
    }, rpcAnswers);

    const { user, store } = await start();
    await screen.findByTestId("region-check-loading");
    act(() => {
      store.dispatch(closeCurrencyRegionRestrictedDrawer());
    });
    await user.press(screen.getByTestId("start"));

    await waitFor(() => expect(open).toHaveBeenCalledTimes(1), { timeout: 3_000 });
    await act(() => delay(300));
    expect(open).toHaveBeenCalledTimes(1);
    expect(onCloseNavigation).not.toHaveBeenCalled();
    expect(store.getState().currencyRegionRestrictedDrawer.isOpen).toBe(false);
  });

  // A longer limit: stepping the clock past the probe timeout also runs every frame of the loader.
  it("keeps the loader until the probe timeout, then opens the flow", async () => {
    jest.useFakeTimers({ advanceTimers: true });
    mockAdi(async () => {
      await delay("infinite");
      return status(200)();
    }, status(500));

    const { store } = await start();

    expect(await screen.findByTestId("region-check-loading")).toBeOnTheScreen();
    expect(open).not.toHaveBeenCalled();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5_500);
    });

    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    expect(store.getState().currencyRegionRestrictedDrawer.isOpen).toBe(false);
    expect(onCloseNavigation).not.toHaveBeenCalled();
  }, 15_000);

  it("opens at once, with no loader and no request to the ADI hosts, for another currency", async () => {
    mockAdi(status(403), rpcAnswers);

    await start(ethereum);

    expect(open).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("region-check-loading")).toBeNull();
    expect(adiRequests).toEqual([]);
  });
});
