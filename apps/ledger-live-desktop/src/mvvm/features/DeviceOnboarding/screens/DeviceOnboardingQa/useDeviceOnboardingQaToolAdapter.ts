import { useMemo } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { useFeature } from "@features/platform-feature-flags";
import {
  type DeviceOnboardingQaToolPort,
  type MachineInputs,
} from "@features/flow-settings-debug/web";
import type { OnboardingRun } from "@features/platform-device-onboarding";
import { flagRegistry } from "@shared/feature-flags";
import { useSelector } from "LLD/hooks/redux";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import { useFirmwareUpdateHandoverAdapter } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";
import { useResumeAfterReconnect } from "LLD/features/DeviceOnboarding/hooks/useResumeAfterReconnect";
import { createDeviceOnboardingConnector } from "../../utils/deviceConnector";
import { createDeviceOnboardingPorts } from "../../utils/ports";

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

/** The OS update goes to the update drawer, and a replacement session resumes the run. */
function useDesktopRunHost(run: OnboardingRun<Device>) {
  useResumeAfterReconnect({
    machineState: run.state,
    hasSession: run.device !== null,
    send: run.send,
  });
  useFirmwareUpdateHandoverAdapter({
    device: run.liveDevice,
    machineState: run.state,
    currentSessionId: run.device?.sessionId ?? null,
    send: run.send,
    onReconnectRequired: run.reconnectAfterUpdate,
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
  const initialMachineInputs = useMemo(
    () => toMachineInputs({ ...defaultDeviceOnboardingParams, ...feature?.params }),
    [feature?.params],
  );

  return useMemo(
    () => ({
      dmk,
      connector,
      createPorts: createDeviceOnboardingPorts,
      initialMachineInputs,
      isReadOnly,
      useRunHost: useDesktopRunHost,
    }),
    [dmk, connector, initialMachineInputs, isReadOnly],
  );
}
