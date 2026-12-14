import { useMemo } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { useFeature } from "@features/platform-feature-flags";
import {
  type DeviceOnboardingQaExitHandlerInput,
  type DeviceOnboardingQaToolPort,
} from "@features/flow-settings-debug/web";
import { useSelector } from "LLD/hooks/redux";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import { useDeviceOnboardingRunHost } from "LLD/hooks/useDeviceOnboardingRunHost";
import { useFunnelExits } from "../../hooks/useFunnelExits";
import { createDeviceOnboardingConnector } from "../../utils/deviceConnector";
import { toMachineInputs } from "../../utils/machineInputs";
import { createDeviceOnboardingPorts } from "../../utils/ports";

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

export function useDeviceOnboardingQaToolAdapter(): DeviceOnboardingQaToolPort<Device> {
  const isReadOnly = useSelector(state => !hasOnboardedDeviceSelector(state));
  const isMockServerEnabled = isMockServerTransportEnabled();
  const feature = useFeature("deviceOnboarding");

  const dmk = useMemo(() => getDeviceManagementKit(), []);
  const connector = useMemo(
    () => createDeviceOnboardingConnector({ isMockServerEnabled }),
    [isMockServerEnabled],
  );
  const initialMachineInputs = useMemo(() => toMachineInputs(feature?.params), [feature?.params]);

  return useMemo(
    () => ({
      dmk,
      connector,
      createPorts: createDeviceOnboardingPorts,
      initialMachineInputs,
      isReadOnly,
      useRunHost: useDeviceOnboardingRunHost,
      useExitHandler: useQaExitHandler,
    }),
    [dmk, connector, initialMachineInputs, isReadOnly],
  );
}
