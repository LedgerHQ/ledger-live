import React from "react";
import type { SnackbarsToolProps } from "./SnackbarsTool.types";
import { SnackbarsToolView } from "./SnackbarsToolView";
import { useSnackbarsToolViewModel } from "./useSnackbarsToolViewModel";

export function SnackbarsTool(props: SnackbarsToolProps) {
  return <SnackbarsToolView {...useSnackbarsToolViewModel(props)} />;
}
