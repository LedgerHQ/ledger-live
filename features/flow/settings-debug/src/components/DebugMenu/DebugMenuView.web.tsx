import React from "react";
import {
  SearchInput,
  SegmentedControl,
  SegmentedControlButton,
  Spot,
  Tile,
  TileContent,
  TileTitle,
} from "@ledgerhq/lumen-ui-react";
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
  MenuBurger,
  MessageChat,
  Mobile,
  Nano,
  NetworkWarning,
  P2p,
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
} from "@ledgerhq/lumen-ui-react/symbols";
import { SettingsRow } from "@features/flow-settings";
import type { DebugIconKey } from "../../model/debugCatalog";
import { isDebugMenuLayout } from "../../model/debugVocabulary";
import { DebugSubheader } from "../DebugSubheader";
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
  P2p,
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

export function DebugMenuView({
  rows,
  tiles,
  header,
  search,
  layout,
  children,
  testID,
}: DebugMenuViewProps) {
  const menu = (
    <div className="flex flex-col">
      {search && (
        <div className="flex items-center gap-8 px-8 pt-8 pb-12">
          <div className="min-w-0 grow">
            <SearchInput
              placeholder={search.placeholder}
              value={search.value}
              onChange={event => search.onChange(event.target.value)}
              data-testid={DEBUG_TEST_IDS.search}
            />
          </div>
          {layout && (
            <SegmentedControl
              className="shrink-0"
              selectedValue={layout.value}
              onSelectedChange={value => {
                if (isDebugMenuLayout(value)) layout.onChange(value);
              }}
              tabLayout="fit"
              data-testid={DEBUG_TEST_IDS.layout}
            >
              <SegmentedControlButton
                value="list"
                icon={MenuBurger}
                data-testid={DEBUG_TEST_IDS.layoutList}
              >
                {layout.listLabel}
              </SegmentedControlButton>
              <SegmentedControlButton
                value="grid"
                icon={Grid}
                data-testid={DEBUG_TEST_IDS.layoutGrid}
              >
                {layout.gridLabel}
              </SegmentedControlButton>
            </SegmentedControl>
          )}
        </div>
      )}
      {search?.emptyLabel && (
        <span className="body-2 text-muted" data-testid={DEBUG_TEST_IDS.searchEmpty}>
          {search.emptyLabel}
        </span>
      )}
      {tiles && (
        <div className="grid grid-cols-3 gap-12">
          {tiles.map(({ id, iconKey, title, onSelect, testID: tileTestID }) => (
            <Tile key={id} appearance="card" onClick={onSelect} data-testid={tileTestID}>
              <Spot icon={ICONS[iconKey]} />
              <TileContent>
                <TileTitle>{title}</TileTitle>
              </TileContent>
            </Tile>
          ))}
        </div>
      )}
      {rows.map(({ id, iconKey, ...row }) => {
        const Icon = ICONS[iconKey];
        return <SettingsRow key={id} icon={<Icon size={24} />} {...row} />;
      })}
      {children}
    </div>
  );

  return (
    <div data-scrollable-menu className="flex min-h-0 flex-col gap-8 pb-32">
      {header && <DebugSubheader {...header} />}
      <section className="flex min-h-0 flex-col rounded-lg bg-surface p-8" data-testid={testID}>
        <div className="scrollbar-custom min-h-0 overflow-y-auto">{menu}</div>
      </section>
    </div>
  );
}
