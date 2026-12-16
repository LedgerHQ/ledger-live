import React, { useEffect, useState } from "react";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";
import { DeviceIntentHeaderSpacer } from "../../components/DeviceIntentHeaderSpacer";
import { Trans } from "~/context/Locale";
import ModalLock from "~/components/ModalLock";
import { TrackDIEScreen } from "../../components/TrackDIEScreen";
import { PAGE_CONNECT_APP } from "../../utils/trackDeviceIntent";
import type { InitializerDevice } from "../types";
import { LoadingContent } from "LLM/components/DeviceIntentExecutor/components/DeviceGenericStates/LoadingContent";

type LoadingStateProps = Readonly<{
  device: InitializerDevice;
}>;

/**
 * Gate the page event behind a short dwell so transient loading flashes
 * (state resolves in < 250ms) don't emit a `Connect App - Loading` event.
 */
const LOADING_PAGE_EVENT_DWELL_MS = 250;

export function LoadingState({ device }: LoadingStateProps) {
  const [dwellElapsed, setDwellElapsed] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setDwellElapsed(true), LOADING_PAGE_EVENT_DWELL_MS);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <>
      <ModalLock />
      <OverrideDeviceIntentExecutorHeader>
        <DeviceIntentHeaderSpacer />
      </OverrideDeviceIntentExecutorHeader>
      {dwellElapsed && (
        <TrackDIEScreen
          category={PAGE_CONNECT_APP.Loading}
          modelId={device.modelId}
          refreshSource
        />
      )}
      <LoadingContent
        title={<Trans i18nKey="deviceIntentExecutor.initialization.loading.title" />}
        testID="device-initializer-loading"
      />
    </>
  );
}
