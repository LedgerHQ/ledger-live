import React from "react";
import {
  Bell,
  Bluetooth,
  Bug,
  Chart1,
  Code,
  Compass,
  DatabaseLock,
  Devices,
  Download,
  Eye,
  File,
  Grid,
  Grid2,
  IdCard,
  Information,
  Link,
  ListEye,
  LockCheckSuccess,
  MessageChat,
  Mobile,
  Nano,
  NetworkWarning,
  P2p,
  Play,
  Refresh,
  Settings,
  ShieldCheck,
  SpeedFast,
  Theme,
  Tools,
  Usb,
  Warning,
  Wifi,
} from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { DebugIconKey } from "../../model/debugCatalog";
import type { DebugMenuViewProps } from "./DebugMenuView.types";

const ICONS = {
  Bell,
  Bluetooth,
  Bug,
  Chart1,
  Code,
  Compass,
  DatabaseLock,
  Devices,
  Download,
  Eye,
  File,
  Grid,
  Grid2,
  IdCard,
  Information,
  Link,
  ListEye,
  LockCheckSuccess,
  MessageChat,
  Mobile,
  Nano,
  NetworkWarning,
  P2p,
  Play,
  Refresh,
  Settings,
  ShieldCheck,
  SpeedFast,
  Theme,
  Tools,
  Usb,
  Warning,
  Wifi,
} as const satisfies Record<DebugIconKey, unknown>;

export function DebugMenuView({ rows, testID }: DebugMenuViewProps) {
  return (
    <SettingsSection testID={testID}>
      {rows.map(({ id, iconKey, ...row }) => {
        const Icon = ICONS[iconKey];
        return <SettingsRow key={id} icon={<Icon size={24} color="base" />} {...row} />;
      })}
    </SettingsSection>
  );
}
