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

function moveRow(data: readonly Row[], { fromIndex, toIndex }: SortableListMove): Row[] {
  const moved = [...data];
  const [row] = moved.splice(fromIndex, 1);
  moved.splice(toIndex, 0, row);
  return moved;
}

function ReorderingHost({
  mounts,
  acceptsMove,
}: Readonly<{ mounts: Map<string, number>; acceptsMove: boolean }>) {
  const [data, setData] = useState(rows);
  const applyMove = (move: SortableListMove) => {
    if (!acceptsMove) return false;
    setData(current => moveRow(current, move));
    return true;
  };
  return (
    <SortableList
      data={data}
      keyExtractor={keyExtractor}
      renderItem={({ item }) => <MountTracker id={item.id} mounts={mounts} />}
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

function renderedOrder() {
  return screen.getAllByTestId(/^row-/).map(node => node.props.testID);
}

describe("SortableList grid key", () => {
  it("keeps the rows mounted and follows the new data order when the move is applied", () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} acceptsMove />);

    dropBitcoinLast();

    expect(renderedOrder()).toEqual(["row-eth", "row-usdc", "row-btc"]);
    expect(mounts.get("btc")).toBe(1);
  });

  it("remounts the rows in data order when the consumer refuses the move", () => {
    const mounts = new Map<string, number>();
    render(<ReorderingHost mounts={mounts} acceptsMove={false} />);

    dropBitcoinLast();

    expect(mounts.get("btc")).toBe(2);
    expect(renderedOrder()).toEqual(["row-btc", "row-eth", "row-usdc"]);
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
