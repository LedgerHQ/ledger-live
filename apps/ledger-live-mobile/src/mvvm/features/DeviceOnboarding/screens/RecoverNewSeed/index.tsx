import React from "react";
import type { RecoverNewSeedScreenProps as FlowRecoverNewSeedScreenProps } from "@features/flow-device-onboarding";
import { RecoverNewSeedScreen as FlowRecoverNewSeedScreen } from "@features/flow-device-onboarding/native";
import { useExperimental } from "~/experimental";

export type RecoverNewSeedScreenProps = Omit<
  FlowRecoverNewSeedScreenProps,
  "hasExperimentalHeader"
>;

export function RecoverNewSeedScreen(props: Readonly<RecoverNewSeedScreenProps>) {
  return <FlowRecoverNewSeedScreen {...props} hasExperimentalHeader={useExperimental()} />;
}
