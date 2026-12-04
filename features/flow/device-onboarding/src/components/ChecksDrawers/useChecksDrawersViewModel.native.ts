import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { ChecksDrawersProps, ChecksDrawersViewProps } from "./types";
import { useChecksDrawersCopy } from "../../copy/useChecksDrawersCopy";

const noDeviceModel = { productName: "", actionModelId: null } as const;

export function useChecksDrawersViewModel(props: ChecksDrawersProps): ChecksDrawersViewProps {
  const { getDeviceModel, renderFirmwareUpdateAvailable, renderUnsupportedUpdate } =
    useDeviceOnboardingFlowPorts();

  const allowSheetDevice = props.allowSheet
    ? getDeviceModel(props.allowSheet.deviceModelId)
    : noDeviceModel;
  const productName = props.errorDrawer.productName || allowSheetDevice.productName;
  const copy = useChecksDrawersCopy(productName);

  return {
    ...props,
    allowSheetDevice,
    copy,
    renderFirmwareUpdateAvailable,
    renderUnsupportedUpdate,
  };
}
