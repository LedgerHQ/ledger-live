import React, {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Sortable, {
  type DragStartParams,
  type SortableGridDragEndParams,
  type SortableGridRenderItemInfo,
} from "react-native-sortables";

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

const DEFAULT_ACTIVE_ITEM_SCALE = 1.03;
const DEFAULT_DRAG_ACTIVATION_DELAY_MS = 200;
const KEY_SEPARATOR = "\u0000";

type PendingMove = Readonly<{ key: string; keysAtMove: string }>;

export function SortableList<T>({
  data,
  keyExtractor,
  renderItem,
  onReorder,
  activeItemScale = DEFAULT_ACTIVE_ITEM_SCALE,
  dragActivationDelay = DEFAULT_DRAG_ACTIVATION_DELAY_MS,
}: SortableListProps<T>) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [gridGeneration, setGridGeneration] = useState(0);
  const [pendingMoves, setPendingMoves] = useState<readonly PendingMove[]>([]);
  const items = useMemo(() => [...data], [data]);
  const dataKeys = useMemo(() => data.map(keyExtractor).join(KEY_SEPARATOR), [data, keyExtractor]);
  const latestDataKeysRef = useRef(dataKeys);

  useLayoutEffect(() => {
    latestDataKeysRef.current = dataKeys;
  }, [dataKeys]);

  const hasAnyMoveReachedData = pendingMoves.some(move => move.keysAtMove !== dataKeys);
  if (hasAnyMoveReachedData) {
    setPendingMoves(moves => moves.filter(move => move.keysAtMove === dataKeys));
  }

  const rejectMove = useCallback((key: string) => {
    setPendingMoves(moves => moves.filter(move => move.key !== key));
    setActiveKey(null);
    setGridGeneration(generation => generation + 1);
  }, []);

  const handleDragStart = useCallback(({ key }: DragStartParams) => setActiveKey(key), []);

  const handleActiveItemDropped = useCallback(() => setActiveKey(null), []);

  const handleDragEnd = useCallback(
    ({ key, fromIndex, toIndex }: SortableGridDragEndParams<T>) => {
      if (fromIndex === toIndex) return;
      setPendingMoves(moves => [
        ...moves.filter(move => move.key !== key),
        { key, keysAtMove: latestDataKeysRef.current },
      ]);
      const answer = onReorder({ key, fromIndex, toIndex });
      if (answer === false) {
        rejectMove(key);
        return;
      }
      if (answer instanceof Promise) {
        void answer.then(
          resolved => {
            if (resolved === false) rejectMove(key);
          },
          () => rejectMove(key),
        );
      }
    },
    [onReorder, rejectMove],
  );

  const pendingMoveKeys = useMemo(
    () => new Set(pendingMoves.map(move => move.key)),
    [pendingMoves],
  );
  const renderGridItem = useCallback(
    ({ item, index }: SortableGridRenderItemInfo<T>) => {
      const itemKey = keyExtractor(item);
      return renderItem({
        item,
        index,
        isActive: itemKey === activeKey,
        isMovePending: pendingMoveKeys.has(itemKey),
      });
    },
    [renderItem, keyExtractor, activeKey, pendingMoveKeys],
  );

  return (
    <Sortable.Grid
      key={gridGeneration}
      data={items}
      keyExtractor={keyExtractor}
      renderItem={renderGridItem}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onActiveItemDropped={handleActiveItemDropped}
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

export function SortableListHandle({ children }: Readonly<{ children: ReactNode }>) {
  return <Sortable.Handle>{children}</Sortable.Handle>;
}
