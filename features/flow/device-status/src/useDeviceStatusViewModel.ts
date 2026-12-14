import { useCallback, useMemo, useState } from "react";
import { getDeviceVerdict } from "@features/platform-device-kit";
import type { DeviceStatusProps, DeviceStatusRow } from "./DeviceStatus.types";
import type { DeviceStatusViewProps } from "./DeviceStatusView.types";
import { orderRows, sortRows } from "./logic/orderRows";

type FrozenOrder = Readonly<{
  keys: ReadonlyArray<string>;
  status: Readonly<Record<string, string>>;
}>;

const freeze = (rows: ReadonlyArray<DeviceStatusRow>): FrozenOrder => ({
  keys: sortRows(rows),
  status: Object.fromEntries(rows.map(({ key, status }) => [key, status])),
});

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
  const isOpen = frozenOrder !== null || connection.type !== "idle";

  const onOpen = useCallback(() => {
    setFrozenOrder(freeze(rows));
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
    () => orderRows(rows, frozenOrder ?? freeze(rows)),
    [rows, frozenOrder],
  );

  const verdict = getDeviceVerdict({
    isConnected: activeDevice?.isConnected ?? false,
    isLocked: activeDevice?.isLocked,
    isOsTooOld: activeDevice?.isOsTooOld,
    batteryPercent: activeDevice?.batteryPercent,
  });

  return {
    activeDevice,
    verdict,
    pulseKey: `${activeDevice?.name ?? ""}|${verdict}`,
    isOpen,
    connectedRows: orderedRows.filter(row => row.status === "connected"),
    availableRows: orderedRows.filter(row => row.status === "available"),
    knownRows: orderedRows.filter(row => row.status === "unavailable"),
    connection,
    onOpen,
    onClose,
    onSelectRow,
    onReconnect,
    onManageDevices: onManageDevicesAndClose,
  };
}
