import { act, renderHook } from "@testing-library/react";
import type { OperationsPagination } from "../../types";
import { MAX_LOADS_WITHOUT_NEW_ROWS, useAutoLoadMore } from "../useAutoLoadMore";

function pagination(overrides: Partial<OperationsPagination> = {}): OperationsPagination {
  return {
    hasMore: true,
    loadingMore: false,
    loadMore: jest.fn(() => Promise.resolve()),
    ...overrides,
  };
}

describe("useAutoLoadMore", () => {
  it("should load the next page when wanted and more exists", () => {
    const value = pagination();
    const { result } = renderHook(() => useAutoLoadMore(value, { wanted: true, itemCount: 3 }));

    expect(value.loadMore).toHaveBeenCalledTimes(1);
    expect(result.current).toBe(true);
  });

  it("should not load when nothing more exists, as with FullSync", () => {
    const value = pagination({ hasMore: false });
    const { result } = renderHook(() => useAutoLoadMore(value, { wanted: true, itemCount: 3 }));

    expect(value.loadMore).not.toHaveBeenCalled();
    expect(result.current).toBe(false);
  });

  it("should not load while not wanted or while a page is in flight", () => {
    const notWanted = pagination();
    const inFlight = pagination({ loadingMore: true });
    renderHook(() => useAutoLoadMore(notWanted, { wanted: false, itemCount: 3 }));
    renderHook(() => useAutoLoadMore(inFlight, { wanted: true, itemCount: 3 }));

    expect(notWanted.loadMore).not.toHaveBeenCalled();
    expect(inFlight.loadMore).not.toHaveBeenCalled();
  });

  it("should stop after loads that bring no new rows, and start again when rows arrive", async () => {
    const loadMore = jest.fn(() => Promise.resolve());
    const { rerender } = renderHook(
      ({ loadingMore, itemCount }) =>
        useAutoLoadMore({ hasMore: true, loadingMore, loadMore }, { wanted: true, itemCount }),
      { initialProps: { loadingMore: false, itemCount: 0 } },
    );
    for (let round = 1; round < MAX_LOADS_WITHOUT_NEW_ROWS + 3; round++) {
      rerender({ loadingMore: true, itemCount: 0 });
      await act(() => Promise.resolve());
      rerender({ loadingMore: false, itemCount: 0 });
    }
    expect(loadMore).toHaveBeenCalledTimes(MAX_LOADS_WITHOUT_NEW_ROWS);

    rerender({ loadingMore: false, itemCount: 4 });
    expect(loadMore).toHaveBeenCalledTimes(MAX_LOADS_WITHOUT_NEW_ROWS + 1);
  });
});
