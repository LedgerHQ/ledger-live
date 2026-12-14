import { useTranslation } from "@shared/i18n";
import { funnelTestIds } from "../../testIds";
import type { PowerOnSheetProps, PowerOnSheetViewProps } from "./PowerOnSheet.types";

export function usePowerOnSheetViewModel({
  isOpen,
  deviceModelId,
  productName,
  deviceName,
  suspended = false,
  onQuit,
  testID,
}: PowerOnSheetProps): PowerOnSheetViewProps {
  const { t } = useTranslation();

  return {
    isOpen,
    deviceModelId,
    deviceName,
    title: t("deviceIntentExecutor.connectDevice.states.waitingForSelectedDevice.title", {
      productName,
    }),
    suspended,
    onQuit,
    testID: testID ?? funnelTestIds.powerOnSheet,
  };
}
