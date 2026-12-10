import type { DeviceVerdict } from "@features/platform-device-kit";
import type {
  DeviceStatusActiveDevice,
  DeviceStatusConnection,
  DeviceStatusRow,
} from "./DeviceStatus.types";

export type DeviceStatusViewProps = Readonly<{
  activeDevice: DeviceStatusActiveDevice | null;
  verdict: DeviceVerdict;
  /** Changes when the verdict or the active device changes, so the ring pulses. */
  pulseKey: string;
  isOpen: boolean;
  connectedRows: ReadonlyArray<DeviceStatusRow>;
  availableRows: ReadonlyArray<DeviceStatusRow>;
  knownRows: ReadonlyArray<DeviceStatusRow>;
  connection: DeviceStatusConnection;
  onOpen: () => void;
  onClose: () => void;
  onSelectRow: (key: string) => void;
  onReconnect: () => void;
  onManageDevices: () => void;
}>;
