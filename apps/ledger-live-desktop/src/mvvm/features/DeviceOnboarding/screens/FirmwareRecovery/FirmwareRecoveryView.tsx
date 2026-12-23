import React from "react";
import { Trans } from "react-i18next";
import { Button } from "@ledgerhq/lumen-ui-react";
import type { Result } from "@ledgerhq/live-common/hw/actions/manager";
import DeviceAction from "~/renderer/components/DeviceAction";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";
import FirmwareUpdate from "~/renderer/screens/manager/FirmwareUpdate";
import type { useFirmwareRecoveryViewModel } from "./useFirmwareRecoveryViewModel";

type Props = Readonly<ReturnType<typeof useFirmwareRecoveryViewModel>>;

const NO_OP = () => undefined;

export function FirmwareRecoveryView({
  action,
  recovery,
  onResult,
  onRecoveryEnd,
  onError,
  firmware,
  firmwareError,
  connectionKey,
  onRetryFirmware,
}: Props) {
  if (recovery && firmwareError) {
    return (
      <div className="flex flex-col items-center gap-12 py-32 text-center">
        <h3 className="heading-4-semi-bold text-base">
          <Trans i18nKey="onboarding.firmwareRecovery.lookupFailed.title" />
        </h3>
        <p className="body-2 text-muted">
          <Trans i18nKey="onboarding.firmwareRecovery.lookupFailed.description" />
        </p>
        <div className="mt-16 flex gap-12">
          <Button appearance="gray" onClick={onRecoveryEnd}>
            <Trans i18nKey="common.back" />
          </Button>
          <Button onClick={onRetryFirmware}>
            <Trans i18nKey="common.retry" />
          </Button>
        </div>
      </div>
    );
  }
  if (recovery) {
    return (
      <FirmwareUpdate
        device={recovery.device}
        deviceInfo={recovery.deviceInfo}
        firmware={firmware}
        error={firmwareError}
        setPreventResetOnDeviceChange={NO_OP}
        onReset={onRecoveryEnd}
        onUpdateCancelled={onRecoveryEnd}
        shouldReloadManagerOnUpdateRefused={false}
      />
    );
  }
  return (
    <DeviceAction
      key={connectionKey}
      onResult={(result: Result) => onResult(result)}
      action={action}
      request={null}
      onError={onError}
      onRepairCancelled={onRecoveryEnd}
      location={HOOKS_TRACKING_LOCATIONS.managerDashboard}
      readOnlyModeExitSource="seeded_onboarding"
    />
  );
}
