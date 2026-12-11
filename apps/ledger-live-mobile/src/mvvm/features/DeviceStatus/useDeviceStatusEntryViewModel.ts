import { useCallback, useEffect, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { getDeviceModel } from "@ledgerhq/devices";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type {
  DeviceStatusConnection,
  DeviceStatusProps,
  DeviceStatusRow,
} from "@features/flow-device-status";
import {
  ConnectKnownOrNewDeviceUIStateTypes,
  DeviceListItemStatuses,
  type DeviceListItem,
} from "@ledgerhq/live-dmk-mobile";
import {
  dmkToLedgerDeviceIdMap,
  type Device,
  type DeviceConnectionResult,
} from "@ledgerhq/live-dmk-shared";
import { useActiveDeviceState, useActiveDeviceStore } from "LLM/components/ActiveDevice";
import { useConnectKnownOrNewDeviceViewModel } from "LLM/components/ConnectKnownOrNewDevice";
import { NavigatorName, ScreenName } from "~/const";
import { toDeviceStatusGlyph } from "./utils/toDeviceStatusGlyph";

const NO_OP = () => undefined;

const nameOf = ({ name, deviceModelId }: Device): string =>
  name ?? getDeviceModel(deviceModelId).productName;

const isSameDevice = (a: Pick<Device, "id" | "transport">, b: Pick<Device, "id" | "transport">) =>
  a.id === b.id && a.transport === b.transport;

/**
 * Feeds the device status with the active-device store and the device list of My Wallet: one data
 * layer, one discovery service (PRD §5 step 4). The list scans only while the sheet is open.
 */
export function useDeviceStatusEntryViewModel(): DeviceStatusProps {
  const navigation =
    useNavigation<NativeStackNavigationProp<{ [key: string]: object | undefined }>>();
  const store = useActiveDeviceStore();
  const { connectedDevices, activeSessionId, lastActiveDevice } = useActiveDeviceState();
  const [isOpen, setIsOpen] = useState(false);
  const [retryKey, setRetryKey] = useState<string | null>(null);

  const onManageDevices = useCallback(() => {
    setIsOpen(false);
    navigation.navigate(NavigatorName.MyWallet, { screen: ScreenName.MyWallet });
  }, [navigation]);

  const onConnected = useCallback(
    (result: DeviceConnectionResult) => store?.setActive(result.sessionId),
    [store],
  );

  const { state, devices, onCloseDeviceStateSheet, onCloseErrorSheet } =
    useConnectKnownOrNewDeviceViewModel({
      sourceFlow: "device_status",
      onConnected,
      onAddModeChange: NO_OP,
      isPaused: !isOpen,
      onAddDevice: onManageDevices,
    });

  const connect = useCallback(
    (key: string) => {
      if (state.type !== ConnectKnownOrNewDeviceUIStateTypes.Discovering || state.isPaused) return;
      state.devices.find(item => item.key === key)?.connect();
    },
    [state],
  );

  useEffect(() => {
    if (retryKey === null || state.type !== ConnectKnownOrNewDeviceUIStateTypes.Discovering) return;
    setRetryKey(null);
    connect(retryKey);
  }, [retryKey, state, connect]);

  const activeDevice =
    connectedDevices.find(({ sessionId }) => sessionId === activeSessionId) ?? lastActiveDevice;
  const isActiveRow = ({ status, device }: DeviceListItem) =>
    activeSessionId !== null &&
    activeDevice !== null &&
    status === DeviceListItemStatuses.Connected &&
    isSameDevice(device, activeDevice);
  const keyOf = (device: Device) => devices.find(item => isSameDevice(item.device, device))?.key;

  const rows: ReadonlyArray<DeviceStatusRow> = devices.map(item => ({
    key: item.key,
    name: nameOf(item.device),
    glyph: toDeviceStatusGlyph(item.device.deviceModelId),
    status: item.status,
    isActive: isActiveRow(item),
  }));

  const connection = ((): DeviceStatusConnection => {
    switch (state.type) {
      case ConnectKnownOrNewDeviceUIStateTypes.WaitingForDevice: {
        const deviceKey = keyOf(state.device);
        return state.showDeviceNotFound
          ? {
              type: "failed",
              deviceName: nameOf(state.device),
              retry: () => {
                setRetryKey(deviceKey ?? null);
                onCloseDeviceStateSheet();
              },
              cancel: onCloseDeviceStateSheet,
            }
          : {
              type: "connecting",
              deviceName: nameOf(state.device),
              isSearching: true,
              cancel: onCloseDeviceStateSheet,
            };
      }
      case ConnectKnownOrNewDeviceUIStateTypes.Connecting:
        return {
          type: "connecting",
          deviceName: nameOf(state.device),
          isSearching: false,
          cancel: onCloseDeviceStateSheet,
        };
      case ConnectKnownOrNewDeviceUIStateTypes.ConnectionError:
        return {
          type: "failed",
          deviceName: nameOf(state.device),
          retry: state.retry,
          cancel: onCloseErrorSheet,
        };
      default:
        return { type: "idle" };
    }
  })();

  const onReconnect = useCallback(() => {
    if (!lastActiveDevice) return;
    const item = devices.find(({ device }) => isSameDevice(device, lastActiveDevice));
    if (item) connect(item.key);
  }, [lastActiveDevice, devices, connect]);

  return {
    activeDevice: activeDevice && {
      name: activeDevice.name,
      glyph: toDeviceStatusGlyph(dmkToLedgerDeviceIdMap[activeDevice.modelId]),
      transport: activeDevice.type === "USB" ? "usb" : "bluetooth",
      isConnected: activeSessionId !== null,
    },
    rows,
    connection,
    onSelectRow: connect,
    onReconnect,
    onManageDevices,
    onOpenChange: setIsOpen,
  };
}
