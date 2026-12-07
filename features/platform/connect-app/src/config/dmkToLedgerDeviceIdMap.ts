import { DeviceModelId as DMKDeviceModelId } from "@ledgerhq/device-management-kit";
import { LedgerDeviceModelId } from "./ledgerDeviceModelId";

export const dmkToLedgerDeviceIdMap: Record<DMKDeviceModelId, LedgerDeviceModelId> = {
  [DMKDeviceModelId.FLEX]: LedgerDeviceModelId.europa,
  [DMKDeviceModelId.STAX]: LedgerDeviceModelId.stax,
  [DMKDeviceModelId.NANO_SP]: LedgerDeviceModelId.nanoSP,
  [DMKDeviceModelId.NANO_S]: LedgerDeviceModelId.nanoS,
  [DMKDeviceModelId.NANO_X]: LedgerDeviceModelId.nanoX,
  [DMKDeviceModelId.APEX]: LedgerDeviceModelId.apex,
};
