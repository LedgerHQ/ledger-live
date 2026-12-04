import { useCallback, useEffect, useRef, useState } from "react";
import { reconnectTimeoutMs } from "./useSessionReconnect";

export const reconnectRetryDelayMs = 2_000;

export type ReconnectWhileDeviceOffInput<TDevice> = Readonly<{
  deviceOff: boolean;
  expectedDevice: TDevice | null;
  connect: (expectedDevice: TDevice) => void;
  connectionPending?: boolean;
}>;

export type ReconnectWhileDeviceOff = Readonly<{
  timedOut: boolean;
  retry: () => void;
}>;

export function useReconnectWhileDeviceOff<TDevice>({
  deviceOff,
  expectedDevice,
  connect,
  connectionPending = false,
}: ReconnectWhileDeviceOffInput<TDevice>): ReconnectWhileDeviceOff {
  const connectRef = useRef(connect);
  const expectedDeviceRef = useRef(expectedDevice);
  const connectionPendingRef = useRef(connectionPending);
  const [attempt, setAttempt] = useState(0);
  const [timedOutAttempt, setTimedOutAttempt] = useState<number | null>(null);

  if (!deviceOff && timedOutAttempt !== null) setTimedOutAttempt(null);

  useEffect(() => {
    connectRef.current = connect;
    expectedDeviceRef.current = expectedDevice;
    connectionPendingRef.current = connectionPending;
  }, [connect, connectionPending, expectedDevice]);

  const reconnectNow = useCallback(() => {
    const target = expectedDeviceRef.current;
    if (target !== null) connectRef.current(target);
  }, []);

  useEffect(() => {
    if (!deviceOff) return;

    const deadline = Date.now() + reconnectTimeoutMs;
    reconnectNow();
    const interval = setInterval(() => {
      if (!connectionPendingRef.current && Date.now() < deadline) reconnectNow();
    }, reconnectRetryDelayMs);
    const timeout = setTimeout(() => {
      clearInterval(interval);
      setTimedOutAttempt(attempt);
    }, reconnectTimeoutMs);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [attempt, deviceOff, reconnectNow]);

  const retry = useCallback(() => {
    if (deviceOff) setAttempt(previous => previous + 1);
  }, [deviceOff]);

  return { timedOut: deviceOff && timedOutAttempt === attempt, retry };
}
