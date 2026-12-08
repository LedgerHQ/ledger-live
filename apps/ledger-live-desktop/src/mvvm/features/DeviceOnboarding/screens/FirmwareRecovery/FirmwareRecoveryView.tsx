import React from "react";
import { Trans } from "react-i18next";
import { Button } from "@ledgerhq/lumen-ui-react";
import Box from "~/renderer/components/Box";
import { SubTitle, Title, Wrapper } from "~/renderer/components/DeviceAction/rendering";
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
  firmwareError,
  attempt,
  onFirmwareError,
  onRetryFirmware,
}: Props) {
  if (recovery && firmwareError) {
    return (
      <Wrapper>
        <Title>
          <Trans i18nKey="onboarding.firmwareRecovery.lookupFailed.title" />
        </Title>
        <SubTitle>
          <Trans i18nKey="onboarding.firmwareRecovery.lookupFailed.description" />
        </SubTitle>
        <Box horizontal flow={3} mt={4}>
          <Button appearance="gray" onClick={onRecoveryEnd}>
            <Trans i18nKey="common.back" />
          </Button>
          <Button onClick={onRetryFirmware}>
            <Trans i18nKey="common.retry" />
          </Button>
        </Box>
      </Wrapper>
    );
  }
  if (recovery) {
    return (
      <Dashboard
        key={attempt}
        device={recovery.device}
        deviceInfo={recovery.deviceInfo as DeviceInfo & { languageId: number }}
        result={null}
        onReset={onRecoveryEnd}
        onUpdateCancelled={onRecoveryEnd}
        shouldReloadManagerOnUpdateRefused={false}
        onFirmwareError={onFirmwareError}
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
