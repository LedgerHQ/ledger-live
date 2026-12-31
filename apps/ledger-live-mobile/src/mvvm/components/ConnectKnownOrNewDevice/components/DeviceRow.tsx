import React from "react";
import { getDeviceModel } from "@ledgerhq/devices";
import {
  Box,
  IconButton,
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
} from "@ledgerhq/lumen-ui-rnative";
import { Check, MoreVertical } from "@ledgerhq/lumen-ui-rnative/symbols";
import {
  DeviceListItemStatuses,
  type DeviceListItem,
  type SelectableDeviceListItem,
} from "@ledgerhq/live-dmk-mobile";
import { DeviceRowStatusTag } from "@features/flow-device-status/native";
import { useTranslation } from "~/context/Locale";
import { DevicePackshot } from "./DevicePackshot";

export type DeviceRowItem = DeviceListItem | SelectableDeviceListItem;

export const isSelectable = (item: DeviceRowItem): item is SelectableDeviceListItem =>
  "connect" in item;

export const hasMenuActions = (item: DeviceRowItem): item is SelectableDeviceListItem =>
  isSelectable(item) &&
  (item.status === DeviceListItemStatuses.Connected || item.remove !== undefined);

export const getDeviceName = ({ device }: DeviceRowItem): string =>
  device.name ?? getDeviceModel(device.deviceModelId).productName;

type DeviceRowProps = {
  item: DeviceRowItem;
  onOpenMenu: () => void;
  isActive?: boolean;
  disabled?: boolean;
};

export function DeviceRow({
  item,
  onOpenMenu,
  isActive,
  disabled,
}: Readonly<DeviceRowProps>): React.JSX.Element {
  const { t } = useTranslation();
  const deviceName = getDeviceName(item);

  return (
    <ListItem
      density="expanded"
      disabled={disabled}
      onPress={isSelectable(item) ? item.connect : undefined}
      testID={`connect-known-or-new-device-row-${item.key}`}
    >
      <ListItemLeading>
        <DevicePackshot deviceModelId={item.device.deviceModelId} />
        <ListItemContent lx={{ gap: "s4" }}>
          <ListItemTitle>{deviceName}</ListItemTitle>
          <Box lx={{ alignSelf: "flex-start" }}>
            <DeviceRowStatusTag size="sm" status={item.status} />
          </Box>
        </ListItemContent>
      </ListItemLeading>
      {(isActive || hasMenuActions(item)) && (
        <ListItemTrailing>
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
            {isActive && (
              <Box testID={`connect-known-or-new-device-active-${item.key}`}>
                <Check size={24} color="active" />
              </Box>
            )}
            {hasMenuActions(item) && (
              <IconButton
                appearance="no-background"
                size="sm"
                icon={MoreVertical}
                accessibilityLabel={t("connectKnownOrNewDevice.menu.accessibilityLabel", {
                  deviceName,
                })}
                onPress={onOpenMenu}
                testID={`connect-known-or-new-device-menu-${item.key}`}
              />
            )}
          </Box>
        </ListItemTrailing>
      )}
    </ListItem>
  );
}
