import React from "react";
import { BlockingStateType, type EnsureAppReadyState } from "@ledgerhq/live-dmk-shared";
import { TrackDIEScreen } from "../../../components/TrackDIEScreen";
import { PAGE_CONNECT_APP } from "../../../utils/trackDeviceIntent";
import type { BaseInitializerStateProps } from "../../types";
import { DeviceOutOfStorageSpaceView } from "./DeviceOutOfStorageSpaceView";
import { useDeviceOutOfStorageSpaceViewModel } from "./useDeviceOutOfStorageSpaceViewModel";

type DeviceOutOfStorageSpaceProps = BaseInitializerStateProps<
  Extract<EnsureAppReadyState, { type: BlockingStateType.DeviceOutOfStorageSpace }>
>;

export function DeviceOutOfStorageSpace({ state, device, onCancel }: DeviceOutOfStorageSpaceProps) {
  const viewModel = useDeviceOutOfStorageSpaceViewModel({ state, device, onCancel });

  return (
    <>
      <TrackDIEScreen
        category={PAGE_CONNECT_APP.OutOfStorage}
        modelId={device.modelId}
        refreshSource
      />
      <DeviceOutOfStorageSpaceView {...viewModel} />
    </>
  );
}
