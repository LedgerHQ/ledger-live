export type DeviceStatusGlyph = "nano" | "nanoGen5" | "flex" | "stax";

export type DeviceStatusRowStatus = "connected" | "available" | "unavailable";

export type DeviceStatusRow = Readonly<{
  key: string;
  name: string;
  glyph: DeviceStatusGlyph;
  status: DeviceStatusRowStatus;
  /** Stays `true` when the active device drops (PRD D20). */
  isActive: boolean;
}>;

export type DeviceStatusActiveDevice = Readonly<{
  name: string;
  glyph: DeviceStatusGlyph;
  transport: "bluetooth" | "usb";
  isConnected: boolean;
  /** When this app session last saw it connected (PRD D22). Missing while it is connected. */
  disconnectedAt?: number;
  /** Missing while unknown: the app reads lock and battery while the device is connected. */
  isLocked?: boolean;
  batteryPercent?: number;
  /** Missing until the rule of which app needs which OS exists (PRD Q12). */
  isOsTooOld?: boolean;
}>;

/** Where the sheet's connecting step is. A failed step offers Retry and Cancel. */
export type DeviceStatusConnection =
  | Readonly<{ type: "idle" }>
  | Readonly<{ type: "connecting"; deviceName: string; isSearching: boolean; cancel: () => void }>
  | Readonly<{ type: "failed"; deviceName: string; retry: () => void; cancel: () => void }>;

export type DeviceStatusProps = Readonly<{
  /** `null` until a device has been active once (PRD Q20): the avatar then hides. */
  activeDevice: DeviceStatusActiveDevice | null;
  rows: ReadonlyArray<DeviceStatusRow>;
  connection: DeviceStatusConnection;
  /** A connected row becomes active; any other row connects first, then becomes active. */
  onSelectRow: (key: string) => void;
  onReconnect: () => void;
  onManageDevices: () => void;
  /** The app scans for devices only while the sheet is open. */
  onOpenChange: (isOpen: boolean) => void;
}>;
