import { getDeviceModel } from "@ledgerhq/devices";
import { useSelector } from "LLD/hooks/redux";
import { getCurrentDevice } from "~/renderer/reducers/devices";

/** USB devices carry no name, so fall back to the model name. */
export function useConnectedDeviceName(): string {
  const device = useSelector(getCurrentDevice);
  if (!device) return "";
  return device.deviceName || getDeviceModel(device.modelId).productName;
}
