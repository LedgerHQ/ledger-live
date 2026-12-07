import React from "react";
import type { RecoverRestoreScreenProps as FlowRecoverRestoreScreenProps } from "@features/flow-device-onboarding";
import { RecoverRestoreScreen as FlowRecoverRestoreScreen } from "@features/flow-device-onboarding/native";
import { useExperimental } from "~/experimental";

export type RecoverRestoreScreenProps = Omit<
  FlowRecoverRestoreScreenProps,
  "hasExperimentalHeader"
>;

export function RecoverRestoreScreen(props: Readonly<RecoverRestoreScreenProps>) {
  return <FlowRecoverRestoreScreen {...props} hasExperimentalHeader={useExperimental()} />;
}
