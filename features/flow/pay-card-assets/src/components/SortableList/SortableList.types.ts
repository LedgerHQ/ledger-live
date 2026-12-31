import type { ReactNode } from "react";

export type SortableListMove = Readonly<{
  key: string;
  fromIndex: number;
  toIndex: number;
}>;

export type SortableListRenderItemInfo<T> = Readonly<{
  item: T;
  index: number;
  isActive: boolean;
  isMovePending: boolean;
}>;

export type SortableListReorderAnswer = boolean | void | Promise<boolean | void>;

export type SortableListProps<T> = Readonly<{
  data: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: (info: SortableListRenderItemInfo<T>) => ReactNode;
  onReorder: (move: SortableListMove) => SortableListReorderAnswer;
  activeItemScale?: number;
  dragActivationDelay?: number;
}>;

export type SortableListViewProps<T> = Readonly<{
  gridKey: number;
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: (info: Readonly<{ item: T; index: number }>) => ReactNode;
  onDragStart: (drag: Readonly<{ key: string }>) => void;
  onDragEnd: (move: SortableListMove) => void;
  onActiveItemDropped: (drop: Readonly<{ key: string }>) => void;
  activeItemScale: number;
  dragActivationDelay: number;
}>;
