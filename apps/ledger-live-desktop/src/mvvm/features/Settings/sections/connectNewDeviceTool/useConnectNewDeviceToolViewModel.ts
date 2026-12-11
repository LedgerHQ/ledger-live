import { useCallback, useState } from "react";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";

export type ConnectNewDeviceToolResult = {
  sessionId: string;
  deviceName: string;
  deviceModelId: string;
  transport: string;
};

export type ConnectNewDeviceToolViewModel = {
  /** Changes at each start, so that the component mounts again. */
  runId: number | null;
  result: ConnectNewDeviceToolResult | null;
  events: Array<string>;
  start: () => void;
  stop: () => void;
  onConnected: (result: DeviceConnectionResult) => void;
  onClose: () => void;
  onDeviceNotFound: () => void;
};

export function useConnectNewDeviceToolViewModel(): ConnectNewDeviceToolViewModel {
  const [runId, setRunId] = useState<number | null>(null);
  const [result, setResult] = useState<ConnectNewDeviceToolResult | null>(null);
  const [events, setEvents] = useState<Array<string>>([]);

  const addEvent = useCallback((event: string) => setEvents(previous => [...previous, event]), []);

  const start = useCallback(() => {
    setResult(null);
    setEvents([]);
    setRunId(previous => (previous ?? 0) + 1);
  }, []);

  const stop = useCallback(() => setRunId(null), []);

  const onConnected = useCallback(
    ({ sessionId, connectedDevice }: DeviceConnectionResult) => {
      addEvent("onConnected");
      setResult({
        sessionId,
        deviceName: connectedDevice.name,
        deviceModelId: connectedDevice.modelId,
        transport: connectedDevice.transport,
      });
    },
    [addEvent],
  );

  // The flow is over: the screen leaves, as the caller's screen would.
  const onClose = useCallback(() => {
    addEvent("onClose");
    setRunId(null);
  }, [addEvent]);

  const onDeviceNotFound = useCallback(() => addEvent("onDeviceNotFound"), [addEvent]);

  return { runId, result, events, start, stop, onConnected, onClose, onDeviceNotFound };
}
