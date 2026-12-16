import React from "react";
import { getErrorName, type UnknownErrorUIState } from "@ledgerhq/live-dmk-shared";

import { UnknownErrorState as UnknownErrorContent } from "./UnknownErrorState";
import { TrackDIEScreen } from "LLD/components/DeviceIntentExecutor/components/TrackDIEScreen";
import { PAGE_CONNECT_DEVICE } from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";

type TrackedUnknownErrorStateProps = {
  state: UnknownErrorUIState;
};

export function TrackedUnknownErrorState({
  state,
}: Readonly<TrackedUnknownErrorStateProps>): React.ReactNode {
  return (
    <>
      <TrackDIEScreen
        category={PAGE_CONNECT_DEVICE.UnknownError}
        subError={getErrorName(state.error)}
        refreshSource
      />
      <UnknownErrorContent />
    </>
  );
}
