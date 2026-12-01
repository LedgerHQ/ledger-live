import React from "react";
import { NavBar, NavBarBackButton, NavBarTitle } from "@ledgerhq/lumen-ui-react";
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
} from "@ledgerhq/lumen-ui-react/symbols";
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

export function DebugMenuView({ rows, header, testID }: DebugMenuViewProps) {
  return (
    <SettingsSection testID={testID}>
      {header && (
        <NavBar>
          <NavBarBackButton aria-label={header.backLabel} onClick={header.onBack} />
          <NavBarTitle>{header.title}</NavBarTitle>
        </NavBar>
      )}
      {rows.map(({ id, iconKey, ...row }) => {
        const Icon = ICONS[iconKey];
        return <SettingsRow key={id} icon={<Icon size={24} />} {...row} />;
      })}
    </SettingsSection>
  );
}
