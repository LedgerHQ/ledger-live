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
import { useCardanoFamilyPools } from "./react";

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
