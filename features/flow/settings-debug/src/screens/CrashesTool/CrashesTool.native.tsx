import React from "react";
import type { CrashesToolProps } from "./CrashesTool.types";
import { CrashesToolView } from "./CrashesToolView";
import { useCrashesToolViewModel } from "./useCrashesToolViewModel";

export function CrashesTool(props: CrashesToolProps) {
  return <CrashesToolView {...useCrashesToolViewModel(props)} />;
}
