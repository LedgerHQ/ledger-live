import React from "react";
import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { SyncOfferScreenProps } from "./types";
import { SyncOfferView } from "./SyncOfferView";
import { useSyncOfferScreenViewModel } from "./useSyncOfferScreenViewModel";

export function SyncOfferScreen(props: SyncOfferScreenProps) {
  const { renderSkipLedgerSync } = useDeviceOnboardingFlowPorts();
  return <SyncOfferView {...useSyncOfferScreenViewModel({ ...props, renderSkipLedgerSync })} />;
}
