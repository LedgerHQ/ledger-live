import { act, renderHook } from "@testing-library/react";
import type {
  SortableListProps,
  SortableListViewProps,
} from "../components/SortableList/SortableList.types";
import { useSortableListViewModel } from "../components/SortableList/useSortableListViewModel";

type Row = Readonly<{ id: string }>;

const rows: readonly Row[] = [{ id: "btc" }, { id: "eth" }, { id: "usdc" }];
const keyExtractor = (row: Row) => row.id;

function renderViewModel(overrides: Partial<SortableListProps<Row>> = {}) {
  const renderItem = jest.fn().mockReturnValue(null);
  const onReorder = jest.fn();
  const hook = renderHook((props: SortableListProps<Row>) => useSortableListViewModel(props), {
    initialProps: { data: rows, keyExtractor, renderItem, onReorder, ...overrides },
  });
  return { ...hook, renderItem, onReorder };
}

function renderedInfo(
  result: Readonly<{ current: SortableListViewProps<Row> }>,
  renderItem: jest.Mock,
  index: number,
) {
  renderItem.mockClear();
  result.current.renderItem({ item: result.current.data[index], index });
  return renderItem.mock.calls[0][0];
}

function deferredAnswer() {
  let settlePromise: ((accepted: boolean) => void) | undefined;
  let failPromise: ((error: Error) => void) | undefined;
  const promise = new Promise<boolean>((settle, fail) => {
    settlePromise = settle;
    failPromise = fail;
  });
  return {
    promise,
    resolve: (accepted: boolean) => settlePromise?.(accepted),
    reject: (error: Error) => failPromise?.(error),
  };
}

describe("useSortableListViewModel", () => {
  it("hands the grid a copy of data, the key extractor and the default drag settings", () => {
    const { result } = renderViewModel();

    expect(result.current.data).toEqual(rows);
    expect(result.current.data).not.toBe(rows);
    expect(result.current.keyExtractor).toBe(keyExtractor);
    expect(result.current.activeItemScale).toBe(1.03);
    expect(result.current.dragActivationDelay).toBe(200);
    expect(result.current.gridKey).toBe(0);
  });

  it("passes a custom scale and long-press delay through", () => {
    const { result } = renderViewModel({ activeItemScale: 1.1, dragActivationDelay: 500 });

    expect(result.current.activeItemScale).toBe(1.1);
    expect(result.current.dragActivationDelay).toBe(500);
  });

  it("marks the dragged item active from drag start until its drop animation ends", () => {
    const { result, renderItem } = renderViewModel();

    act(() => result.current.onDragStart({ key: "eth" }));

    expect(renderedInfo(result, renderItem, 1)).toMatchObject({ isActive: true });
    expect(renderedInfo(result, renderItem, 0)).toMatchObject({ isActive: false });

    act(() => result.current.onActiveItemDropped({ key: "eth" }));

    expect(renderedInfo(result, renderItem, 1)).toMatchObject({ isActive: false });
  });

  it("keeps the next dragged item active when the previous drop animation ends late", () => {
    const { result, renderItem } = renderViewModel();

    act(() => result.current.onDragStart({ key: "btc" }));
    act(() => result.current.onDragStart({ key: "eth" }));
    act(() => result.current.onActiveItemDropped({ key: "btc" }));

    expect(renderedInfo(result, renderItem, 1)).toMatchObject({ isActive: true });
  });

  it("reports nothing and marks nothing pending when the item lands where it started", () => {
    const { result, renderItem, onReorder } = renderViewModel();

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 0 }));

    expect(onReorder).not.toHaveBeenCalled();
    expect(renderedInfo(result, renderItem, 0)).toMatchObject({ isMovePending: false });
  });

  it("reports the move and keeps the item pending until the moved order reaches data", () => {
    const { result, renderItem, onReorder, rerender } = renderViewModel();

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));

    expect(onReorder).toHaveBeenCalledWith({ key: "btc", fromIndex: 0, toIndex: 2 });
    expect(renderedInfo(result, renderItem, 0)).toMatchObject({
      item: { id: "btc" },
      isMovePending: true,
    });

    rerender({ data: [...rows], keyExtractor, renderItem, onReorder });

    expect(renderedInfo(result, renderItem, 0)).toMatchObject({ isMovePending: true });

    rerender({ data: [rows[1], rows[2], rows[0]], keyExtractor, renderItem, onReorder });

    expect(renderedInfo(result, renderItem, 2)).toMatchObject({
      item: { id: "btc" },
      isMovePending: false,
    });
    expect(result.current.gridKey).toBe(0);
  });

  it("keeps every dropped item pending until the first moved order reaches data", () => {
    const { result, renderItem, onReorder, rerender } = renderViewModel();

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));
    act(() => result.current.onDragEnd({ key: "eth", fromIndex: 1, toIndex: 0 }));

    expect(renderedInfo(result, renderItem, 0)).toMatchObject({ isMovePending: true });
    expect(renderedInfo(result, renderItem, 1)).toMatchObject({ isMovePending: true });

    rerender({ data: [rows[1], rows[2], rows[0]], keyExtractor, renderItem, onReorder });

    expect(renderedInfo(result, renderItem, 0)).toMatchObject({ isMovePending: false });
    expect(renderedInfo(result, renderItem, 2)).toMatchObject({ isMovePending: false });
  });

  it("rebuilds the grid and clears the marks when the consumer refuses the move", () => {
    const { result, renderItem } = renderViewModel({ onReorder: () => false });

    act(() => result.current.onDragStart({ key: "btc" }));
    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));

    expect(result.current.gridKey).toBe(1);
    expect(renderedInfo(result, renderItem, 0)).toMatchObject({
      isActive: false,
      isMovePending: false,
    });
  });

  it("rebuilds the grid when the consumer's promise resolves to false", async () => {
    const save = deferredAnswer();
    const { result } = renderViewModel({ onReorder: () => save.promise });

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));

    expect(result.current.gridKey).toBe(0);

    await act(async () => save.resolve(false));

    expect(result.current.gridKey).toBe(1);
  });

  it("rebuilds the grid when the consumer's promise rejects", async () => {
    const save = deferredAnswer();
    const { result } = renderViewModel({ onReorder: () => save.promise });

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));
    await act(async () => save.reject(new Error("save failed")));

    expect(result.current.gridKey).toBe(1);
  });

  it("keeps the grid and the pending mark when the consumer's promise accepts the move", async () => {
    const save = deferredAnswer();
    const { result, renderItem } = renderViewModel({ onReorder: () => save.promise });

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));
    await act(async () => save.resolve(true));

    expect(result.current.gridKey).toBe(0);
    expect(renderedInfo(result, renderItem, 0)).toMatchObject({ isMovePending: true });
  });

  it("clears every pending mark when a refused move rebuilds the grid before any move reaches data", async () => {
    const bitcoinSave = deferredAnswer();
    const ethereumSave = deferredAnswer();
    const onReorder = jest
      .fn()
      .mockReturnValueOnce(bitcoinSave.promise)
      .mockReturnValueOnce(ethereumSave.promise);
    const { result, renderItem } = renderViewModel({ onReorder });

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));
    act(() => result.current.onDragEnd({ key: "eth", fromIndex: 1, toIndex: 0 }));
    await act(async () => ethereumSave.resolve(false));
    await act(async () => bitcoinSave.resolve(true));

    expect(result.current.gridKey).toBe(1);
    expect(renderedInfo(result, renderItem, 0)).toMatchObject({ isMovePending: false });
    expect(renderedInfo(result, renderItem, 1)).toMatchObject({ isMovePending: false });
  });

  it("cancels a drag still held when a refused save rebuilds the grid", async () => {
    const bitcoinSave = deferredAnswer();
    const onReorder = jest.fn().mockReturnValueOnce(bitcoinSave.promise);
    const { result, renderItem } = renderViewModel({ onReorder });

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));
    act(() => result.current.onDragStart({ key: "eth" }));
    const unmountedGrid = result.current;
    await act(async () => bitcoinSave.resolve(false));
    act(() => unmountedGrid.onDragEnd({ key: "eth", fromIndex: 1, toIndex: 0 }));
    act(() => unmountedGrid.onDragStart({ key: "usdc" }));
    act(() => unmountedGrid.onActiveItemDropped({ key: "eth" }));

    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(result.current.gridKey).toBe(1);
    expect(renderedInfo(result, renderItem, 1)).toMatchObject({
      isActive: false,
      isMovePending: false,
    });
    expect(renderedInfo(result, renderItem, 2)).toMatchObject({ isActive: false });
  });

  it("reports moves from the rebuilt grid", async () => {
    const bitcoinSave = deferredAnswer();
    const onReorder = jest.fn().mockReturnValueOnce(bitcoinSave.promise);
    const { result } = renderViewModel({ onReorder });

    act(() => result.current.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));
    await act(async () => bitcoinSave.resolve(false));
    act(() => result.current.onDragEnd({ key: "eth", fromIndex: 1, toIndex: 0 }));

    expect(onReorder).toHaveBeenLastCalledWith({ key: "eth", fromIndex: 1, toIndex: 0 });
  });
});
