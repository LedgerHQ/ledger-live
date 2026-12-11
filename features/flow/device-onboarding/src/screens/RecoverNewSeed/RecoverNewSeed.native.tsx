import React from "react";
import type { RecoverNewSeedScreenProps } from "./types";
import { RecoverNewSeedView } from "./RecoverNewSeedView";
import { useRecoverNewSeedViewModel } from "./useRecoverNewSeedViewModel";

export function RecoverNewSeedScreen(props: RecoverNewSeedScreenProps) {
  return <RecoverNewSeedView {...useRecoverNewSeedViewModel(props)} />;
}
