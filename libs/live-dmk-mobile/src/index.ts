export { DeviceManagementKitBLETransport } from "./transport/DeviceManagementKitBLETransport";
export { DeviceManagementKitHIDTransport } from "./transport/DeviceManagementKitHIDTransport";
export { activeDeviceSessionSubject as activeHidDeviceSessionSubject } from "./transport/DeviceManagementKitHIDTransport";
export { DeviceManagementKitHTTPProxyTransport } from "./transport/DeviceManagementKitHTTPProxyTransport";
export { isLegacyJobRunning } from "./transport/legacyJobRefresherPause";
export {
  SPECULOS_LEGACY_DEVICE_ID_PREFIX,
  buildSpeculosLegacyDeviceId,
  isSpeculosLegacyDeviceId,
  speculosTargetSubject,
  type SpeculosTarget,
} from "./transport/SpeculosDmkTransport";
export { speculosIdentifier } from "@ledgerhq/device-transport-kit-speculos";
export { mockserverIdentifier } from "@ledgerhq/device-transport-kit-mockserver";
export {
  USB_COMPAT_DEVICE_ID_PREFIX,
  buildUsbCompatDeviceId,
  isUsbCompatDeviceId,
} from "./transport/usbCompatDeviceId";
export { rnBleTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-ble";
export { rnHidTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-hid";
export {
  BaseConnectionErrorTypes,
  BaseDiscoveryErrorTypes,
  ConnectivityUIStateTypes,
  ConnectionErrorTypes,
  DiscoveryErrorTypes,
  type MobileConnectionError as ConnectionError,
  type MobileDiscoveryError as DiscoveryError,
} from "./deviceConnectivity/types";
export {
  ConnectDeviceUIStateTypes,
  type MobileConnectDeviceUIState as ConnectDeviceUIState,
} from "./connectDevice/types";
export {
  ConnectNewDeviceUIStateTypes,
  type MobileConnectNewDeviceUIState as ConnectNewDeviceUIState,
} from "./connectNewDevice/types";
export {
  ConnectKnownOrNewDeviceUIStateTypes,
  type MobileConnectKnownOrNewDevice as ConnectKnownOrNewDevice,
  type MobileConnectKnownOrNewDeviceUIState as ConnectKnownOrNewDeviceUIState,
} from "./connectKnownOrNewDevice/types";
export type { DisplayedDevice, MultiSession, SelectableDevice } from "@ledgerhq/live-dmk-shared";
export { DeviceListItemStatuses } from "@ledgerhq/live-dmk-shared";
export type {
  DeviceConnectivity,
  DeviceListItem,
  SelectableDeviceListItem,
} from "@ledgerhq/live-dmk-shared";
export { connectDevice, type ConnectDeviceInput } from "./connectDevice/connectDevice";
export { connectNewDevice, type ConnectNewDeviceInput } from "./connectNewDevice/connectNewDevice";
export {
  connectKnownOrNewDevice,
  type ConnectKnownOrNewDeviceInput,
} from "./connectKnownOrNewDevice/connectKnownOrNewDevice";
export { buildDiscoverySources } from "./connectNewDevice/buildDiscoverySources";
export { filterListedDevices } from "./connectNewDevice/filterListedDevices";
export { getDiscoveredDeviceKey } from "./connectNewDevice/getDiscoveredDeviceKey";
export { buildMobileCompatDeviceId, createConnectionError } from "./connectDevice/utils";
export * from "./errors";
export * from "./hooks";
export * from "./utils/matchDevicesByNameOrId";
export { findMatchingDevice } from "./utils/findMatchingDevice";
export { type DmkError } from "@ledgerhq/device-management-kit";
