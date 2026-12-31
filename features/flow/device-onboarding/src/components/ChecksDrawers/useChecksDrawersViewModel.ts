import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { ChecksDrawersProps, ChecksDrawersViewProps } from "./types";
import { toErrorSheet, toNotGenuineSheet } from "./toChecksInfoSheets";
import { useChecksDrawersCopy } from "../../copy/useChecksDrawersCopy";

const noDeviceModel = { productName: "", actionModelId: null } as const;

export function useChecksDrawersViewModel(props: ChecksDrawersProps): ChecksDrawersViewProps {
  const {
    getDeviceModel,
    renderFirmwareUpdateAvailable,
    renderUnsupportedUpdate,
    isNewSettingsEnabled,
  } = useDeviceOnboardingFlowPorts();

  const allowSheetDevice = props.allowSheet
    ? getDeviceModel(props.allowSheet.deviceModelId)
    : noDeviceModel;
  const productName = props.errorDrawer.productName || allowSheetDevice.productName;
  const copy = useChecksDrawersCopy(productName, isNewSettingsEnabled);

  return {
    ...props,
    allowSheetDevice,
    copy,
    errorSheet: toErrorSheet(props.errorDrawer, copy, props.testIds),
    notGenuineSheet: toNotGenuineSheet(props.notGenuineDrawer, copy, props.testIds),
    renderFirmwareUpdateAvailable,
    renderUnsupportedUpdate,
  };
}
