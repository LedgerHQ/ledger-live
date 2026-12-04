import React from "react";
import type { RecoverRestoreScreenProps } from "./types";
import { RecoverRestoreView } from "./RecoverRestoreView";
import { useRecoverRestoreViewModel } from "./useRecoverRestoreViewModel";

export function RecoverRestoreScreen(props: RecoverRestoreScreenProps) {
  return <RecoverRestoreView {...useRecoverRestoreViewModel(props)} />;
}
