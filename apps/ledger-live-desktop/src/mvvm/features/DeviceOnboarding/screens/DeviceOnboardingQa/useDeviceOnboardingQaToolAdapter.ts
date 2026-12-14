import { useMemo } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { useFeature } from "@features/platform-feature-flags";
import {
  type DeviceOnboardingQaExitHandlerInput,
  type DeviceOnboardingQaToolPort,
  type MachineInputs,
} from "@features/flow-settings-debug/web";
import { flagRegistry } from "@shared/feature-flags";
import { useSelector } from "LLD/hooks/redux";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import {
  useDeviceOnboardingRunHost,
  type DeviceOnboardingRunHost,
} from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { useFunnelExits } from "../../hooks/useFunnelExits";
import { createDeviceOnboardingConnector } from "../../utils/deviceConnector";
import { createDeviceOnboardingPorts, releaseUnopenedConnection } from "../../utils/ports";

const noLedgerSyncOffer = () => undefined;

function useQaExitHandler({
  applyExits,
  wasReadOnlyAtEntry,
  runDevice,
  onExit,
}: DeviceOnboardingQaExitHandlerInput<Device>) {
  return useFunnelExits({
    runDevice,
    wasReadOnlyAtEntry,
    applyExits,
    onExit: ({ reason, context }) => onExit(reason, context),
    onOfferLedgerSync: noLedgerSyncOffer,
  });
}

const defaultDeviceOnboardingParams = flagRegistry.deviceOnboarding.parse(undefined).params;

type DeviceOnboardingParams = Partial<{
  offerLedgerSync: boolean;
  connectSeededDevice: boolean;
  connectUnseededDevice: boolean;
}>;

function toMachineInputs(params: DeviceOnboardingParams | undefined): MachineInputs {
  return {
    offerSync: params?.offerLedgerSync ?? false,
    connectSeededDevice: params?.connectSeededDevice ?? false,
    connectUnseededDevice: params?.connectUnseededDevice ?? false,
  };
}

export function useDeviceOnboardingQaToolAdapter(): DeviceOnboardingQaToolPort<
  Device,
  DeviceOnboardingRunHost
> {
  const isReadOnly = useSelector(state => !hasOnboardedDeviceSelector(state));
  const isMockServerEnabled = isMockServerTransportEnabled();
  const feature = useFeature("deviceOnboarding");

  const dmk = useMemo(() => getDeviceManagementKit(), []);
  const connector = useMemo(
    () => createDeviceOnboardingConnector({ isMockServerEnabled }),
    [isMockServerEnabled],
  );
  const initialMachineInputs = useMemo(
    () => toMachineInputs({ ...defaultDeviceOnboardingParams, ...feature?.params }),
    [feature?.params],
  );

  return useMemo(
    () => ({
      dmk,
      connector,
      createPorts: createDeviceOnboardingPorts,
      releaseRejectedConnection: releaseUnopenedConnection,
      initialMachineInputs,
      isReadOnly,
      useRunHost: useDeviceOnboardingRunHost,
      useExitHandler: useQaExitHandler,
    }),
    [dmk, connector, initialMachineInputs, isReadOnly],
  );
}
