import React from "react";
import Sortable from "react-native-sortables";
import type { SortableListViewProps } from "./SortableList.types";

export function SortableListView<T>({
  gridKey,
  data,
  keyExtractor,
  renderItem,
  onDragStart,
  onDragEnd,
  onActiveItemDropped,
  activeItemScale,
  dragActivationDelay,
}: SortableListViewProps<T>) {
  return (
    <Sortable.Grid
      key={gridKey}
      data={data}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onActiveItemDropped={onActiveItemDropped}
      customHandle
      dragActivationDelay={dragActivationDelay}
      activeItemScale={activeItemScale}
      activeItemShadowOpacity={0}
      inactiveItemOpacity={1}
      enableActiveItemSnap={false}
      overDrag="none"
      autoScrollEnabled={false}
      itemEntering={null}
      itemExiting={null}
    />
  );
}
