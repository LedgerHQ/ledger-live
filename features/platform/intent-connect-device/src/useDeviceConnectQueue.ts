import { useCallback, useLayoutEffect, useRef, useState } from "react";

export type DeviceConnectQueueItem<TRequest> = Readonly<{
  id: number;
  request: TRequest;
  isClosing: boolean;
}>;

export type UseDeviceConnectQueueOptions<TRequest> = Readonly<{
  canActivate?: (request: TRequest) => boolean;
}>;

export function useDeviceConnectQueue<TRequest>(options?: UseDeviceConnectQueueOptions<TRequest>) {
  const nextIdRef = useRef(0);
  const canActivateRef = useRef(options?.canActivate);
  const queueRef = useRef<readonly DeviceConnectQueueItem<TRequest>[]>([]);
  const [queue, setQueue] = useState<readonly DeviceConnectQueueItem<TRequest>[]>([]);

  useLayoutEffect(() => {
    canActivateRef.current = options?.canActivate;
  });

  const updateQueue = useCallback((nextQueue: readonly DeviceConnectQueueItem<TRequest>[]) => {
    queueRef.current = nextQueue;
    setQueue(nextQueue);
  }, []);

  const enqueueDeviceConnect = useCallback(
    (request: TRequest) => {
      if (queueRef.current.length === 0 && canActivateRef.current?.(request) === false) {
        return;
      }
      const id = nextIdRef.current++;
      updateQueue([...queueRef.current, { id, request, isClosing: false }]);
    },
    [updateQueue],
  );

  const currentDeviceConnect = queue[0] ?? null;
  const currentDeviceConnectId = currentDeviceConnect?.id;

  const closeCurrentDeviceConnect = useCallback(() => {
    if (currentDeviceConnectId === undefined) return;
    updateQueue(
      queueRef.current.map(item =>
        item.id === currentDeviceConnectId && !item.isClosing ? { ...item, isClosing: true } : item,
      ),
    );
  }, [currentDeviceConnectId, updateQueue]);

  const dismissCurrentDeviceConnect = useCallback(() => {
    if (currentDeviceConnectId === undefined) return;
    const currentIndex = queueRef.current.findIndex(item => item.id === currentDeviceConnectId);
    if (currentIndex === -1) return;

    const remaining = [
      ...queueRef.current.slice(0, currentIndex),
      ...queueRef.current.slice(currentIndex + 1),
    ];

    if (currentIndex !== 0) {
      updateQueue(remaining);
      return;
    }

    let nextActiveIndex = 0;
    while (
      nextActiveIndex < remaining.length &&
      canActivateRef.current?.(remaining[nextActiveIndex].request) === false
    ) {
      nextActiveIndex++;
    }
    updateQueue(remaining.slice(nextActiveIndex));
  }, [currentDeviceConnectId, updateQueue]);

  const clearDeviceConnectRequests = useCallback(() => {
    updateQueue([]);
  }, [updateQueue]);

  return {
    currentDeviceConnect,
    enqueueDeviceConnect,
    closeCurrentDeviceConnect,
    dismissCurrentDeviceConnect,
    clearDeviceConnectRequests,
  };
}
