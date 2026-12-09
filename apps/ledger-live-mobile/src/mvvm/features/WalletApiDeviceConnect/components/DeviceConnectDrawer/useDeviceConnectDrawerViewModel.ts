import { useCallback, useMemo } from "react";
import type { ConnectDeviceIntentResult } from "@features/platform-intent-connect-device";
import {
  useConnectDeviceOrchestration,
  type ConnectDeviceOrchestrationAppRequest,
} from "@features/platform-intent-connect-device/react";
import type { DeviceModelId as DMKDeviceModelId } from "@ledgerhq/device-management-kit";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { dmkToLedgerDeviceIdMap, ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import {
  buildDeviceInitializationInput,
  type SourceFlow,
} from "LLM/components/DeviceIntentExecutor";
import type { DeviceConnectDrawerProps } from "./types";

const SOURCE_FLOW: SourceFlow = "wallet_api";

function toAppResult(result: ConnectDeviceIntentResult): AppResult {
  return {
    device: {
      deviceId: result.device.deviceId,
      deviceName: result.device.deviceName,
      modelId: dmkToLedgerDeviceIdMap[result.device.modelId],
      wired: result.device.wired,
    },
    appAndVersion: {
      name: result.appAndVersion.name,
      version: result.appAndVersion.version,
      flags: result.appAndVersion.flags,
    },
  };
}

export function useDeviceConnectDrawerViewModel({
  request,
  isOpen,
  onClose,
  onDismissed,
}: DeviceConnectDrawerProps) {
  const {
    appName,
    devices,
    allowNonOnboardedDevice,
    requireSecureConnection,
    manifestId,
    manifestName,
    onSuccess,
    onCancel,
  } = request;

  const acceptedDeviceModelIds = useMemo<DMKDeviceModelId[]>(() => {
    if (!devices || devices.length === 0) return [];
    return devices
      .map(
        deviceModelId =>
          ledgerToDmkDeviceIdMap[deviceModelId as keyof typeof ledgerToDmkDeviceIdMap],
      )
      .filter((modelId): modelId is DMKDeviceModelId => modelId !== undefined);
  }, [devices]);

  const handleSuccess = useCallback(
    (result: ConnectDeviceIntentResult) => {
      onSuccess(toAppResult(result));
    },
    [onSuccess],
  );

  const buildInput = useCallback(
    ({ appRequest }: { appRequest: ConnectDeviceOrchestrationAppRequest }) =>
      buildDeviceInitializationInput({
        appRequest,
        flow: FlowName.unknown,
      }),
    [],
  );

  const orchestration = useConnectDeviceOrchestration({
    request: {
      appName,
      acceptedDeviceModelIds,
      allowNonOnboardedDevice,
      requireSecureConnection,
      onSuccess: handleSuccess,
      onCancel,
    },
    isOpen,
    buildDeviceInitializationInput: buildInput,
    onClose,
    onDismissed,
  });

  const analyticsProperties = useMemo(
    () => ({ manifestId, manifestName }),
    [manifestId, manifestName],
  );

  return {
    sourceFlow: SOURCE_FLOW,
    analyticsProperties,
    ...orchestration,
  };
}
