import { useCallback, useEffect, useRef } from "react";

export const reconnectRetryDelayMs = 2_000;

export type ReconnectWhileDeviceOffInput<TDevice> = Readonly<{
  deviceOff: boolean;
  expectedDevice: TDevice | null;
  connect: (expectedDevice: TDevice) => void;
}>;

export type ReconnectWhileDeviceOff = Readonly<{
  dropped: boolean;
  error: null;
  connect: () => void;
}>;

export function useReconnectWhileDeviceOff<TDevice>({
  deviceOff,
  expectedDevice,
  connect,
}: ReconnectWhileDeviceOffInput<TDevice>): ReconnectWhileDeviceOff {
  const connectRef = useRef(connect);
  const expectedDeviceRef = useRef(expectedDevice);

  useEffect(() => {
    connectRef.current = connect;
    expectedDeviceRef.current = expectedDevice;
  }, [connect, expectedDevice]);

  const reconnectNow = useCallback(() => {
    const target = expectedDeviceRef.current;
    if (target !== null) connectRef.current(target);
  }, []);

  const hasExpectedDevice = expectedDevice !== null;

  useEffect(() => {
    if (!deviceOff || !hasExpectedDevice) return;

    reconnectNow();
    const timer = setInterval(reconnectNow, reconnectRetryDelayMs);
    return () => clearInterval(timer);
  }, [deviceOff, hasExpectedDevice, reconnectNow]);

  return { dropped: deviceOff, error: null, connect: reconnectNow };
}
