import React from "react";
import type { SyncOfferScreenProps as FlowSyncOfferScreenProps } from "@features/flow-device-onboarding";
import { SyncOfferScreen as FlowSyncOfferScreen } from "@features/flow-device-onboarding/native";
import { useExperimental } from "~/experimental";

export type SyncOfferScreenProps = Omit<FlowSyncOfferScreenProps, "hasExperimentalHeader">;

export function SyncOfferScreen(props: Readonly<SyncOfferScreenProps>) {
  return <FlowSyncOfferScreen {...props} hasExperimentalHeader={useExperimental()} />;
}
