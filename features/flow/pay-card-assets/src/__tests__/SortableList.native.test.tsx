import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import { act, render, screen } from "@testing-library/react-native";
import Sortable from "react-native-sortables";
import {
  SortableList,
  SortableListHandle,
  type SortableListMove,
  type SortableListRenderItemInfo,
} from "../components/SortableList/SortableList";

type Row = Readonly<{ id: string; name: string }>;

const rows: readonly Row[] = [
  { id: "btc", name: "Bitcoin" },
  { id: "eth", name: "Ethereum" },
  { id: "usdc", name: "USD Coin" },
];

const keyExtractor = (row: Row) => row.id;

const renderRow = ({ item, isActive }: SortableListRenderItemInfo<Row>) => (
  <Text testID={`row-${item.id}`}>{isActive ? `${item.name} (dragging)` : item.name}</Text>
);

function renderList(onReorder = jest.fn()) {
  render(
    <SortableList
      data={rows}
      keyExtractor={keyExtractor}
      renderItem={renderRow}
      onReorder={onReorder}
    />,
  );
  return { grid: screen.UNSAFE_getByType(Sortable.Grid), onReorder };
}

describe("SortableList", () => {
  it("renders every item in data order", () => {
    renderList();

    expect(
      screen.getAllByText(/Bitcoin|Ethereum|USD Coin/).map(node => node.props.children),
    ).toEqual(["Bitcoin", "Ethereum", "USD Coin"]);
  });

  it("configures a handle-only drag after a 200 ms long press, scaled to 1.03", () => {
    const { grid } = renderList();

    expect(grid.props).toMatchObject({
      customHandle: true,
      dragActivationDelay: 200,
      activeItemScale: 1.03,
    });
  });

  it("leaves the other rows, the touch offset and the list bounds as they are while dragging", () => {
    const { grid } = renderList();

    expect(grid.props).toMatchObject({
      inactiveItemOpacity: 1,
      enableActiveItemSnap: false,
      overDrag: "none",
      autoScrollEnabled: false,
      activeItemShadowOpacity: 0,
      itemEntering: null,
      itemExiting: null,
    });
  });

  it("takes a custom scale and long-press delay", () => {
    render(
      <SortableList
        data={rows}
        keyExtractor={keyExtractor}
        renderItem={renderRow}
        onReorder={jest.fn()}
        activeItemScale={1.1}
        dragActivationDelay={500}
      />,
    );

    expect(screen.UNSAFE_getByType(Sortable.Grid).props).toMatchObject({
      activeItemScale: 1.1,
      dragActivationDelay: 500,
    });
  });

  it("marks the dragged item active from drag start until its drop animation ends", () => {
    const { grid } = renderList();

    act(() => grid.props.onDragStart({ key: "eth", fromIndex: 1 }));

    expect(screen.getByTestId("row-eth")).toHaveTextContent("Ethereum (dragging)");
    expect(screen.getByTestId("row-btc")).toHaveTextContent("Bitcoin");

    act(() => grid.props.onDragEnd({ key: "eth", fromIndex: 1, toIndex: 1 }));

    expect(screen.getByTestId("row-eth")).toHaveTextContent("Ethereum (dragging)");

    act(() => grid.props.onActiveItemDropped({ key: "eth", fromIndex: 1, toIndex: 1 }));

    expect(screen.getByTestId("row-eth")).toHaveTextContent("Ethereum");
  });

  it("reports the move when the item is released on another index", () => {
    const { grid, onReorder } = renderList();

    act(() => grid.props.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }));

    expect(onReorder).toHaveBeenCalledWith({ key: "btc", fromIndex: 0, toIndex: 2 });
  });

  it("reports nothing when the item is released where it started", () => {
    const { grid, onReorder } = renderList();

    act(() => grid.props.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 0 }));

    expect(onReorder).not.toHaveBeenCalled();
  });

  it("reports nothing when the library ends a drag after the list is unmounted", () => {
    const { grid, onReorder } = renderList();
    const lateDragEnd = grid.props.onDragEnd;

    screen.unmount();
    lateDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 });

    expect(onReorder).not.toHaveBeenCalled();
  });
});

function MountTracker({ id, mounts }: Readonly<{ id: string; mounts: Map<string, number> }>) {
  useEffect(() => {
    mounts.set(id, (mounts.get(id) ?? 0) + 1);
  }, [id, mounts]);
  return <Text testID={`row-${id}`}>{id}</Text>;
}

type MoveAnswer =
  | "applies now"
  | "applies later"
  | "refreshes, then applies"
  | "applies with a promise"
  | "rejects"
  | "rejects later";

const LATE_APPLY_DELAY_MS = 300;
const SECOND_DROP_DELAY_MS = 100;

function moveRow(data: readonly Row[], { fromIndex, toIndex }: SortableListMove): Row[] {
  const moved = [...data];
  const [row] = moved.splice(fromIndex, 1);
  moved.splice(toIndex, 0, row);
  return moved;
}

function PendingTracker({ id, isMovePending }: Readonly<{ id: string; isMovePending: boolean }>) {
  return <Text testID={`row-${id}`}>{isMovePending ? `${id} (pending)` : id}</Text>;
}

function ReorderingHost({
  mounts,
  applies,
  showsPending = false,
}: Readonly<{ mounts: Map<string, number>; applies: MoveAnswer; showsPending?: boolean }>) {
  const [data, setData] = useState(rows);
  const applyMove = (move: SortableListMove) => {
    if (applies === "rejects") return false;
    if (applies === "rejects later") return Promise.resolve(false);
    if (applies === "applies with a promise") {
      setData(current => moveRow(current, move));
      return Promise.resolve(true);
    }
    if (applies === "applies now") setData(current => moveRow(current, move));
    if (applies === "refreshes, then applies") setData(current => [...current]);
    if (applies === "applies later" || applies === "refreshes, then applies") {
      setTimeout(() => setData(current => moveRow(current, move)), LATE_APPLY_DELAY_MS);
    }
    return true;
  };
  return (
    <SortableList
      data={data}
      keyExtractor={keyExtractor}
      renderItem={({ item, isMovePending }) =>
        showsPending ? (
          <PendingTracker id={item.id} isMovePending={isMovePending} />
        ) : (
          <MountTracker id={item.id} mounts={mounts} />
        )
      }
      onReorder={applyMove}
    />
  );
}

function dropBitcoinLast() {
  act(() =>
    screen
      .UNSAFE_getByType(Sortable.Grid)
      .props.onDragEnd({ key: "btc", fromIndex: 0, toIndex: 2 }),
  );
}

function dropEthereumFirst() {
  act(() =>
    screen
      .UNSAFE_getByType(Sortable.Grid)
      .props.onDragEnd({ key: "eth", fromIndex: 1, toIndex: 0 }),
  );
}

function deferredAnswer() {
  let settlePromise: ((accepted: boolean) => void) | undefined;
  const promise = new Promise<boolean>(settle => {
    settlePromise = settle;
  });
  return { promise, resolve: (accepted: boolean) => settlePromise?.(accepted) };
}

function renderedOrder() {
  return screen.getAllByTestId(/^row-/).map(node => node.props.testID);
}

describe("SortableList when the consumer handles the move", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("keeps the rows mounted and follows the new data order when the move is applied", () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} applies="applies now" />);

    dropBitcoinLast();

    expect(renderedOrder()).toEqual(["row-eth", "row-usdc", "row-btc"]);
    expect(mounts.get("btc")).toBe(1);
  });

  it("keeps the rows mounted when the move reaches data a few renders later", () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} applies="applies later" />);

    dropBitcoinLast();
    act(() => jest.advanceTimersByTime(LATE_APPLY_DELAY_MS));

    expect(renderedOrder()).toEqual(["row-eth", "row-usdc", "row-btc"]);
    expect(mounts.get("btc")).toBe(1);
  });

  it("marks the dropped item as pending until the key order of data changes", () => {
    render(<ReorderingHost mounts={new Map()} applies="applies later" showsPending />);

    dropBitcoinLast();

    expect(screen.getByTestId("row-btc")).toHaveTextContent("btc (pending)");
    expect(screen.getByTestId("row-eth")).toHaveTextContent("eth");

    act(() => jest.advanceTimersByTime(LATE_APPLY_DELAY_MS));

    expect(screen.queryByText("btc (pending)")).not.toBeOnTheScreen();
  });

  it("does not take a refreshed data array with the old order for an answer", () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} applies="refreshes, then applies" />);

    dropBitcoinLast();

    expect(mounts.get("btc")).toBe(1);

    act(() => jest.advanceTimersByTime(LATE_APPLY_DELAY_MS));

    expect(renderedOrder()).toEqual(["row-eth", "row-usdc", "row-btc"]);
    expect(mounts.get("btc")).toBe(1);
  });

  it("keeps the pending mark across a refreshed data array with the old order", () => {
    render(<ReorderingHost mounts={new Map()} applies="refreshes, then applies" showsPending />);

    dropBitcoinLast();

    expect(screen.getByTestId("row-btc")).toHaveTextContent("btc (pending)");
  });

  it("rebuilds the list from data when the consumer rejects the move", () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} applies="rejects" />);

    dropBitcoinLast();

    expect(mounts.get("btc")).toBe(2);
    expect(renderedOrder()).toEqual(["row-btc", "row-eth", "row-usdc"]);
  });

  it("rebuilds the list from data when the consumer's promise resolves to false", async () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} applies="rejects later" />);

    dropBitcoinLast();
    await act(async () => {});

    expect(mounts.get("btc")).toBe(2);
    expect(renderedOrder()).toEqual(["row-btc", "row-eth", "row-usdc"]);
  });

  it("keeps the rows mounted when the consumer's promise accepts the move", async () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} applies="applies with a promise" />);

    dropBitcoinLast();
    await act(async () => {});

    expect(renderedOrder()).toEqual(["row-eth", "row-usdc", "row-btc"]);
    expect(mounts.get("btc")).toBe(1);
  });

  it("clears the pending mark once the consumer rejects the move", () => {
    render(<ReorderingHost mounts={new Map()} applies="rejects" showsPending />);

    dropBitcoinLast();

    expect(screen.queryByText("btc (pending)")).not.toBeOnTheScreen();
  });

  it("rebuilds the list when the consumer's promise fails, as for a refused move", async () => {
    const mounts = new Map<string, number>();
    render(
      <SortableList
        data={rows}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => <MountTracker id={item.id} mounts={mounts} />}
        onReorder={() => Promise.reject(new Error("save failed"))}
      />,
    );

    dropBitcoinLast();
    await act(async () => {});

    expect(mounts.get("btc")).toBe(2);
  });

  it("keeps every dropped item pending until the first moved order reaches data", () => {
    render(<ReorderingHost mounts={new Map()} applies="applies later" showsPending />);

    dropBitcoinLast();
    act(() => jest.advanceTimersByTime(SECOND_DROP_DELAY_MS));
    act(() =>
      screen
        .UNSAFE_getByType(Sortable.Grid)
        .props.onDragEnd({ key: "eth", fromIndex: 1, toIndex: 0 }),
    );

    expect(screen.getByTestId("row-btc")).toHaveTextContent("btc (pending)");
    expect(screen.getByTestId("row-eth")).toHaveTextContent("eth (pending)");

    act(() => jest.advanceTimersByTime(LATE_APPLY_DELAY_MS - SECOND_DROP_DELAY_MS));

    expect(screen.queryByText(/\(pending\)/)).not.toBeOnTheScreen();
  });

  it("clears every pending mark when a refused move rebuilds the list before any move reaches data", async () => {
    const bitcoinSave = deferredAnswer();
    const ethereumSave = deferredAnswer();
    const onReorder = jest
      .fn()
      .mockReturnValueOnce(bitcoinSave.promise)
      .mockReturnValueOnce(ethereumSave.promise);
    render(
      <SortableList
        data={rows}
        keyExtractor={keyExtractor}
        renderItem={({ item, isMovePending }) => (
          <PendingTracker id={item.id} isMovePending={isMovePending} />
        )}
        onReorder={onReorder}
      />,
    );

    dropBitcoinLast();
    dropEthereumFirst();
    await act(async () => ethereumSave.resolve(false));
    await act(async () => bitcoinSave.resolve(true));

    expect(screen.queryByText(/\(pending\)/)).not.toBeOnTheScreen();
    expect(renderedOrder()).toEqual(["row-btc", "row-eth", "row-usdc"]);
  });

  it("does not rebuild the list while it waits for the consumer", () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} applies="applies later" />);

    dropBitcoinLast();
    act(() => jest.advanceTimersByTime(LATE_APPLY_DELAY_MS - 1));

    expect(mounts.get("btc")).toBe(1);
  });
});

describe("SortableListHandle", () => {
  it("wraps its children in the library's drag handle", () => {
    render(
      <SortableListHandle>
        <Text>grip</Text>
      </SortableListHandle>,
    );

    expect(screen.getByTestId("sortable-handle")).toHaveTextContent("grip");
  });
});
