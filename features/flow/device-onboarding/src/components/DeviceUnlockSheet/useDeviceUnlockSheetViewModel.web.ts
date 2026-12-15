import { useTranslation } from "@shared/i18n";
import { funnelTestIds } from "../../testIds";
import type { DeviceUnlockSheetProps, DeviceUnlockSheetViewProps } from "./DeviceUnlockSheet.types";

export function useDeviceUnlockSheetViewModel({
  isOpen,
  deviceModelId,
  productName,
  deviceName,
  testID,
}: DeviceUnlockSheetProps): DeviceUnlockSheetViewProps {
  const { t } = useTranslation();

  return {
    isOpen,
    deviceModelId,
    deviceName,
    title: t("deviceIntentExecutor.genericStates.unlockDevice.title", { productName }),
    description: t("deviceOnboarding.continueOnDevice.description"),
    testID: testID ?? funnelTestIds.unlockSheet,
  };
}
