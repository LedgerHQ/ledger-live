import { useMemo } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  type DeviceOnboardingQaExitHandlerInput,
  type DeviceOnboardingQaToolPort,
} from "@features/flow-settings-debug/web";
import { useSelector } from "LLD/hooks/redux";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import {
  useDeviceOnboardingRunHost,
  type DeviceOnboardingRunHost,
} from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { useDeviceOnboardingRunSetup } from "../../hooks/useDeviceOnboardingRunSetup";
import { useFunnelExits } from "../../hooks/useFunnelExits";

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

export function useDeviceOnboardingQaToolAdapter(): DeviceOnboardingQaToolPort<
  Device,
  DeviceOnboardingRunHost
> {
  const isReadOnly = useSelector(state => !hasOnboardedDeviceSelector(state));
  const { dmk, connector, createPorts, releaseRejectedConnection, machineInputs } =
    useDeviceOnboardingRunSetup();

  return useMemo(
    () => ({
      dmk,
      connector,
      createPorts,
      releaseRejectedConnection,
      initialMachineInputs: machineInputs,
      isReadOnly,
      useRunHost: useDeviceOnboardingRunHost,
      useExitHandler: useQaExitHandler,
    }),
    [dmk, connector, createPorts, releaseRejectedConnection, machineInputs, isReadOnly],
  );
}
