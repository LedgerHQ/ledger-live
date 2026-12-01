import React from "react";
import { NavBar, NavBarBackButton, NavBarTitle, SearchInput } from "@ledgerhq/lumen-ui-react";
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
import { DEBUG_TEST_IDS } from "./debugTestIds";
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

export function DebugMenuView({ rows, header, search, testID }: DebugMenuViewProps) {
  return (
    <SettingsSection testID={testID}>
      {header && (
        <NavBar>
          <NavBarBackButton aria-label={header.backLabel} onClick={header.onBack} />
          <NavBarTitle>{header.title}</NavBarTitle>
        </NavBar>
      )}
      {search && (
        <div className="flex items-center gap-8 pb-12">
          <div className="min-w-0 grow">
            <SearchInput
              placeholder={search.placeholder}
              value={search.value}
              onChange={event => search.onChange(event.target.value)}
              data-testid={DEBUG_TEST_IDS.search}
            />
          </div>
        </div>
      )}
      {search?.emptyLabel && (
        <span className="body-2 text-muted" data-testid={DEBUG_TEST_IDS.searchEmpty}>
          {search.emptyLabel}
        </span>
      )}
      {rows.map(({ id, iconKey, ...row }) => {
        const Icon = ICONS[iconKey];
        return <SettingsRow key={id} icon={<Icon size={24} />} {...row} />;
      })}
    </SettingsSection>
  );
}
