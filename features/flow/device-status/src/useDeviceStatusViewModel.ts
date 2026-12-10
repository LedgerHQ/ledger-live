import { useCallback, useEffect, useMemo, useState } from "react";
import { getDeviceVerdict } from "@features/platform-device-kit";
import type { DeviceStatusProps } from "./DeviceStatus.types";
import type { DeviceStatusViewProps } from "./DeviceStatusView.types";
import { freezeOrder, orderRows, type FrozenOrder } from "./logic/orderRows";

const MINUTE_MS = 60_000;
const CLOCK_TICK_MS = 20_000;

export function useDeviceStatusViewModel({
  activeDevice,
  rows,
  connection,
  onSelectRow,
  onReconnect,
  onManageDevices,
  onOpenChange,
}: DeviceStatusProps): DeviceStatusViewProps {
  const [frozenOrder, setFrozenOrder] = useState<FrozenOrder | null>(null);
  const [now, setNow] = useState(Date.now);
  const isOpen = frozenOrder !== null || connection.type !== "idle";
  const disconnectedAt = activeDevice?.disconnectedAt;

  // Ticks only while the sheet shows a time, so "Connected X minutes ago" moves on by itself.
  useEffect(() => {
    if (disconnectedAt === undefined || !isOpen) return;
    const interval = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(interval);
  }, [disconnectedAt, isOpen]);

  const onOpen = useCallback(() => {
    setFrozenOrder(freezeOrder(rows));
    setNow(Date.now());
    onOpenChange(true);
  }, [rows, onOpenChange]);

  const onClose = useCallback(() => {
    if (connection.type !== "idle") connection.cancel();
    setFrozenOrder(null);
    onOpenChange(false);
  }, [connection, onOpenChange]);

  const onManageDevicesAndClose = useCallback(() => {
    onClose();
    onManageDevices();
  }, [onClose, onManageDevices]);

  const orderedRows = useMemo(
    () => orderRows(rows, frozenOrder ?? freezeOrder(rows)),
    [rows, frozenOrder],
  );

  const verdict = getDeviceVerdict({
    isConnected: activeDevice?.isConnected ?? false,
    hasOtherConnectedDevices: rows.some(row => !row.isActive && row.status === "connected"),
    isLocked: activeDevice?.isLocked,
    isOsTooOld: activeDevice?.isOsTooOld,
    batteryPercent: activeDevice?.batteryPercent,
  });

  return {
    activeDevice,
    verdict,
    pulseKey: `${activeDevice?.name ?? ""}|${verdict}`,
    minutesSinceConnected:
      disconnectedAt === undefined
        ? undefined
        : Math.max(0, Math.floor((now - disconnectedAt) / MINUTE_MS)),
    isOpen,
    rows: orderedRows,
    connection,
    onOpen,
    onClose,
    onSelectRow,
    onReconnect,
    onManageDevices: onManageDevicesAndClose,
  };
}
