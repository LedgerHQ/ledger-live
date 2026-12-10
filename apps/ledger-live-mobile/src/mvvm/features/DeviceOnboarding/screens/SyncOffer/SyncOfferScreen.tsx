import React from "react";
import type { SyncOfferScreenProps as FlowSyncOfferScreenProps } from "@features/flow-device-onboarding";
import { SyncOfferScreen as FlowSyncOfferScreen } from "@features/flow-device-onboarding/native";
import { useIsExperimentalHeaderVisible } from "LLM/features/Settings/components/ExperimentalHeader";

export type SyncOfferScreenProps = Omit<FlowSyncOfferScreenProps, "hasExperimentalHeader">;

export function SyncOfferScreen(props: Readonly<SyncOfferScreenProps>) {
  return (
    <FlowSyncOfferScreen {...props} hasExperimentalHeader={useIsExperimentalHeaderVisible()} />
  );
}
