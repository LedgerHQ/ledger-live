import React, { type ReactNode } from "react";
import { View } from "react-native";
import type { SortableListProps } from "../components/SortableList/SortableList";
import type { SortableListItemShadowProps } from "../components/SortableList/SortableListItemShadow";

/** Renders every item at rest, in data order; drive a drop through `onReorder`. */
export function SortableListMock<T>({ data, keyExtractor, renderItem }: SortableListProps<T>) {
  return (
    <View>
      {data.map((item, index) => (
        <View key={keyExtractor(item)}>
          {renderItem({ item, index, isActive: false, isMovePending: false })}
        </View>
      ))}
    </View>
  );
}

export function SortableListHandleMock({ children }: Readonly<{ children: ReactNode }>) {
  return <>{children}</>;
}

export function SortableListItemShadowMock({ children }: SortableListItemShadowProps) {
  return <>{children}</>;
}
