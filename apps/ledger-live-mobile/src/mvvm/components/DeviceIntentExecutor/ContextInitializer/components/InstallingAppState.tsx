import React from "react";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";
import { DeviceIntentHeaderSpacer } from "../../components/DeviceIntentHeaderSpacer";
import { Trans } from "~/context/Locale";
import ModalLock from "~/components/ModalLock";
import { TrackDIEScreen } from "../../components/TrackDIEScreen";
import { PAGE_CONNECT_APP } from "../../utils/trackDeviceIntent";
import type { InitializerDevice } from "../types";
import { LoadingContent } from "LLM/components/DeviceIntentExecutor/components/DeviceGenericStates/LoadingContent";

type InstallingAppStateProps = Readonly<{
  device: InitializerDevice;
}>;

export function InstallingAppState({ device }: InstallingAppStateProps) {
  return (
    <>
      <ModalLock />
      <OverrideDeviceIntentExecutorHeader>
        <DeviceIntentHeaderSpacer />
      </OverrideDeviceIntentExecutorHeader>
      <TrackDIEScreen
        category={PAGE_CONNECT_APP.InstallingApp}
        modelId={device.modelId}
        refreshSource
      />
      <LoadingContent
        title={<Trans i18nKey="deviceIntentExecutor.initialization.installingApp.title" />}
        testID="device-initializer-installing-app"
      />
    </>
  );
}
