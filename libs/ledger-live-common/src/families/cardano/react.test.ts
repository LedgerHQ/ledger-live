/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { fetchPoolList } from "@ledgerhq/coin-cardano/api/getPools";
import type { APIGetPoolList, StakePool } from "@ledgerhq/coin-cardano/api/api-types";
import { cardanoDefaults } from "@ledgerhq/coin-cardano/config";
import { CardanoDRepListError } from "@ledgerhq/coin-cardano/errors";
import { BridgeSyncContext, BridgeSyncStateContext } from "../../bridge/react/context";
import type { BridgeSyncState, SyncState } from "../../bridge/react/types";
import { cardanoConfig } from "./config";
import { getDRep, listDReps, type DRepPage } from "./drep";
import { useCardanoFamilyPools, useClaimRejectionSync, useDRepList, useDRepName } from "./react";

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

describe("useDRepList", () => {
  const cardano = getCryptoCurrencyById("cardano");
  const dRep = (dRepId: string) => ({ dRepId, retired: false });
  const pageOf = (ids: string[], nextPageNo?: number): DRepPage => ({
    dReps: ids.map(dRep),
    ...(nextPageNo && { nextPageNo }),
  });
  const mockListDReps = jest.mocked(listDReps);
  const renderList = () =>
    renderHook(({ currency }) => useDRepList(currency), { initialProps: { currency: cardano } });
  type Rendered = ReturnType<typeof renderList>["result"];
  const idsOf = ({ current }: Rendered) => current.dReps.map(({ dRepId }) => dRepId);
  const search = async ({ current }: Rendered, text: string) => {
    act(() => current.setSearch(text));
    await act(async () => jest.advanceTimersByTime(500));
  };

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.resetAllMocks();
  });

  it("adds each next page until the last one", async () => {
    mockListDReps.mockResolvedValueOnce(pageOf(["a"], 2)).mockResolvedValueOnce(pageOf(["b"]));
    const { result } = renderList();
    expect(result.current).toMatchObject({ dReps: [], isLoading: true, canLoadMore: false });
    await waitFor(() => expect(result.current.canLoadMore).toBe(true));

    act(() => result.current.loadMore());

    await waitFor(() => expect(idsOf(result)).toEqual(["a", "b"]));
    expect(result.current).toMatchObject({ isLoading: false, canLoadMore: false });
    act(() => result.current.loadMore());
    expect(mockListDReps).toHaveBeenCalledTimes(2);
  });

  it("asks for a page once when the end is reached several times", async () => {
    mockListDReps
      .mockResolvedValueOnce(pageOf(["a"], 2))
      .mockReturnValueOnce(new Promise(() => {}));
    const { result } = renderList();
    await waitFor(() => expect(result.current.canLoadMore).toBe(true));

    act(() => result.current.loadMore());
    act(() => result.current.loadMore());

    expect(mockListDReps).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["is empty", pageOf([], 3)],
    ["only repeats known DReps", pageOf(["a"], 3)],
  ])("goes on by itself when a page %s", async (_name, uselessPage) => {
    mockListDReps
      .mockResolvedValueOnce(pageOf(["a"], 2))
      .mockResolvedValueOnce(uselessPage)
      .mockResolvedValueOnce(pageOf(["b"]));
    const { result } = renderList();
    await waitFor(() => expect(result.current.canLoadMore).toBe(true));

    act(() => result.current.loadMore());

    await waitFor(() => expect(idsOf(result)).toEqual(["a", "b"]));
  });

  it("keeps the rows after a failure and retries from the page that failed", async () => {
    mockListDReps
      .mockResolvedValueOnce(pageOf(["a"], 2))
      .mockRejectedValueOnce(new CardanoDRepListError("boom", { pageNo: 4 }))
      .mockResolvedValueOnce(pageOf(["b"]));
    const { result } = renderList();
    await waitFor(() => expect(result.current.canLoadMore).toBe(true));

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.hasError).toBe(true));
    expect(idsOf(result)).toEqual(["a"]);
    act(() => result.current.loadMore());
    expect(mockListDReps).toHaveBeenCalledTimes(2);
    act(() => result.current.retry());

    await waitFor(() => expect(idsOf(result)).toEqual(["a", "b"]));
    expect(mockListDReps).toHaveBeenLastCalledWith(cardano, { search: "", pageNo: 4 });
  });

  it("clears the rows while the user types, then searches once with the trimmed text", async () => {
    mockListDReps.mockResolvedValueOnce(pageOf(["a"], 2)).mockResolvedValueOnce(pageOf(["army"]));
    const { result } = renderList();
    await waitFor(() => expect(idsOf(result)).toEqual(["a"]));

    act(() => result.current.setSearch(" ar"));
    expect(result.current).toMatchObject({ dReps: [], isLoading: true, canLoadMore: false });
    await search(result, " army ");

    await waitFor(() => expect(idsOf(result)).toEqual(["army"]));
    expect(mockListDReps).toHaveBeenCalledTimes(2);
    expect(mockListDReps).toHaveBeenLastCalledWith(cardano, { search: "army", pageNo: 1 });
  });

  it("drops the answer to an older search", async () => {
    const stale = deferred<DRepPage>();
    mockListDReps.mockReturnValueOnce(stale.promise).mockResolvedValueOnce(pageOf(["army"]));
    const { result } = renderList();

    await search(result, "army");
    await waitFor(() => expect(idsOf(result)).toEqual(["army"]));
    await act(async () => stale.resolve(pageOf(["stale"], 2)));

    expect(idsOf(result)).toEqual(["army"]);
  });

  it("asks again for a search that failed when the user comes back to it", async () => {
    mockListDReps
      .mockResolvedValueOnce(pageOf(["a"]))
      .mockRejectedValueOnce(new CardanoDRepListError("boom", { pageNo: 1 }))
      .mockReturnValueOnce(new Promise(() => {}))
      .mockResolvedValueOnce(pageOf(["army"]));
    const { result } = renderList();
    await search(result, "army");
    await waitFor(() => expect(result.current.hasError).toBe(true));

    await search(result, "other");
    await search(result, "army");

    await waitFor(() => expect(idsOf(result)).toEqual(["army"]));
    expect(result.current.hasError).toBe(false);
    expect(mockListDReps).toHaveBeenCalledTimes(4);
  });

  it("shows a DRep once when a page repeats it", async () => {
    mockListDReps.mockResolvedValueOnce(pageOf(["a", "b", "a"]));
    const { result } = renderList();

    await waitFor(() => expect(idsOf(result)).toEqual(["a", "b"]));
  });

  it("starts again for another network", async () => {
    mockListDReps
      .mockResolvedValueOnce(pageOf(["mainnet"]))
      .mockResolvedValueOnce(pageOf(["testnet"]));
    const { result, rerender } = renderList();
    await waitFor(() => expect(idsOf(result)).toEqual(["mainnet"]));

    rerender({ currency: getCryptoCurrencyById("cardano_testnet") });

    expect(idsOf(result)).toEqual([]);
    await waitFor(() => expect(idsOf(result)).toEqual(["testnet"]));
  });
});

describe("useClaimRejectionSync", () => {
  const accountId = "js:2:cardano:xpub:cardano";
  const rejection = new Error("rejected");
  const sync = jest.fn();
  let syncState: BridgeSyncState;

  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      BridgeSyncContext.Provider,
      { value: sync },
      createElement(BridgeSyncStateContext.Provider, { value: syncState }, children),
    );

  const setup = (initialRejection: Error | undefined = rejection, initialState?: SyncState) => {
    syncState = initialState ? { [accountId]: initialState } : {};
    const props = { rejection: initialRejection, lastSyncDate: new Date(0) };
    const rendered = renderHook(current => useClaimRejectionSync({ accountId, ...current }), {
      wrapper,
      initialProps: props,
    });
    const emit = (state: SyncState, lastSyncDate = props.lastSyncDate) => {
      syncState = { [accountId]: state };
      props.lastSyncDate = lastSyncDate;
      rendered.rerender({ ...props });
    };
    const start = () => emit({ pending: true, error: null });
    const finish = (lastSyncDate?: Date, error: Error | null = null) =>
      emit({ pending: false, error }, lastSyncDate);
    return { ...rendered, start, finish };
  };
  // The clock is frozen, so every sync has the same time.
  const later = () => new Date();

  beforeEach(() => {
    jest.useFakeTimers();
    sync.mockReset();
    syncState = {};
  });

  afterEach(() => jest.useRealTimers());

  it("should not sync without a rejection", () => {
    renderHook(
      () => useClaimRejectionSync({ accountId, lastSyncDate: new Date(), rejection: undefined }),
      { wrapper },
    );

    expect(sync).not.toHaveBeenCalled();
  });

  it("should succeed after two syncs, one after the other", () => {
    const { result, start, finish } = setup();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(sync).toHaveBeenCalledWith(
      expect.objectContaining({ type: "SYNC_ONE_ACCOUNT", accountId, priority: 100 }),
    );

    start();
    finish(later());

    expect(sync).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("syncing");

    start();
    finish(later());

    expect(result.current.status).toBe("succeeded");
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("should count a sync that is too short to be seen as pending", () => {
    const { result, finish } = setup();

    finish(later());
    finish(later());

    expect(result.current.status).toBe("succeeded");
  });

  it("should send no request while the account is syncing", () => {
    const { finish } = setup(rejection, { pending: true, error: null });
    expect(sync).not.toHaveBeenCalled();

    finish(later());

    expect(sync).toHaveBeenCalledTimes(1);
  });

  it.each([1, 2])("should fail when sync %i ends with an error", pass => {
    const { result, finish } = setup();
    if (pass === 2) finish(later());

    finish(later(), new Error("sync failed"));

    expect(result.current.status).toBe("failed");
    expect(sync).toHaveBeenCalledTimes(pass);
  });

  it("should fail when the second sync leaves the account as it was", () => {
    const { result, finish } = setup();
    finish(new Date());

    finish();

    expect(result.current.status).toBe("failed");
  });

  it("should fail after 60 seconds without an answer", () => {
    const { result } = setup();

    act(() => jest.advanceTimersByTime(59_999));
    expect(result.current.status).toBe("syncing");
    act(() => jest.advanceTimersByTime(1));

    expect(result.current.status).toBe("failed");
  });

  it("should start again from the first sync on retry", () => {
    const { result, finish } = setup();
    finish(later());
    finish(later(), new Error("sync failed"));

    act(() => result.current.retry());

    expect(result.current.status).toBe("syncing");
    expect(sync).toHaveBeenCalledTimes(3);
    finish(later());
    finish(later());
    expect(result.current.status).toBe("succeeded");
  });
});
