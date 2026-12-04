import { getDeviceModel } from "@ledgerhq/devices";
import type { DeviceUnlockSheetProps } from "LLM/features/DeviceOnboarding/types";
import { useTranslation } from "~/context/Locale";

export type PowerOnSheetProps = DeviceUnlockSheetProps & Readonly<{ onQuit: () => void }>;

export function usePowerOnSheetViewModel({ deviceModelId, deviceName, onQuit }: PowerOnSheetProps) {
  const { t } = useTranslation();
  const { productName } = getDeviceModel(deviceModelId);

  return {
    deviceModelId,
    deviceName,
    title: t("deviceIntentExecutor.connectDevice.states.waitingForSelectedDevice.title", {
      productName,
    }),
    onQuit,
  };
}
