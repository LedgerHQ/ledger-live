import React from "react";
import type { StorageMigrationToolProps } from "./StorageMigrationTool.types";
import { StorageMigrationToolView } from "./StorageMigrationToolView";
import { useStorageMigrationToolViewModel } from "./useStorageMigrationToolViewModel";

export function StorageMigrationTool(props: StorageMigrationToolProps) {
  return <StorageMigrationToolView {...useStorageMigrationToolViewModel(props)} />;
}
