import React from "react";
import { getErrorName, type UnknownErrorUIState } from "@ledgerhq/live-dmk-shared";

import { UnknownErrorState as UnknownErrorContent } from "LLD/components/DeviceConnection";
import { TrackDIEScreen } from "../../components/TrackDIEScreen";
import { PAGE_CONNECT_DEVICE } from "../../utils/trackDeviceIntent";

type UnknownErrorStateProps = {
  state: UnknownErrorUIState;
};

export function UnknownErrorState({ state }: Readonly<UnknownErrorStateProps>): React.ReactNode {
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
