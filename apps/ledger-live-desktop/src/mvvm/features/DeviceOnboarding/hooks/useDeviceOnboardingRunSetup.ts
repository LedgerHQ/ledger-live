import { useMemo } from "react";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { useFeature } from "@features/platform-feature-flags";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { createDeviceOnboardingConnector } from "../utils/deviceConnector";
import { toMachineInputs } from "../utils/machineInputs";
import { createDeviceOnboardingPorts, releaseUnopenedConnection } from "../utils/ports";

/** What both the onboarding screen and the QA tool give to a device onboarding run. */
export function useDeviceOnboardingRunSetup() {
  const isMockServerEnabled = isMockServerTransportEnabled();
  const feature = useFeature("deviceOnboarding");
  const dmk = useMemo(() => getDeviceManagementKit(), []);
  const connector = useMemo(
    () => createDeviceOnboardingConnector({ isMockServerEnabled }),
    [isMockServerEnabled],
  );
  const machineInputs = useMemo(() => toMachineInputs(feature?.params), [feature?.params]);
  return {
    dmk,
    connector,
    createPorts: createDeviceOnboardingPorts,
    releaseRejectedConnection: releaseUnopenedConnection,
    machineInputs,
  };
}
