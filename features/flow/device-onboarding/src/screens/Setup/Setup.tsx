import React from "react";
import type { SetupScreenProps } from "./types";
import { SetupView } from "./SetupView";
import { useSetupViewModel } from "./useSetupViewModel";

export function SetupScreen(props: Readonly<SetupScreenProps>) {
  return <SetupView {...useSetupViewModel(props)} />;
}
