/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { fetchPoolList } from "@ledgerhq/coin-cardano/api/getPools";
import type { APIGetPoolList, StakePool } from "@ledgerhq/coin-cardano/api/api-types";
import { cardanoDefaults } from "@ledgerhq/coin-cardano/config";
import { cardanoConfig } from "./config";
import { getDRep } from "./drep";
import { useCardanoFamilyPools, useDRepName } from "./react";

jest.mock("./drep");

jest.mock("@ledgerhq/coin-cardano/api/getPools", () => ({
  ...jest.requireActual("@ledgerhq/coin-cardano/api/getPools"),
  fetchPoolList: jest.fn(),
}));

const mockFetchPoolList = jest.mocked(fetchPoolList);

const pool = (poolId: string): StakePool => ({
  poolId,
  name: undefined,
  ticker: undefined,
  website: undefined,
  margin: "0",
  cost: "0",
  pledge: "0",
  retiredEpoch: undefined,
  liveStake: "0",
});
const page = (...pools: StakePool[]): APIGetPoolList => ({
  pageNo: 1,
  limit: 100,
  count: pools.length,
  pools,
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => {
    resolve = r;
  });
  return { promise, resolve: (value: T) => resolve(value) };
}

describe("useCardanoFamilyPools", () => {
  const cardano = getCryptoCurrencyById("cardano");
  let savedConfig: typeof LiveConfig.instance.config;

  beforeEach(() => {
    savedConfig = LiveConfig.instance.config;
    LiveConfig.setConfig(cardanoConfig);
  });

  afterEach(() => {
    LiveConfig.setConfig(savedConfig);
    jest.clearAllMocks();
  });

  it("should drop a page requested before a new search once that search has answered", async () => {
    const stalePage = deferred<APIGetPoolList>();
    mockFetchPoolList
      .mockResolvedValueOnce(page(pool("first")))
      .mockReturnValueOnce(stalePage.promise)
      .mockResolvedValueOnce(page(pool("searched")));

    const { result } = renderHook(() => useCardanoFamilyPools(cardano));
    await waitFor(() => expect(result.current.pools).toEqual([pool("first")]));

    act(() => result.current.onScrollEndReached());
    act(() => result.current.setSearchQuery("searched"));
    await waitFor(() => expect(result.current.pools).toEqual([pool("searched")]), {
      timeout: 2000,
    });

    await act(async () => stalePage.resolve(page(pool("stale"))));

    expect(result.current.pools).toEqual([pool("searched")]);
    expect(result.current.isPaginating).toBe(false);
  });

  it("should request pages of the configured size", async () => {
    mockFetchPoolList.mockResolvedValue(page(pool("first")));

    renderHook(() => useCardanoFamilyPools(cardano));

    await waitFor(() => expect(mockFetchPoolList).toHaveBeenCalled());
    expect(mockFetchPoolList.mock.calls[0][3]).toBe(cardanoDefaults.cardano.validators.batchSize);
  });
});

describe("useDRepName", () => {
  const cardano = getCryptoCurrencyById("cardano");
  const DREP_ID = "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx";
  const OTHER_ID = "drep1y2fuq57as394eh7674mux3gpc6u8vqh8a7yfyd5p0npmnwg4aj6j8";
  const found = (name: string | undefined) => ({ dRepId: DREP_ID, name, retired: false });

  afterEach(() => jest.resetAllMocks());

  it("gives the name once the DRep is found", async () => {
    jest.mocked(getDRep).mockResolvedValue(found("Army of Spies"));

    const { result } = renderHook(() => useDRepName(cardano, DREP_ID));

    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBe("Army of Spies"));
  });

  it("gives no name for a DRep without one", async () => {
    jest.mocked(getDRep).mockResolvedValue(found(undefined));

    const { result } = renderHook(() => useDRepName(cardano, DREP_ID));

    await waitFor(() => expect(getDRep).toHaveBeenCalled());
    expect(result.current).toBeUndefined();
  });

  it("gives no name when the lookup fails", async () => {
    jest.mocked(getDRep).mockRejectedValue(new Error("boom"));

    const { result } = renderHook(() => useDRepName(cardano, DREP_ID));

    await waitFor(() => expect(getDRep).toHaveBeenCalled());
    expect(result.current).toBeUndefined();
  });

  it("looks nothing up without a DRep ID", () => {
    const { result } = renderHook(() => useDRepName(cardano, undefined));

    expect(result.current).toBeUndefined();
    expect(getDRep).not.toHaveBeenCalled();
  });

  it("does not show the name of the previous DRep for a new one", async () => {
    jest.mocked(getDRep).mockResolvedValueOnce(found("Army of Spies"));
    const { result, rerender } = renderHook(({ id }) => useDRepName(cardano, id), {
      initialProps: { id: DREP_ID },
    });
    await waitFor(() => expect(result.current).toBe("Army of Spies"));

    jest.mocked(getDRep).mockReturnValueOnce(new Promise(() => {}));
    rerender({ id: OTHER_ID });

    expect(result.current).toBeUndefined();
  });

  it("does not show a name found on another network for the same DRep ID", async () => {
    const testnet = getCryptoCurrencyById("cardano_testnet");
    jest.mocked(getDRep).mockResolvedValueOnce(found("Army of Spies"));
    const { result, rerender } = renderHook(({ currency }) => useDRepName(currency, DREP_ID), {
      initialProps: { currency: cardano },
    });
    await waitFor(() => expect(result.current).toBe("Army of Spies"));

    jest.mocked(getDRep).mockRejectedValueOnce(new Error("boom"));
    rerender({ currency: testnet });

    expect(result.current).toBeUndefined();
    await waitFor(() => expect(getDRep).toHaveBeenCalledTimes(2));
    expect(result.current).toBeUndefined();
  });
});
