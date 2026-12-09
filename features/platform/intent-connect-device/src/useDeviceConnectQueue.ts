import { useCallback, useRef, useState } from "react";

export type DeviceConnectQueueItem<TRequest> = Readonly<{
  id: number;
  request: TRequest;
  isClosing: boolean;
}>;

export function useDeviceConnectQueue<TRequest>() {
  const nextIdRef = useRef(0);
  const [queue, setQueue] = useState<readonly DeviceConnectQueueItem<TRequest>[]>([]);

  const enqueueDeviceConnect = useCallback((request: TRequest) => {
    const id = nextIdRef.current++;
    setQueue(items => [...items, { id, request, isClosing: false }]);
  }, []);

  const currentDeviceConnect = queue[0] ?? null;
  const currentDeviceConnectId = currentDeviceConnect?.id;

  const closeCurrentDeviceConnect = useCallback(() => {
    setQueue(items =>
      items.map(item =>
        item.id === currentDeviceConnectId && !item.isClosing ? { ...item, isClosing: true } : item,
      ),
    );
  }, [currentDeviceConnectId]);

  const dismissCurrentDeviceConnect = useCallback(() => {
    setQueue(items => items.filter(item => item.id !== currentDeviceConnectId));
  }, [currentDeviceConnectId]);

  const clearDeviceConnectRequests = useCallback(() => {
    setQueue([]);
  }, []);

  return {
    currentDeviceConnect,
    enqueueDeviceConnect,
    closeCurrentDeviceConnect,
    dismissCurrentDeviceConnect,
    clearDeviceConnectRequests,
  };
}
