import React from "react";
import type { ApplicationStateToolProps } from "./ApplicationStateTool.types";
import { ApplicationStateToolView } from "./ApplicationStateToolView";
import { useApplicationStateToolViewModel } from "./useApplicationStateToolViewModel";

export function ApplicationStateTool(props: ApplicationStateToolProps) {
  return <ApplicationStateToolView {...useApplicationStateToolViewModel(props)} />;
}
