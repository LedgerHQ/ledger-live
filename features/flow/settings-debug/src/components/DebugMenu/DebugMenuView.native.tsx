import React from "react";
import { View } from "react-native";
import { SearchInput, Spot, Text, Tile, TileContent, TileTitle } from "@ledgerhq/lumen-ui-rnative";
import {
  Bell,
  Bluetooth,
  Bug,
  Chart1,
  Code,
  Coins,
  Compass,
  DatabaseLock,
  Devices,
  Dollar,
  Download,
  Experiment,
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
  Play,
  Refresh,
  Servers,
  Settings,
  ShieldCheck,
  Slideshow,
  SpeedFast,
  Switch,
  Theme,
  Tools,
  Wallet,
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
  Coins,
  Compass,
  DatabaseLock,
  Devices,
  Dollar,
  Download,
  Experiment,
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
  Play,
  Refresh,
  Servers,
  Settings,
  ShieldCheck,
  Slideshow,
  SpeedFast,
  Switch,
  Theme,
  Tools,
  Wallet,
  Warning,
  Wifi,
} as const satisfies Record<DebugIconKey, unknown>;

const SPACING = 12;

export function DebugMenuView({ rows, tiles, search, children, testID }: DebugMenuViewProps) {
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
      {tiles && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING }}>
          {tiles.map(({ id, iconKey, title, onSelect, testID: tileTestID }) => (
            <View key={id} style={{ flexBasis: "47%", flexGrow: 1 }}>
              <Tile appearance="card" onPress={onSelect} testID={tileTestID}>
                <Spot icon={ICONS[iconKey]} />
                <TileContent>
                  <TileTitle>{title}</TileTitle>
                </TileContent>
              </Tile>
            </View>
          ))}
        </View>
      )}
      {rows.map(({ id, iconKey, ...row }) => {
        const Icon = ICONS[iconKey];
        return <SettingsRow key={id} icon={<Icon size={24} color="base" />} {...row} />;
      })}
      {children}
    </SettingsSection>
  );
}
