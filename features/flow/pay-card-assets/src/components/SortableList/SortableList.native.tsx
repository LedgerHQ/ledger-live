import React, { type ReactNode } from "react";
import Sortable from "react-native-sortables";
import type { SortableListProps } from "./SortableList.types";
import { SortableListView } from "./SortableListView";
import { useSortableListViewModel } from "./useSortableListViewModel";

export type { SortableListMove, SortableListRenderItemInfo } from "./SortableList.types";

export function SortableList<T>(props: SortableListProps<T>) {
  return <SortableListView {...useSortableListViewModel(props)} />;
}

export function SortableListHandle({ children }: Readonly<{ children: ReactNode }>) {
  return <Sortable.Handle>{children}</Sortable.Handle>;
}
