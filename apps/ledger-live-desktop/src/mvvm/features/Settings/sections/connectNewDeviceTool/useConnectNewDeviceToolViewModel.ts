import { useCallback, useState } from "react";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";
import { getEnv } from "@shared/env";

import { setMockServerTransportEnabled } from "~/renderer/mockServerTransport";

export type ConnectNewDeviceToolResult = {
  sessionId: string;
  deviceName: string;
  deviceModelId: string;
  transport: string;
};

export type ConnectNewDeviceToolViewModel = {
  /** Changes at each start, so that the component mounts again. */
  runId: number | null;
  isMockServerEnabled: boolean;
  result: ConnectNewDeviceToolResult | null;
  events: Array<string>;
  start: () => void;
  stop: () => void;
  setMockServerEnabled: (enabled: boolean) => void;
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

  return {
    runId,
    isMockServerEnabled: getEnv("MOCK_SERVER_TRANSPORT"),
    result,
    events,
    start,
    stop,
    // Reloads the renderer: the transport is set up at boot.
    setMockServerEnabled: setMockServerTransportEnabled,
    onConnected,
    onClose: useCallback(() => addEvent("onClose"), [addEvent]),
    onDeviceNotFound: useCallback(() => addEvent("onDeviceNotFound"), [addEvent]),
  };
}
