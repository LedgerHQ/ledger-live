import React from "react";
import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { SortableList, SortableListHandle, SortableListItemShadow } from "../testing/moduleMock";

type Row = Readonly<{ id: string; name: string }>;

const rows: readonly Row[] = [
  { id: "btc", name: "Bitcoin" },
  { id: "eth", name: "Ethereum" },
];

describe("SortableList module mock", () => {
  it("renders every item at rest, in data order", () => {
    render(
      <SortableList
        data={rows}
        keyExtractor={row => row.id}
        renderItem={({ item, index, isActive, isMovePending }) => (
          <Text>{`${index}:${item.name}:${isActive || isMovePending ? "moving" : "rest"}`}</Text>
        )}
        onReorder={jest.fn()}
      />,
    );

    expect(screen.getAllByText(/:rest$/).map(node => node.props.children)).toEqual([
      "0:Bitcoin:rest",
      "1:Ethereum:rest",
    ]);
  });

  it("renders the handle and shadow children unchanged", () => {
    render(
      <SortableListItemShadow opacity={0.2} radius={4} elevation={2}>
        <SortableListHandle>
          <Text>grip</Text>
        </SortableListHandle>
      </SortableListItemShadow>,
    );

    expect(screen.getByText("grip")).toBeOnTheScreen();
  });
});
