import React from "react";
import type { DeviceInfo } from "@ledgerhq/types-live";
import type { Result } from "@ledgerhq/live-common/hw/actions/manager";
import DeviceAction from "~/renderer/components/DeviceAction";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";
import Dashboard from "~/renderer/screens/manager/Dashboard";
import type { useFirmwareRecoveryViewModel } from "./useFirmwareRecoveryViewModel";

type Props = ReturnType<typeof useFirmwareRecoveryViewModel>;

const NO_APPS_TO_RESTORE: string[] = [];
const NO_REFRESH = () => undefined;

export function FirmwareRecoveryView({
  action,
  recovery,
  onResult,
  onRecoveryEnd,
  onError,
}: Props) {
  if (recovery) {
    return (
      <Dashboard
        device={recovery.device}
        deviceInfo={recovery.deviceInfo as DeviceInfo & { languageId: number }}
        result={null}
        onReset={onRecoveryEnd}
        onUpdateCancelled={onRecoveryEnd}
        appsToRestore={NO_APPS_TO_RESTORE}
        onRefreshDeviceInfo={NO_REFRESH}
      />
    );
  }
  return (
    <DeviceAction
      onResult={(result: Result) => onResult(result)}
      action={action}
      request={null}
      onError={onError}
      location={HOOKS_TRACKING_LOCATIONS.managerDashboard}
    />
  );
}
