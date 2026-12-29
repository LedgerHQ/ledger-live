import React from "react";
import { CrashScreenView } from "./CrashScreenView";
import { useCrashScreenViewModel } from "./useCrashScreenViewModel";
import type { CrashScreenProps } from "./types";

export function CrashScreen(props: CrashScreenProps) {
  return <CrashScreenView {...useCrashScreenViewModel(props)} />;
}
