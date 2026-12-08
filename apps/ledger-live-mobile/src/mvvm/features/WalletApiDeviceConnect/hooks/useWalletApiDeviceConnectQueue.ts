import { useCallback, useRef, useState } from "react";
import type { DeviceConnectRequest } from "../components/DeviceConnectDrawer/types";

export type WalletApiDeviceConnectQueueItem = Readonly<{
  id: number;
  request: DeviceConnectRequest;
  isClosing: boolean;
}>;

export function useWalletApiDeviceConnectQueue() {
  const nextIdRef = useRef(0);
  const [queue, setQueue] = useState<readonly WalletApiDeviceConnectQueueItem[]>([]);

  const enqueueDeviceConnect = useCallback((request: DeviceConnectRequest) => {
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
