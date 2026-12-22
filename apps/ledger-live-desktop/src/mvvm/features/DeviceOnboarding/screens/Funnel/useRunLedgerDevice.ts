import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceOnboardingFlowHostRun } from "../../components/DeviceOnboardingFlowHost/types";

/** The Ledger of the run with the model id the app knows, once the machine has read the session. */
export function useRunLedgerDevice(run: DeviceOnboardingFlowHostRun): Device | null {
  const context = run.snapshot?.context;
  const modelId = context ? dmkToLedgerDeviceIdMap[context.deviceModelId] : null;
  return run.liveDevice && modelId
    ? { ...run.liveDevice, modelId, wired: run.liveDevice.wired ?? false }
    : null;
}
