import { useCallback } from "react";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import { CONNECT_APP_BUTTON, trackConnectAppButtonClicked } from "../../../utils/trackDeviceIntent";
import { useInitializerActions } from "../../hooks/useInitializerActions";
import type { InitializerDevice } from "../../types";

type Params = Readonly<{
  device: InitializerDevice;
  onCancel: () => void;
}>;

export function useInvalidProviderViewModel({ device, onCancel }: Params) {
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();
  const { openExperimentalSettings } = useInitializerActions(onCancel);

  const onGoToSettings = useCallback(() => {
    trackConnectAppButtonClicked({
      sourceFlow,
      modelId: device.modelId,
      button: CONNECT_APP_BUTTON.GoToSettings,
      extraProperties: analyticsProperties,
    });
    openExperimentalSettings();
  }, [analyticsProperties, device.modelId, openExperimentalSettings, sourceFlow]);

  return {
    onGoToSettings,
  };
}
