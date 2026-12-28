import React from "react";
import styled from "styled-components";
import { DeviceModelId, getDeviceModel } from "@ledgerhq/devices";
import { Flex } from "@ledgerhq/react-ui";
import { DeviceSelectorOption } from "./DeviceSelectorOption";
import DeviceIllustration from "~/renderer/components/DeviceIllustration";

const DeviceSelectContainer = styled(Flex).attrs({
  flexDirection: "row",
  alignItems: "stretch",
  width: "100%",
  height: "100%",
})``;

const ALL_DEVICE_MODEL_IDS: ReadonlyArray<DeviceModelId> = [
  DeviceModelId.stax,
  DeviceModelId.europa,
  DeviceModelId.apex,
  DeviceModelId.nanoS,
  DeviceModelId.nanoSP,
  DeviceModelId.nanoX,
];

type DeviceSelectorProps = {
  onClick(deviceModelId: DeviceModelId): void;
  deviceModelIds?: ReadonlyArray<DeviceModelId>;
};

export function DeviceSelector({
  onClick,
  deviceModelIds = ALL_DEVICE_MODEL_IDS,
}: Readonly<DeviceSelectorProps>) {
  return (
    <DeviceSelectContainer>
      {deviceModelIds.map((deviceModelId, index, arr) => (
        <DeviceSelectorOption
          id={`device-${deviceModelId}`}
          key={deviceModelId}
          label={getDeviceModel(deviceModelId).productName}
          illustration={<DeviceIllustration deviceId={deviceModelId} />}
          onClick={() => onClick(deviceModelId)}
          isFirst={index === 0}
          isLast={index === arr.length - 1}
        />
      ))}
    </DeviceSelectContainer>
  );
}
