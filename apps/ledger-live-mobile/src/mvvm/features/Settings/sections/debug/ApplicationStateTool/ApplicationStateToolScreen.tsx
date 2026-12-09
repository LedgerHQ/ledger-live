import React from "react";
import { ApplicationStateTool } from "@features/flow-settings-debug/native";
import { useApplicationStateAdapter } from "./useApplicationStateAdapter";

export function ApplicationStateToolScreen() {
  return <ApplicationStateTool {...useApplicationStateAdapter()} />;
}
