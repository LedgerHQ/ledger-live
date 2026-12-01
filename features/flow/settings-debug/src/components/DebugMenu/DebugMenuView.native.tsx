import React from "react";
import { View } from "react-native";
import { SearchInput, Text } from "@ledgerhq/lumen-ui-rnative";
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

const SPACING = 12;

export function DebugMenuView({ rows, search, testID }: DebugMenuViewProps) {
  return (
    <SettingsSection testID={testID}>
      {search && (
        <View style={{ paddingBottom: SPACING }}>
          <SearchInput
            placeholder={search.placeholder}
            value={search.value}
            onChangeText={search.onChange}
            testID={DEBUG_TEST_IDS.search}
          />
        </View>
      )}
      {search?.emptyLabel && <Text testID={DEBUG_TEST_IDS.searchEmpty}>{search.emptyLabel}</Text>}
      {rows.map(({ id, iconKey, ...row }) => {
        const Icon = ICONS[iconKey];
        return <SettingsRow key={id} icon={<Icon size={24} color="base" />} {...row} />;
      })}
    </SettingsSection>
  );
}
