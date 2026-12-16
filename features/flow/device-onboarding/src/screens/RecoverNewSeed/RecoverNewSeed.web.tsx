import React from "react";
import type { RecoverNewSeedWebScreenProps } from "./types";
import { RecoverNewSeedView } from "./RecoverNewSeedView";
import { useRecoverNewSeedViewModel } from "./useRecoverNewSeedViewModel";

export function RecoverNewSeedScreen(props: RecoverNewSeedWebScreenProps) {
  return <RecoverNewSeedView {...useRecoverNewSeedViewModel(props)} />;
}
