import React from "react";
import { Spot, Tile, TileContent, TileTitle } from "@ledgerhq/lumen-ui-react";
import { SettingsRow } from "@features/flow-settings";
import { DebugSubheader } from "../DebugSubheader";
import { DebugMenuSearch } from "./DebugMenuSearch";
import { debugMenuIcons } from "./debugMenuIcons";
import type { DebugMenuViewProps } from "./DebugMenuView.types";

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
      {search && <DebugMenuSearch search={search} layout={layout} />}
      {tiles && (
        <div className="grid grid-cols-3 gap-12">
          {tiles.map(({ id, iconKey, title, onSelect, testID: tileTestID }) => (
            <Tile key={id} appearance="card" onClick={onSelect} data-testid={tileTestID}>
              <Spot icon={debugMenuIcons[iconKey]} />
              <TileContent>
                <TileTitle>{title}</TileTitle>
              </TileContent>
            </Tile>
          ))}
        </div>
      )}
      {rows.map(({ id, iconKey, ...row }) => {
        const Icon = debugMenuIcons[iconKey];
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
