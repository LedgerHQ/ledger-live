import React from "react";
import type { RecoverRestoreWebScreenProps } from "./types";
import { RecoverRestoreView } from "./RecoverRestoreView";
import { useRecoverRestoreViewModel } from "./useRecoverRestoreViewModel";

export function RecoverRestoreScreen(props: RecoverRestoreWebScreenProps) {
  return <RecoverRestoreView {...useRecoverRestoreViewModel(props)} />;
}
