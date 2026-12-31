import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type {
  SortableListMove,
  SortableListProps,
  SortableListViewProps,
} from "./SortableList.types";

const DEFAULT_ACTIVE_ITEM_SCALE = 1.03;
const DEFAULT_DRAG_ACTIVATION_DELAY_MS = 200;
const KEY_SEPARATOR = "\u0000";

type PendingMove = Readonly<{ key: string; keysAtMove: string }>;

export function useSortableListViewModel<T>({
  data,
  keyExtractor,
  renderItem,
  onReorder,
  activeItemScale = DEFAULT_ACTIVE_ITEM_SCALE,
  dragActivationDelay = DEFAULT_DRAG_ACTIVATION_DELAY_MS,
}: SortableListProps<T>): SortableListViewProps<T> {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [gridGeneration, setGridGeneration] = useState(0);
  const [pendingMoves, setPendingMoves] = useState<readonly PendingMove[]>([]);
  const items = useMemo(() => [...data], [data]);
  const dataKeys = useMemo(() => data.map(keyExtractor).join(KEY_SEPARATOR), [data, keyExtractor]);
  const latestDataKeysRef = useRef(dataKeys);
  const currentGridGenerationRef = useRef(gridGeneration);
  const isMountedRef = useRef(false);

  useLayoutEffect(() => {
    latestDataKeysRef.current = dataKeys;
  }, [dataKeys]);

  useLayoutEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const hasAnyMoveReachedData = pendingMoves.some(move => move.keysAtMove !== dataKeys);
  if (hasAnyMoveReachedData) {
    setPendingMoves(moves => moves.filter(move => move.keysAtMove === dataKeys));
  }

  const rebuildFromData = useCallback(() => {
    setPendingMoves([]);
    setActiveKey(null);
    currentGridGenerationRef.current += 1;
    setGridGeneration(currentGridGenerationRef.current);
  }, []);

  const isFromUnmountedGrid = useCallback(
    () => !isMountedRef.current || gridGeneration !== currentGridGenerationRef.current,
    [gridGeneration],
  );

  const onDragStart = useCallback(
    ({ key }: Readonly<{ key: string }>) => {
      if (isFromUnmountedGrid()) return;
      setActiveKey(key);
    },
    [isFromUnmountedGrid],
  );

  const onActiveItemDropped = useCallback(
    ({ key }: Readonly<{ key: string }>) => {
      if (isFromUnmountedGrid()) return;
      setActiveKey(current => (current === key ? null : current));
    },
    [isFromUnmountedGrid],
  );

  const onDragEnd = useCallback(
    ({ key, fromIndex, toIndex }: SortableListMove) => {
      if (isFromUnmountedGrid() || fromIndex === toIndex) return;
      const keysAtMove = latestDataKeysRef.current;
      setPendingMoves(moves => [...moves.filter(move => move.key !== key), { key, keysAtMove }]);
      const answer = onReorder({ key, fromIndex, toIndex });
      if (answer === false) {
        rebuildFromData();
        return;
      }
      if (answer instanceof Promise) {
        void answer.then(
          resolved => {
            if (resolved === false) rebuildFromData();
          },
          () => rebuildFromData(),
        );
      }
    },
    [onReorder, rebuildFromData, isFromUnmountedGrid],
  );

  const pendingMoveKeys = useMemo(
    () => new Set(pendingMoves.map(move => move.key)),
    [pendingMoves],
  );
  const renderGridItem = useCallback(
    ({ item, index }: Readonly<{ item: T; index: number }>) => {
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

  return {
    gridKey: gridGeneration,
    data: items,
    keyExtractor,
    renderItem: renderGridItem,
    onDragStart,
    onDragEnd,
    onActiveItemDropped,
    activeItemScale,
    dragActivationDelay,
  };
}
